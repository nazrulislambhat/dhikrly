-- Community-submitted masjids with nearby-user peer review.
-- Pending masjids are shown to users within ~5 km to confirm or reject.
-- Once confirmed by 2 distinct users, status becomes 'approved' and the masjid
-- appears in /api/masjids alongside OpenStreetMap and MasjidNearMe results.

create table if not exists public.community_masjids (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 3 and 120),
  name_ar text,
  address text not null default '',
  lat double precision not null check (lat >= -90 and lat <= 90),
  lng double precision not null check (lng >= -180 and lng <= 180),
  facilities text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  confirmations_count integer not null default 1 check (confirmations_count >= 0),
  rejections_count integer not null default 0 check (rejections_count >= 0),
  submitted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_community_masjids_status_coords
  on public.community_masjids (status, lat, lng);

create table if not exists public.community_masjid_votes (
  masjid_id uuid not null references public.community_masjids(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote text not null check (vote in ('confirm', 'reject')),
  created_at timestamptz not null default now(),
  primary key (masjid_id, user_id)
);

alter table public.community_masjids enable row level security;
alter table public.community_masjid_votes enable row level security;

-- Anyone may read approved community masjids. Pending rows and all writes
-- go through authenticated server API routes using the service role client.
drop policy if exists "Read approved community masjids" on public.community_masjids;
create policy "Read approved community masjids"
  on public.community_masjids
  for select
  using (status = 'approved');

drop policy if exists "Read own community masjid votes" on public.community_masjid_votes;
create policy "Read own community masjid votes"
  on public.community_masjid_votes
  for select
  using (auth.uid() = user_id);
