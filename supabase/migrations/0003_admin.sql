-- Umama · Milestone 6 · the admin page.
-- Run once in Supabase → SQL Editor, after 0002_place_order.sql.
--
-- Who is an admin: a signed-in Supabase user listed in `admins`. Sign-ups are
-- switched off in Supabase, and Adi adds her own account to this table once
-- (see CLAUDE.md), so in practice "admin" means Adi.
--
-- Admins may read and change every table (the public rules from 0001 still
-- apply to everyone else), and upload dish photos to the `dish-photos`
-- storage bucket. Photos in that bucket are public, like the menu itself.

create table admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table admins enable row level security;

-- True when the signed-in user is an admin. Security definer, so it can read
-- `admins` whatever the caller's own rights are.
create function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;
revoke execute on function is_admin() from public;
grant execute on function is_admin() to anon, authenticated, service_role;

create policy "admins see themselves" on admins
  for select to authenticated using (user_id = auth.uid());

create policy "admin manages dishes"      on dishes      for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin manages menus"       on menus       for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin manages menu items"  on menu_items  for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin manages clients"     on clients     for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin manages orders"      on orders      for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin manages order items" on order_items for all to authenticated using (is_admin()) with check (is_admin());

-- Table rights for signed-in users; the policies above narrow them to admins.
grant select, insert, update, delete
  on dishes, menus, menu_items, clients, orders, order_items
  to authenticated;
grant select on admins to authenticated;

-- ── Dish photos ─────────────────────────────────────────────────────────
-- Public bucket: anyone can view a photo by its address. Up to 5 MB each,
-- JPEG / PNG / WebP only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dish-photos', 'dish-photos', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "admin lists dish photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'dish-photos' and public.is_admin());
create policy "admin uploads dish photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'dish-photos' and public.is_admin());
create policy "admin replaces dish photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'dish-photos' and public.is_admin());
create policy "admin deletes dish photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'dish-photos' and public.is_admin());
