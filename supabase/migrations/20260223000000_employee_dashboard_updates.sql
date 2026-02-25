-- Add category column to daily_reports
alter table daily_reports add column if not exists category text default 'General';

-- Allow users to update their own attendance (needed for clock-out)
create policy "Attendance updatable by self"
  on attendance for update
  using (user_id = auth.uid());
