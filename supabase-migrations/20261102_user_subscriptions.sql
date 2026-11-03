-- ── Dhikrly User Subscriptions Migration (Stripe) ──
-- Persists Pro tier memberships (Monthly, Annual, Lifetime Waqf)
-- Connected with Stripe Customer, Subscription, and Checkout Session identifiers.

create extension if not exists "uuid-ossp";

create table if not exists public.user_subscriptions (
  id                         uuid primary key default uuid_generate_v4(),
  user_id                    uuid not null references auth.users(id) on delete cascade,
  tier                       text not null check (tier in ('monthly', 'annual', 'lifetime')),
  status                     text not null default 'active' check (status in ('active', 'cancelled', 'past_due', 'expired')),
  provider                   text not null default 'stripe',
  stripe_customer_id         text,
  stripe_subscription_id     text,
  stripe_checkout_session_id text,
  amount                     integer not null default 0,
  currency                   text not null default 'INR',
  current_period_start       timestamptz not null default now(),
  current_period_end         timestamptz,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  constraint user_subscriptions_user_unique unique (user_id)
);

-- Safely add Stripe columns if the table already existed from a previous setup
alter table public.user_subscriptions
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists stripe_checkout_session_id text;

-- Update default provider to stripe
alter table public.user_subscriptions
  alter column provider set default 'stripe';

create index if not exists user_subs_user_idx   on public.user_subscriptions(user_id);
create index if not exists user_subs_status_idx on public.user_subscriptions(status);
create index if not exists user_subs_tier_idx   on public.user_subscriptions(tier);
create index if not exists user_subs_cust_idx   on public.user_subscriptions(stripe_customer_id);
create index if not exists user_subs_stripe_sub on public.user_subscriptions(stripe_subscription_id);

alter table public.user_subscriptions enable row level security;

drop policy if exists "Users read own subscription" on public.user_subscriptions;
create policy "Users read own subscription"
  on public.user_subscriptions for select
  using (auth.uid() = user_id);

drop policy if exists "Service role manages subscriptions" on public.user_subscriptions;
create policy "Service role manages subscriptions"
  on public.user_subscriptions for all
  using (true)
  with check (true);

drop trigger if exists set_user_subscriptions_updated_at on public.user_subscriptions;
create trigger set_user_subscriptions_updated_at
  before update on public.user_subscriptions
  for each row execute function public.set_updated_at();
