-- Gram Sathi AI — Complete Supabase Database Schema & Row Level Security
-- Run this script once in the Supabase Dashboard -> SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS and DROP POLICY IF EXISTS).

create extension if not exists "pgcrypto";

-- Preserve existing connection_test table if present
create table if not exists public.connection_test (
  id bigint primary key,
  message text not null
);

insert into public.connection_test (id, message)
values (1, 'GramSathi AI database connected!')
on conflict (id) do nothing;

-- ============================================================================
-- 1. USER PROFILES & PREFERENCES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text default '',
  village text default '',
  taluk text default '',
  district text default 'Bangalore Rural',
  state text not null default 'Karnataka',
  role text not null default 'citizen' check (role in ('citizen', 'admin')),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'kn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper function to verify admin role without recursive RLS lookups
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'citizen');

drop policy if exists "Users can update own profile without escalating role" on public.profiles;
create policy "Users can update own profile without escalating role"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()))
  );

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, preferred_language, district)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'en'),
    coalesce(new.raw_user_meta_data ->> 'district', 'Bangalore Rural')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. COMPLAINTS & GRIEVANCES (Private by default; public tracking via RPC)
-- ============================================================================
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  language text not null default 'en' check (language in ('en', 'kn')),
  predicted_category text not null default 'Other',
  predicted_confidence numeric(5,2) default 0,
  category text not null,
  category_corrected boolean not null default false,
  village text not null default '',
  taluk text default '',
  district text not null,
  location_details text default '',
  status text not null default 'Submitted'
    check (status in ('Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected')),
  admin_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_complaints_user_id on public.complaints(user_id);
create index if not exists idx_complaints_ref on public.complaints(reference_number);
create index if not exists idx_complaints_status on public.complaints(status);

alter table public.complaints enable row level security;

drop policy if exists "Citizens read own complaints or admins read all" on public.complaints;
create policy "Citizens read own complaints or admins read all"
  on public.complaints for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Authenticated citizens create own complaints" on public.complaints;
create policy "Authenticated citizens create own complaints"
  on public.complaints for insert
  with check (auth.uid() = user_id and status = 'Submitted');

drop policy if exists "Admins can update complaint status" on public.complaints;
create policy "Admins can update complaint status"
  on public.complaints for update
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  old_status text,
  new_status text not null,
  note text default '',
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_complaint_history_cid on public.complaint_status_history(complaint_id);

alter table public.complaint_status_history enable row level security;

drop policy if exists "Read own complaint history or admin" on public.complaint_status_history;
create policy "Read own complaint history or admin"
  on public.complaint_status_history for select
  using (
    public.is_admin() or exists (
      select 1 from public.complaints c
      where c.id = complaint_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Insert complaint history for owner or admin" on public.complaint_status_history;
create policy "Insert complaint history for owner or admin"
  on public.complaint_status_history for insert
  with check (
    public.is_admin() or exists (
      select 1 from public.complaints c
      where c.id = complaint_id and c.user_id = auth.uid()
    )
  );

-- Privacy-safe tracking RPC: exposes only non-PII status fields by exact reference number
create or replace function public.track_complaint_status(ref_no text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c_row public.complaints%rowtype;
  history_json jsonb;
begin
  select * into c_row
  from public.complaints
  where upper(reference_number) = upper(trim(ref_no))
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'old_status', h.old_status,
        'new_status', h.new_status,
        'note', h.note,
        'created_at', h.created_at
      ) order by h.created_at asc
    ),
    '[]'::jsonb
  ) into history_json
  from public.complaint_status_history h
  where h.complaint_id = c_row.id;

  return jsonb_build_object(
    'reference_number', c_row.reference_number,
    'title', c_row.title,
    'category', c_row.category,
    'district', c_row.district,
    'status', c_row.status,
    'admin_notes', c_row.admin_notes,
    'created_at', c_row.created_at,
    'updated_at', c_row.updated_at,
    'history', history_json
  );
end;
$$;

-- Anonymous aggregated complaint stats for dashboard analytics (no PII)
create or replace function public.get_complaint_analytics()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total', (select count(*) from public.complaints),
    'by_status', coalesce((
      select jsonb_object_agg(status, cnt)
      from (select status, count(*) as cnt from public.complaints group by status) s
    ), '{}'::jsonb),
    'by_category', coalesce((
      select jsonb_object_agg(category, cnt)
      from (select category, count(*) as cnt from public.complaints group by category) c
    ), '{}'::jsonb)
  );
$$;

-- ============================================================================
-- 3. RURAL MARKETPLACE & INQUIRIES
-- ============================================================================
create table if not exists public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  seller_name text not null,
  seller_contact text not null,
  title text not null,
  description text not null,
  category text not null,
  quantity numeric(12,2) not null check (quantity > 0),
  unit text not null default 'kg',
  price numeric(12,2) not null check (price >= 0),
  district text not null,
  village text default '',
  image_url text default '',
  status text not null default 'active' check (status in ('active', 'sold', 'flagged', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_marketplace_status on public.marketplace_listings(status);
create index if not exists idx_marketplace_seller on public.marketplace_listings(seller_id);

alter table public.marketplace_listings enable row level security;

drop policy if exists "Public can read active listings; owners & admins read own/all" on public.marketplace_listings;
create policy "Public can read active listings; owners & admins read own/all"
  on public.marketplace_listings for select
  using (status = 'active' or auth.uid() = seller_id or public.is_admin());

drop policy if exists "Authenticated sellers insert own listings" on public.marketplace_listings;
create policy "Authenticated sellers insert own listings"
  on public.marketplace_listings for insert
  with check (auth.uid() = seller_id);

drop policy if exists "Sellers update own listings or admin moderates" on public.marketplace_listings;
create policy "Sellers update own listings or admin moderates"
  on public.marketplace_listings for update
  using (auth.uid() = seller_id or public.is_admin())
  with check (auth.uid() = seller_id or public.is_admin());

drop policy if exists "Sellers delete own listings or admin removes" on public.marketplace_listings;
create policy "Sellers delete own listings or admin removes"
  on public.marketplace_listings for delete
  using (auth.uid() = seller_id or public.is_admin());

create table if not exists public.marketplace_inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.marketplace_listings(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  buyer_name text not null,
  buyer_contact text not null,
  message text not null,
  status text not null default 'sent' check (status in ('sent', 'replied', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.marketplace_inquiries enable row level security;

drop policy if exists "Buyer or seller can read own inquiries" on public.marketplace_inquiries;
create policy "Buyer or seller can read own inquiries"
  on public.marketplace_inquiries for select
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

drop policy if exists "Authenticated buyer can create inquiry" on public.marketplace_inquiries;
create policy "Authenticated buyer can create inquiry"
  on public.marketplace_inquiries for insert
  with check (auth.uid() = buyer_id);

drop policy if exists "Seller or buyer can update inquiry status" on public.marketplace_inquiries;
create policy "Seller or buyer can update inquiry status"
  on public.marketplace_inquiries for update
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

-- ============================================================================
-- 4. JOBS & EMPLOYMENT (Job Profiles & Saved Portal/Application Tracker)
-- ============================================================================
create table if not exists public.job_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null default '',
  district text default '',
  education_level text default '',
  skills text[] not null default '{}',
  experience_years numeric(4,1) default 0,
  preferred_sector text default 'Both',
  resume_summary text default '',
  updated_at timestamptz not null default now()
);

alter table public.job_profiles enable row level security;

drop policy if exists "Users manage own job profile" on public.job_profiles;
create policy "Users manage own job profile"
  on public.job_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null,
  job_title text not null,
  organization text default '',
  sector text default 'Government',
  location text default 'Karnataka',
  source_name text default '',
  source_url text default '',
  application_status text not null default 'Saved'
    check (application_status in ('Saved', 'Applied', 'Interview', 'Archived')),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, job_id)
);

alter table public.saved_jobs enable row level security;

drop policy if exists "Users manage own saved jobs" on public.saved_jobs;
create policy "Users manage own saved jobs"
  on public.saved_jobs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 5. SAVED SCHEMES & SAVED SCHOLARSHIPS
-- ============================================================================
create table if not exists public.saved_schemes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scheme_slug text not null,
  scheme_name text not null,
  level text default '',
  category text default '',
  official_url text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  unique(user_id, scheme_slug)
);

alter table public.saved_schemes enable row level security;

drop policy if exists "Users manage own saved schemes" on public.saved_schemes;
create policy "Users manage own saved schemes"
  on public.saved_schemes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.saved_scholarships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scholarship_id text not null,
  scholarship_name text not null,
  provider text default '',
  official_url text default '',
  created_at timestamptz not null default now(),
  unique(user_id, scholarship_id)
);

alter table public.saved_scholarships enable row level security;

drop policy if exists "Users manage own saved scholarships" on public.saved_scholarships;
create policy "Users manage own saved scholarships"
  on public.saved_scholarships for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 6. BILINGUAL ASSISTANT CONVERSATION LOGS (Private per user)
-- ============================================================================
create table if not exists public.assistant_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_context text not null default 'home',
  language text not null default 'en' check (language in ('en', 'kn')),
  user_message text not null,
  assistant_reply text not null,
  mode text not null default 'dataset_retrieval',
  created_at timestamptz not null default now()
);

alter table public.assistant_conversations enable row level security;

drop policy if exists "Users manage own assistant history" on public.assistant_conversations;
create policy "Users manage own assistant history"
  on public.assistant_conversations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 7. SUPABASE STORAGE BUCKET FOR MARKETPLACE PRODUCT IMAGES
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('marketplace-images', 'marketplace-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read marketplace images" on storage.objects;
create policy "Public read marketplace images"
  on storage.objects for select
  using (bucket_id = 'marketplace-images');

drop policy if exists "Authenticated upload own marketplace images" on storage.objects;
create policy "Authenticated upload own marketplace images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'marketplace-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Owners delete own marketplace images" on storage.objects;
create policy "Owners delete own marketplace images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'marketplace-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
