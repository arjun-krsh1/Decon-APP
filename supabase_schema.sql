-- ════════════════════════════════════════════════════════════════════════
-- Deconstruct — Supabase schema (Phase 1: foundation)
-- Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to re-run: every object uses IF NOT EXISTS / CREATE OR REPLACE.
-- ════════════════════════════════════════════════════════════════════════

-- ── Helper: keep updated_at fresh ─────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- ════════════════════════════════════════════════════════════════════════
-- profiles — one row per user (1:1 with auth.users)
-- ════════════════════════════════════════════════════════════════════════
create table if not exists public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  email               text,
  name                text,
  dob                 date,
  gender              text,
  skin_type           text,
  concerns            text[]  default '{}',
  goals               text[]  default '{}',
  sensitivities       text[]  default '{}',
  avatar_url          text,
  -- gamification mirror (kept in sync from the app)
  xp                  integer default 0,
  streak              integer default 0,
  longest_streak      integer default 0,
  check_ins           integer default 0,
  -- consent (light-touch; harden later if needed)
  analytics_consent   boolean default true,
  consent_at          timestamptz,
  onboarded_at        timestamptz,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ════════════════════════════════════════════════════════════════════════
-- routines + routine_items — the regimens users build
-- ════════════════════════════════════════════════════════════════════════
create table if not exists public.routines (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  type          text not null default 'custom',   -- 'am' | 'pm' | 'custom'
  reminder_time text,                              -- 'HH:MM' local
  frequency     text,                              -- 'daily' | 'weekly' | ...
  created_at    timestamptz default now(),
  updated_at    timestamptz default now(),
  archived_at   timestamptz
);
create index if not exists idx_routines_user on public.routines(user_id);
drop trigger if exists trg_routines_updated on public.routines;
create trigger trg_routines_updated before update on public.routines
  for each row execute function public.set_updated_at();

create table if not exists public.routine_items (
  id                  uuid primary key default gen_random_uuid(),
  routine_id          uuid not null references public.routines(id) on delete cascade,
  user_id             uuid not null references auth.users(id) on delete cascade,
  product_id          text,        -- our catalogue id, when it's a Deconstruct product
  product_name        text,        -- always set — human-readable, no catalogue lookup needed
  custom_product_name text,        -- free text, when it's NOT a Deconstruct product
  brand               text,        -- competitor intel when product_id is null
  category            text,
  step_order          integer default 0,
  created_at          timestamptz default now()
);
-- backfill columns onto existing tables (safe to re-run)
alter table public.routine_items add column if not exists product_name text;
alter table public.routine_items add column if not exists category text;
create index if not exists idx_routine_items_routine on public.routine_items(routine_id);

-- ════════════════════════════════════════════════════════════════════════
-- shelf_items — what's on a user's shelf (incl. products we don't sell)
-- ════════════════════════════════════════════════════════════════════════
create table if not exists public.shelf_items (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  product_id          text,
  product_name        text,        -- always set — human-readable
  custom_product_name text,
  brand               text,
  category            text,
  status              text default 'active',   -- 'active' | 'finished' | 'removed'
  added_at            timestamptz default now(),
  removed_at          timestamptz
);
-- backfill columns onto existing tables (safe to re-run)
alter table public.shelf_items add column if not exists product_name text;
alter table public.shelf_items add column if not exists category text;
create index if not exists idx_shelf_user on public.shelf_items(user_id);

-- ════════════════════════════════════════════════════════════════════════
-- analyses — Skin AI results over time (future-ready)
-- ════════════════════════════════════════════════════════════════════════
create table if not exists public.analyses (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  scores            jsonb,           -- { hydration: 0-100, ... }
  detected_concerns text[] default '{}',
  image_ref         text,            -- storage path; raw images never hit the dashboard
  created_at        timestamptz default now()
);
create index if not exists idx_analyses_user on public.analyses(user_id);

-- ════════════════════════════════════════════════════════════════════════
-- location_snapshots — coarse geo + weather context
-- ════════════════════════════════════════════════════════════════════════
create table if not exists public.location_snapshots (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  city        text,
  region      text,
  uv_index    numeric,
  weather     text,
  captured_at timestamptz default now()
);
create index if not exists idx_location_user on public.location_snapshots(user_id);

-- ════════════════════════════════════════════════════════════════════════
-- events — append-only behavioural log (the analytics goldmine)
-- ════════════════════════════════════════════════════════════════════════
create table if not exists public.events (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users(id) on delete cascade,
  type        text not null,    -- 'routine_created' | 'shelf_added' | 'checkin_completed' | ...
  payload     jsonb default '{}',
  platform    text,
  app_version text,
  occurred_at timestamptz default now()
);
create index if not exists idx_events_user on public.events(user_id);
create index if not exists idx_events_type on public.events(type);
create index if not exists idx_events_time on public.events(occurred_at);

-- ════════════════════════════════════════════════════════════════════════
-- Row-Level Security — every user can touch ONLY their own rows
-- ════════════════════════════════════════════════════════════════════════
alter table public.profiles           enable row level security;
alter table public.routines           enable row level security;
alter table public.routine_items      enable row level security;
alter table public.shelf_items        enable row level security;
alter table public.analyses           enable row level security;
alter table public.location_snapshots enable row level security;
alter table public.events             enable row level security;

-- profiles: keyed on id
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- everything else: keyed on user_id
do $$
declare t text;
begin
  foreach t in array array[
    'routines','routine_items','shelf_items','analyses','location_snapshots','events'
  ] loop
    execute format('drop policy if exists "own rows" on public.%I;', t);
    execute format(
      'create policy "own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t);
  end loop;
end $$;

-- ════════════════════════════════════════════════════════════════════════
-- Phase 3 (dashboard aggregate VIEWS) will be appended here later.
-- They read across all users via the service_role key on the dashboard server.
-- ════════════════════════════════════════════════════════════════════════
