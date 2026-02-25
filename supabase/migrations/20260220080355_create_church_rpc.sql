-- Create a SECURITY DEFINER function to handle church creation + profile update.
-- This runs as the DB owner, bypassing RLS entirely — perfect for the one-time
-- onboarding flow where a new user creates their first church.
create or replace function public.create_church_for_user(
  church_name text,
  church_address text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_church_id uuid;
begin
  -- Ensure only authenticated users can call this
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  -- Ensure user doesn't already have a church
  if exists (select 1 from profiles where id = auth.uid() and church_id is not null) then
    raise exception 'User already belongs to a church';
  end if;

  -- Insert the new church
  insert into churches (name, address)
  values (church_name, church_address)
  returning id into new_church_id;

  -- Update the profile: set church_id and role to super_admin
  update profiles
  set church_id = new_church_id,
      role = 'super_admin'
  where id = auth.uid();

  return new_church_id;
end;
$$;

-- Grant execute permission to authenticated users
grant execute on function public.create_church_for_user(text, text) to authenticated;
