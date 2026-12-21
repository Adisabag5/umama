-- The few Supabase pieces the migrations rely on, for a throwaway local
-- Postgres (supabase/test-db). Never run this on a real Supabase project:
-- there these already exist.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

-- Supabase Auth: users, and auth.uid() = the signed-in user's id, read from
-- the request's JWT claims the way Supabase does.
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid
language sql stable
as $$
  select nullif(coalesce(
    current_setting('request.jwt.claim.sub', true),
    current_setting('request.jwt.claims', true)::jsonb ->> 'sub'
  ), '')::uuid
$$;

-- Supabase Storage: only the columns 0003 uses.
create schema storage;
grant usage on schema storage to anon, authenticated, service_role;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text
);
alter table storage.objects enable row level security;
