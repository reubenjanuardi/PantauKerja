-- Fix: infinite recursion in profiles RLS policies
-- The original SELECT policy queried "profiles" from within a profiles policy,
-- causing infinite recursion. We fix this using a SECURITY DEFINER function
-- that bypasses RLS to safely look up the current user's church_id.

-- Step 1: Create a helper function that reads the current user's church_id
-- without triggering RLS (security definer runs as the function owner, bypassing RLS)
create or replace function public.get_my_church_id()
returns uuid
language sql
security definer
stable
as $$
  select church_id from public.profiles where id = auth.uid()
$$;

-- Step 2: Drop the old recursive policies
drop policy if exists "Profiles viewable by church members" on profiles;
drop policy if exists "Churches are viewable by members" on churches;
drop policy if exists "Reports viewable by church members" on daily_reports;
drop policy if exists "Payroll viewable by self and admins" on payroll;
drop policy if exists "Attendance viewable by self and admins" on attendance;

-- Step 3: Re-create profiles policies (non-recursive)

-- Users can always view their own profile (no subquery needed)
create policy "Users can view their own profile"
  on profiles for select
  using (id = auth.uid());

-- Users can view other profiles in their church (uses the helper function, not a subquery on profiles)
create policy "Users can view church member profiles"
  on profiles for select
  using (church_id = public.get_my_church_id());

-- Step 4: Re-create churches policy using the helper function
create policy "Churches are viewable by members"
  on churches for select
  using (id = public.get_my_church_id());

-- Step 5: Re-create daily_reports policy using the helper function
create policy "Reports viewable by church members"
  on daily_reports for select
  using (church_id = public.get_my_church_id());

-- Step 6: Re-create payroll policy using the helper function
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

-- Step 7: Re-create attendance policy using the helper function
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
