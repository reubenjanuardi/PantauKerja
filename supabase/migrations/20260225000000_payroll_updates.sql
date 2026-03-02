-- Add salary_base to profiles for payroll calculation
alter table profiles
  add column if not exists salary_base decimal(12, 2) default 3000000;

-- Add notes column to payroll for slip details
alter table payroll
  add column if not exists notes text;

-- Payroll: Admins can insert payroll records for their church
create policy "Payroll insertable by admins"
  on payroll for insert
  with check (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.role in ('super_admin', 'admin_sekretariat')
      and profiles.church_id = payroll.church_id
    )
  );

-- Payroll: Admins can update payroll records for their church
create policy "Payroll updatable by admins"
  on payroll for update
  using (
    exists (
      select 1 from profiles
      where profiles.id = auth.uid()
      and profiles.role in ('super_admin', 'admin_sekretariat')
      and profiles.church_id = payroll.church_id
    )
  );
