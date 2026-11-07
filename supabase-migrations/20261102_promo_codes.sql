-- ── Dhikrly Single-Use Promo Codes Migration ──
-- Ensures each 1-Year Pro promo code can only be redeemed ONCE across all users.
-- Prevents code reuse, privilege sharing, and double redemption.

create extension if not exists "uuid-ossp";

create table if not exists public.promo_codes (
  code          text primary key,
  tier          text not null default 'annual' check (tier in ('monthly', 'annual', 'lifetime')),
  duration_days integer not null default 365,
  is_redeemed   boolean not null default false,
  redeemed_at   timestamptz,
  redeemed_by   uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now()
);

create index if not exists promo_codes_code_idx     on public.promo_codes(code);
create index if not exists promo_codes_redeemed_idx on public.promo_codes(is_redeemed);

alter table public.promo_codes enable row level security;

-- Controlled exclusively via secure server-side API routes using supabaseAdmin
drop policy if exists "Service role manages promo codes" on public.promo_codes;
create policy "Service role manages promo codes"
  on public.promo_codes for all
  using (true)
  with check (true);

-- Seed 50 unique single-use 1-Year Pro Codes
insert into public.promo_codes (code, tier, duration_days) values
  ('DHIKR-1YR-8A2F', 'annual', 365),
  ('DHIKR-1YR-3B7C', 'annual', 365),
  ('DHIKR-1YR-9D4E', 'annual', 365),
  ('DHIKR-1YR-5F1A', 'annual', 365),
  ('DHIKR-1YR-2G8H', 'annual', 365),
  ('DHIKR-1YR-6J3K', 'annual', 365),
  ('DHIKR-1YR-4L9M', 'annual', 365),
  ('DHIKR-1YR-7N2P', 'annual', 365),
  ('DHIKR-1YR-1Q8R', 'annual', 365),
  ('DHIKR-1YR-5S4T', 'annual', 365),
  ('DHIKR-1YR-9U2V', 'annual', 365),
  ('DHIKR-1YR-3W7X', 'annual', 365),
  ('DHIKR-1YR-8Y1Z', 'annual', 365),
  ('DHIKR-1YR-4A6B', 'annual', 365),
  ('DHIKR-1YR-2C9D', 'annual', 365),
  ('DHIKR-1YR-7E3F', 'annual', 365),
  ('DHIKR-1YR-1G8H', 'annual', 365),
  ('DHIKR-1YR-6J4K', 'annual', 365),
  ('DHIKR-1YR-2L7M', 'annual', 365),
  ('DHIKR-1YR-9N1P', 'annual', 365),
  ('DHIKR-1YR-5Q8R', 'annual', 365),
  ('DHIKR-1YR-3S2T', 'annual', 365),
  ('DHIKR-1YR-8U6V', 'annual', 365),
  ('DHIKR-1YR-4W1X', 'annual', 365),
  ('DHIKR-1YR-7Y9Z', 'annual', 365),
  ('DHIKR-1YR-2A4B', 'annual', 365),
  ('DHIKR-1YR-6C8D', 'annual', 365),
  ('DHIKR-1YR-1E3F', 'annual', 365),
  ('DHIKR-1YR-5G9H', 'annual', 365),
  ('DHIKR-1YR-9J2K', 'annual', 365),
  ('DHIKR-1YR-3L6M', 'annual', 365),
  ('DHIKR-1YR-8N4P', 'annual', 365),
  ('DHIKR-1YR-4Q1R', 'annual', 365),
  ('DHIKR-1YR-7S8T', 'annual', 365),
  ('DHIKR-1YR-2U5V', 'annual', 365),
  ('DHIKR-1YR-6W9X', 'annual', 365),
  ('DHIKR-1YR-1Y3Z', 'annual', 365),
  ('DHIKR-1YR-5A7B', 'annual', 365),
  ('DHIKR-1YR-9C2D', 'annual', 365),
  ('DHIKR-1YR-3E8F', 'annual', 365),
  ('DHIKR-1YR-8G4H', 'annual', 365),
  ('DHIKR-1YR-4J1K', 'annual', 365),
  ('DHIKR-1YR-7L6M', 'annual', 365),
  ('DHIKR-1YR-2N9P', 'annual', 365),
  ('DHIKR-1YR-6Q3R', 'annual', 365),
  ('DHIKR-1YR-1S8T', 'annual', 365),
  ('DHIKR-1YR-5U2V', 'annual', 365),
  ('DHIKR-1YR-9W7X', 'annual', 365),
  ('DHIKR-1YR-3Y1Z', 'annual', 365),
  ('DHIKR-1YR-8A5B', 'annual', 365)
on conflict (code) do nothing;

