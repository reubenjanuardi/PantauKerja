-- Enable necessary extensions
create extension if not exists "postgis"; -- For GPS location if needed, or just use float

-- Create Enums
create type user_role as enum ('super_admin', 'admin_sekretariat', 'karyawan');
create type payroll_status as enum ('draft', 'pending', 'paid', 'late');

-- Create Tables

-- 1. Churches (Tenants)
create table churches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  subscription_status text default 'active',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Profiles (Linked to auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role user_role default 'karyawan',
  church_id uuid references churches(id),
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Attendance (GPS based)
create table attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) not null,
  church_id uuid references churches(id) not null,
  check_in_time timestamp with time zone,
  check_out_time timestamp with time zone,
  check_in_location geography(POINT),
  check_out_location geography(POINT),
  status text default 'present',
  date date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Daily Reports (Logbooks)
create table daily_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) not null,
  church_id uuid references churches(id) not null,
  content text not null,
  photo_urls text[],
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Payroll
create table payroll (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) not null,
  church_id uuid references churches(id) not null,
  amount decimal(10, 2) not null,
  status payroll_status default 'draft',
  period_start date,
  period_end date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS)

alter table churches enable row level security;
alter table profiles enable row level security;
alter table attendance enable row level security;
alter table daily_reports enable row level security;
alter table payroll enable row level security;

-- =====================
-- RLS POLICIES
-- =====================

-- Churches: Visible to members of that church
create policy "Churches are viewable by members"
  on churches for select
  using (
    id in (
      select church_id from profiles
      where profiles.id = auth.uid()
    )
  );

-- Churches: Any authenticated user can create a church (for first-time onboarding)
create policy "Authenticated users can create a church"
  on churches for insert
  with check (auth.uid() is not null);

-- Profiles: Users can view profiles in their church
create policy "Profiles viewable by church members"
  on profiles for select
  using (
    church_id in (
      select church_id from profiles
      where profiles.id = auth.uid()
    )
  );

-- Profiles: Users can update their own profile
create policy "Users can update their own profile"
  on profiles for update
  using (id = auth.uid());

-- Attendance: Users can view their own, Admins view all in church
create policy "Attendance viewable by self and admins"
  on attendance for select
  using (
    user_id = auth.uid() or
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.role in ('super_admin', 'admin_sekretariat')
      and profiles.church_id = attendance.church_id
    )
  );

create policy "Attendance insertable by self"
  on attendance for insert
  with check (user_id = auth.uid());

-- Daily Reports: Viewable by church members
create policy "Reports viewable by church members"
  on daily_reports for select
  using (
    church_id in (
      select church_id from profiles
      where profiles.id = auth.uid()
    )
  );

create policy "Reports insertable by self"
  on daily_reports for insert
  with check (user_id = auth.uid());

-- Payroll: Viewable by self and admins
create policy "Payroll viewable by self and admins"
  on payroll for select
  using (
    user_id = auth.uid() or
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.role in ('super_admin', 'admin_sekretariat')
      and profiles.church_id = payroll.church_id
    )
  );

-- =====================
-- Auto-create profile on signup
-- =====================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
