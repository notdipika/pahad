-- ================================================================
-- PAHAD – Supabase Schema
-- Run this in the Supabase SQL Editor
-- ================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ── Areas ──────────────────────────────────────────────────────
create table if not exists areas (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null unique,
  district   text not null,
  lat        float,
  lng        float,
  created_at timestamptz default now()
);

-- ── Profiles ───────────────────────────────────────────────────
create table if not exists profiles (
  id              uuid primary key references auth.users on delete cascade,
  email           text,
  full_name       text,
  avatar_url      text,
  role            text not null check (role in ('chw', 'supervisor')),
  area_id         uuid references areas(id)
);

-- ── Households ─────────────────────────────────────────────────
create table if not exists households (
  id                uuid primary key default uuid_generate_v4(),
  code              text not null unique,
  head_of_household text not null,
  address           text not null,
  area_id           uuid references areas(id),
  assigned_chw_id   uuid references profiles(id),
  risk_level        text not null default 'low'
                    check (risk_level in ('low','moderate','high','critical')),
  latest_score      int,
  last_visit_at     timestamptz,
  status            text not null default 'active'
                    check (status in ('active','referred','resolved')),
  lat               float,
  lng               float,
  created_at        timestamptz default now()
);

-- ── Visits ─────────────────────────────────────────────────────
create table if not exists visits (
  id                    uuid primary key default uuid_generate_v4(),
  household_id          uuid references households(id) on delete cascade,
  chw_id                uuid references profiles(id),
  -- signals (0-2)
  sleep_disturbance     int not null default 0,
  appetite_change       int not null default 0,
  social_withdrawal     int not null default 0,
  trauma_or_loss        int not null default 0,
  reduced_activity      int not null default 0,
  hopelessness          int not null default 0,
  substance_use         int not null default 0,
  self_harm_indicators  int not null default 0,
  -- output
  score                 int not null check (score >= 0 and score <= 100),
  risk_level            text not null check (risk_level in ('low','moderate','high','critical')),
  explanation_en        text,
  explanation_ne        text,
  notes                 text,
  created_at            timestamptz default now()
);

-- ── RLS ────────────────────────────────────────────────────────
alter table profiles    enable row level security;
alter table households  enable row level security;
alter table visits      enable row level security;
alter table areas       enable row level security;

-- Areas: readable by everyone authenticated
create policy "Areas readable by authenticated"
  on areas for select using (auth.uid() is not null);

-- Profiles: own row
create policy "Profile owner select"
  on profiles for select using (auth.uid() = id);
create policy "Profile owner update"
  on profiles for update using (auth.uid() = id);

-- Households: CHW sees assigned; supervisor sees all
create policy "CHW household select"
  on households for select using (
    assigned_chw_id = auth.uid()
    or exists (select 1 from profiles where id = auth.uid() and role = 'supervisor')
  );
create policy "Supervisor household update"
  on households for update using (
    exists (select 1 from profiles where id = auth.uid() and role = 'supervisor')
  );

-- Visits: CHW sees own; supervisor sees all; CHW inserts
create policy "CHW visit select"
  on visits for select using (
    chw_id = auth.uid()
    or exists (select 1 from profiles where id = auth.uid() and role = 'supervisor')
  );
create policy "CHW visit insert"
  on visits for insert with check (chw_id = auth.uid());

