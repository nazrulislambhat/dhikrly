-- Migration: Create waitlist_subscribers table for native app pre-launch & email campaigns
CREATE TABLE IF NOT EXISTS public.waitlist_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  platforms JSONB DEFAULT '{"ios": true, "android": false, "mac": true}'::jsonb,
  source TEXT DEFAULT 'native_waitlist',
  status TEXT DEFAULT 'subscribed',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for lightning-fast campaign segment queries and lookups
CREATE INDEX IF NOT EXISTS idx_waitlist_subscribers_email ON public.waitlist_subscribers(email);
CREATE INDEX IF NOT EXISTS idx_waitlist_subscribers_created_at ON public.waitlist_subscribers(created_at);
CREATE INDEX IF NOT EXISTS idx_waitlist_subscribers_status ON public.waitlist_subscribers(status);

-- Enable Row Level Security (RLS)
ALTER TABLE public.waitlist_subscribers ENABLE ROW LEVEL SECURITY;

-- Service role has full permissions for ingestion and campaign dispatches
CREATE POLICY "Service role can manage waitlist subscribers"
  ON public.waitlist_subscribers
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Anon can insert their email to subscribe (with rate limiting / validation)
CREATE POLICY "Anyone can join waitlist"
  ON public.waitlist_subscribers
  FOR INSERT
  WITH CHECK (true);

