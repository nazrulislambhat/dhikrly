-- ═══════════════════════════════════════════════════════════════════
--  Daily Adhkār & Du'ā — Supabase Schema
--  Run this entire file in: Supabase Dashboard → SQL Editor → New query
-- ═══════════════════════════════════════════════════════════════════

create extension if not exists "uuid-ossp";

-- ── 1. daily_progress ───────────────────────────────────────────────
create table if not exists public.daily_progress (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  checked     jsonb not null default '{}',
  updated_at  timestamptz not null default now(),
  constraint daily_progress_user_date_unique unique (user_id, date)
);
create index if not exists daily_progress_user_id_idx on public.daily_progress(user_id);
create index if not exists daily_progress_date_idx    on public.daily_progress(date);

-- ── 2. custom_duas ──────────────────────────────────────────────────
create table if not exists public.custom_duas (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  local_id    text not null,
  dua         jsonb not null,
  created_at  timestamptz not null default now(),
  constraint custom_duas_user_local_unique unique (user_id, local_id)
);
create index if not exists custom_duas_user_id_idx on public.custom_duas(user_id);

-- ── 3. user_data ────────────────────────────────────────────────────
create table if not exists public.user_data (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  streak          jsonb not null default '{"current":0,"best":0,"lastComplete":""}',
  notif_settings  jsonb not null default '{}',
  updated_at      timestamptz not null default now()
);

-- ── 4. salah_progress ──────────────────────────────────────────────
create table if not exists public.salah_progress (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  log         jsonb not null default '{}',
  updated_at  timestamptz not null default now(),
  constraint salah_progress_user_date_unique unique (user_id, date)
);
create index if not exists salah_progress_user_id_idx on public.salah_progress(user_id);
create index if not exists salah_progress_date_idx    on public.salah_progress(date);

-- ── 5. practice_entries ─────────────────────────────────────────────
-- One row per item and day prevents a device from replacing unrelated
-- completions when it syncs a changed daily document.
create table if not exists public.practice_entries (
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  area        text not null check (area in ('adhkar', 'salah')),
  item_key    text not null,
  value       jsonb not null,
  updated_at  timestamptz not null default now(),
  constraint practice_entries_user_item_unique unique (user_id, date, area, item_key)
);
create index if not exists practice_entries_user_date_idx
  on public.practice_entries(user_id, date desc);

-- ── 6. push_subscriptions ───────────────────────────────────────────
create table if not exists public.push_subscriptions (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid references auth.users(id) on delete cascade,
  device_id        text,
  subscription     jsonb not null,
  morning_enabled  boolean not null default false,
  morning_time     text not null default '06:00',
  evening_enabled  boolean not null default false,
  evening_time     text not null default '18:00',
  timezone         text not null default 'UTC',
  last_sent_morning date,
  last_sent_evening date,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists push_subs_user_id_idx   on public.push_subscriptions(user_id);
create index if not exists push_subs_device_id_idx on public.push_subscriptions(device_id);
create index if not exists push_subs_morning_idx   on public.push_subscriptions(morning_enabled, morning_time);
create index if not exists push_subs_evening_idx   on public.push_subscriptions(evening_enabled, evening_time);

-- ── 7. local_masjids ───────────────────────────────────────────────
create table if not exists public.local_masjids (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  masjid_id    text not null,
  data         jsonb not null,
  is_selected  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint local_masjids_user_masjid_unique unique (user_id, masjid_id)
);
create index if not exists local_masjids_user_idx on public.local_masjids(user_id);
create index if not exists local_masjids_updated_idx on public.local_masjids(user_id, updated_at desc);

-- ── Row-Level Security ───────────────────────────────────────────────
alter table public.daily_progress     enable row level security;
alter table public.custom_duas        enable row level security;
alter table public.user_data          enable row level security;
alter table public.salah_progress      enable row level security;
alter table public.practice_entries   enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.local_masjids      enable row level security;

-- local_masjids
create policy "Users read own local masjids"   on public.local_masjids for select using (auth.uid() = user_id);
create policy "Users insert own local masjids" on public.local_masjids for insert with check (auth.uid() = user_id);
create policy "Users update own local masjids" on public.local_masjids for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own local masjids" on public.local_masjids for delete using (auth.uid() = user_id);

-- salah_progress
create policy "Users read own salah"   on public.salah_progress for select using (auth.uid() = user_id);
create policy "Users insert own salah" on public.salah_progress for insert with check (auth.uid() = user_id);
create policy "Users update own salah" on public.salah_progress for update using (auth.uid() = user_id);
create policy "Users delete own salah" on public.salah_progress for delete using (auth.uid() = user_id);

-- practice_entries
drop policy if exists "Users read own practice entries" on public.practice_entries;
create policy "Users read own practice entries"
  on public.practice_entries for select using (auth.uid() = user_id);
drop policy if exists "Users insert own practice entries" on public.practice_entries;
create policy "Users insert own practice entries"
  on public.practice_entries for insert with check (auth.uid() = user_id);
drop policy if exists "Users update own practice entries" on public.practice_entries;
create policy "Users update own practice entries"
  on public.practice_entries for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own practice entries" on public.practice_entries;
create policy "Users delete own practice entries"
  on public.practice_entries for delete using (auth.uid() = user_id);

create or replace function public.keep_latest_practice_entry()
returns trigger language plpgsql as $$
begin
  if new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists keep_latest_practice_entry on public.practice_entries;
create trigger keep_latest_practice_entry
  before update on public.practice_entries
  for each row execute function public.keep_latest_practice_entry();

-- daily_progress
create policy "Users read own progress"   on public.daily_progress for select using (auth.uid() = user_id);
create policy "Users insert own progress" on public.daily_progress for insert with check (auth.uid() = user_id);
create policy "Users update own progress" on public.daily_progress for update using (auth.uid() = user_id);
create policy "Users delete own progress" on public.daily_progress for delete using (auth.uid() = user_id);

-- custom_duas
create policy "Users read own duas"   on public.custom_duas for select using (auth.uid() = user_id);
create policy "Users insert own duas" on public.custom_duas for insert with check (auth.uid() = user_id);
create policy "Users update own duas" on public.custom_duas for update using (auth.uid() = user_id);
create policy "Users delete own duas" on public.custom_duas for delete using (auth.uid() = user_id);

-- user_data
create policy "Users read own data"   on public.user_data for select using (auth.uid() = user_id);
create policy "Users insert own data" on public.user_data for insert with check (auth.uid() = user_id);
create policy "Users update own data" on public.user_data for update using (auth.uid() = user_id);

-- push_subscriptions — managed by API routes using service role key
create policy "Service role manages push subs"
  on public.push_subscriptions for all
  using (true)
  with check (true);

-- Backfill from existing per-day documents. ON CONFLICT makes this safe to
-- rerun and leaves already-normalized item values untouched.
insert into public.practice_entries (user_id, date, area, item_key, value, updated_at)
select progress.user_id, progress.date, 'adhkar', entry.key, entry.value, progress.updated_at
from public.daily_progress as progress
cross join lateral jsonb_each(coalesce(progress.checked, '{}'::jsonb)) as entry(key, value)
on conflict (user_id, date, area, item_key) do nothing;

insert into public.practice_entries (user_id, date, area, item_key, value, updated_at)
select progress.user_id, progress.date, 'salah', 'prayer:' || entry.key, entry.value, progress.updated_at
from public.salah_progress as progress
cross join lateral jsonb_each(coalesce(progress.log -> 'prayers', '{}'::jsonb)) as entry(key, value)
on conflict (user_id, date, area, item_key) do nothing;

insert into public.practice_entries (user_id, date, area, item_key, value, updated_at)
select progress.user_id, progress.date, 'salah', 'sunnah:' || entry.key, entry.value, progress.updated_at
from public.salah_progress as progress
cross join lateral jsonb_each(coalesce(progress.log -> 'sunnah', '{}'::jsonb)) as entry(key, value)
on conflict (user_id, date, area, item_key) do nothing;

insert into public.practice_entries (user_id, date, area, item_key, value, updated_at)
select progress.user_id, progress.date, 'salah', 'night:tahajjud', progress.log -> 'tahajjud', progress.updated_at
from public.salah_progress as progress
where progress.log ? 'tahajjud'
on conflict (user_id, date, area, item_key) do nothing;

insert into public.practice_entries (user_id, date, area, item_key, value, updated_at)
select progress.user_id, progress.date, 'salah', 'nafl:' || entry.key, entry.value, progress.updated_at
from public.salah_progress as progress
cross join lateral jsonb_each(coalesce(progress.log -> 'nafl', '{}'::jsonb)) as entry(key, value)
on conflict (user_id, date, area, item_key) do nothing;

-- ── updated_at triggers ──────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger set_daily_progress_updated_at
  before update on public.daily_progress for each row execute function public.set_updated_at();

create trigger set_salah_progress_updated_at
  before update on public.salah_progress for each row execute function public.set_updated_at();

create trigger set_user_data_updated_at
  before update on public.user_data for each row execute function public.set_updated_at();

create trigger set_push_subs_updated_at
  before update on public.push_subscriptions for each row execute function public.set_updated_at();

-- ── 8. user_subscriptions (Stripe Pro Tier) ─────────────────────────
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

create index if not exists user_subs_user_idx   on public.user_subscriptions(user_id);
create index if not exists user_subs_status_idx on public.user_subscriptions(status);
create index if not exists user_subs_tier_idx   on public.user_subscriptions(tier);
create index if not exists user_subs_cust_idx   on public.user_subscriptions(stripe_customer_id);
create index if not exists user_subs_stripe_sub on public.user_subscriptions(stripe_subscription_id);

alter table public.user_subscriptions enable row level security;

create policy "Users read own subscription"
  on public.user_subscriptions for select
  using (auth.uid() = user_id);

create policy "Service role manages subscriptions"
  on public.user_subscriptions for all
  using (true)
  with check (true);

create trigger set_user_subscriptions_updated_at
  before update on public.user_subscriptions
  for each row execute function public.set_updated_at();

-- ── 9. promo_codes (Single-use 1-Year Pro Vouchers) ─────────────────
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

-- ═══════════════════════════════════════════════════════════════════
--  Setup checklist (see README for full instructions):
--  1. Run this SQL in Supabase → SQL Editor
--  2. npx web-push generate-vapid-keys  → add to .env.local
--  3. Add SUPABASE_SERVICE_ROLE_KEY and CRON_SECRET to .env.local
--  4. Deploy — Vercel cron runs automatically
-- ═══════════════════════════════════════════════════════════════════
