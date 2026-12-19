-- Change-log sync (2.12.0)
--
-- Every change a signed-in person makes on a device is one row in sync_ops,
-- numbered by the server. Devices remember the last number they have seen and
-- fetch only newer rows; Realtime pushes each new row to the person's other
-- open devices over a websocket, so a change shows elsewhere within a second.
-- Rows are never edited: a device only reads and adds its own.
--
-- sync_snapshots holds one compact copy of everything per person, up to a row
-- number, so a new device starts from the snapshot instead of the whole log.

create table if not exists public.sync_ops (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  op_id uuid not null,
  device_id text not null,
  key text not null,
  type text not null check (type in ('set', 'unset', 'incr', 'add', 'del')),
  path text[] not null default '{}',
  value jsonb,
  client_ts timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, op_id)
);

create index if not exists sync_ops_user_id_id_idx on public.sync_ops (user_id, id);

alter table public.sync_ops enable row level security;

drop policy if exists "sync_ops read own" on public.sync_ops;
create policy "sync_ops read own" on public.sync_ops
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "sync_ops add own" on public.sync_ops;
create policy "sync_ops add own" on public.sync_ops
  for insert to authenticated with check (user_id = (select auth.uid()));

create table if not exists public.sync_snapshots (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  last_op_id bigint not null default 0,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.sync_snapshots enable row level security;

drop policy if exists "sync_snapshots read own" on public.sync_snapshots;
create policy "sync_snapshots read own" on public.sync_snapshots
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "sync_snapshots add own" on public.sync_snapshots;
create policy "sync_snapshots add own" on public.sync_snapshots
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "sync_snapshots update own" on public.sync_snapshots;
create policy "sync_snapshots update own" on public.sync_snapshots
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sync_ops'
  ) then
    alter publication supabase_realtime add table public.sync_ops;
  end if;
end $$;
