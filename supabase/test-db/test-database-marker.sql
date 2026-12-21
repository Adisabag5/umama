-- Marks a database as a throwaway TEST database (supabase/test-db/stack.sh).
-- Playwright refuses to run unless the configured Supabase answers with this
-- row, so a test run pointed at production stops before it starts (U-03).
-- NEVER run this on the production project.
create table umama_test_database (marked_at timestamptz not null default now());
insert into umama_test_database default values;
grant select on umama_test_database to anon, authenticated, service_role;
