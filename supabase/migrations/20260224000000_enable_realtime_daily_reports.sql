-- Enable Supabase Realtime for daily_reports table
-- This allows the Admin Dashboard to receive live INSERT events
alter publication supabase_realtime add table daily_reports;
