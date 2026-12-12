-- Gram Sathi AI Migration 002: Local Rural Services Directory & Trilingual Language Support
-- Safe to run after 001_initial_schema.sql in Supabase Dashboard -> SQL Editor.

-- 1. Allow Hindi ('hi') alongside 'en' and 'kn' in profiles, complaints, and assistant logs
alter table public.profiles
  drop constraint if exists profiles_preferred_language_check;
alter table public.profiles
  add constraint profiles_preferred_language_check
  check (preferred_language in ('en', 'kn', 'hi'));

alter table public.complaints
  drop constraint if exists complaints_language_check;
alter table public.complaints
  add constraint complaints_language_check
  check (language in ('en', 'kn', 'hi'));

alter table public.assistant_conversations
  drop constraint if exists assistant_conversations_language_check;
alter table public.assistant_conversations
  add constraint assistant_conversations_language_check
  check (language in ('en', 'kn', 'hi'));

-- 2. Local Rural Services Directory
create table if not exists public.local_services (
  id uuid primary key default gen_random_uuid(),
  provider_user_id uuid not null references auth.users(id) on delete cascade,
  provider_name text not null,
  category text not null,
  village text not null default '',
  taluk text default '',
  district text not null,
  phone text not null,
  description text not null,
  availability text not null default 'Available',
  price_range text default '',
  verification_status text not null default 'Unverified Community Listing'
    check (verification_status in ('Unverified Community Listing', 'Verified')),
  status text not null default 'active'
    check (status in ('active', 'flagged', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_local_services_category on public.local_services(category);
create index if not exists idx_local_services_district on public.local_services(district);
create index if not exists idx_local_services_status on public.local_services(status);

alter table public.local_services enable row level security;

drop policy if exists "Public can read active local services; owners & admins read all" on public.local_services;
create policy "Public can read active local services; owners & admins read all"
  on public.local_services for select
  using (status = 'active' or auth.uid() = provider_user_id or public.is_admin());

drop policy if exists "Authenticated providers insert own service listing" on public.local_services;
create policy "Authenticated providers insert own service listing"
  on public.local_services for insert
  with check (
    auth.uid() = provider_user_id
    and verification_status = 'Unverified Community Listing'
  );

drop policy if exists "Providers update own listing or admin moderates" on public.local_services;
create policy "Providers update own listing or admin moderates"
  on public.local_services for update
  using (auth.uid() = provider_user_id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = provider_user_id and verification_status = 'Unverified Community Listing')
  );

drop policy if exists "Providers delete own listing or admin removes" on public.local_services;
create policy "Providers delete own listing or admin removes"
  on public.local_services for delete
  using (auth.uid() = provider_user_id or public.is_admin());
