-- Umama · Milestone 3 · the first tables.
-- Run once in Supabase → SQL Editor. Files in this folder run in number order.
--
-- Money is stored in agorot (whole numbers): ₪45 = 4500. No rounding errors.
--
-- Who can see what (Row Level Security):
--   * Anyone (the public website) may read dishes, and menus that are open or
--     closed, with their items. Draft menus stay hidden.
--   * Nobody outside may read or write clients, orders or order items. The
--     website's server saves orders with the secret key, which skips these
--     rules, after working out prices itself.
--   * Adi's own sign-in and edit rights come in Milestone 6.

-- ── Kinds ────────────────────────────────────────────────────────────────
create type dish_category as enum ('mains', 'sides', 'salads');
create type menu_status   as enum ('draft', 'open', 'closed');
create type order_status  as enum ('new', 'confirmed', 'paid', 'picked_up', 'cancelled');

-- ── Dishes: everything Adi knows how to make ────────────────────────────
create table dishes (
  id              uuid primary key default gen_random_uuid(),
  category        dish_category not null,
  name_he         text not null,
  name_en         text not null,
  note_he         text not null default '',   -- short line under the name
  note_en         text not null default '',
  description_he  text not null default '',   -- the "about this dish" text
  description_en  text not null default '',
  price_agorot    integer not null check (price_agorot >= 0),  -- regular price
  photo_url       text,
  active          boolean not null default true,  -- false = hidden everywhere
  sort_order      integer not null default 0,     -- order inside its group
  created_at      timestamptz not null default now()
);

-- ── Menus: one per Friday ───────────────────────────────────────────────
create table menus (
  id              uuid primary key default gen_random_uuid(),
  friday_date     date not null unique
                  check (extract(isodow from friday_date) = 5),  -- must be a Friday
  order_deadline  timestamptz not null,
  pickup_slots    text[] not null default '{}',  -- e.g. {'12:00–13:00','13:00–14:00'}
  status          menu_status not null default 'draft',
  created_at      timestamptz not null default now()
);

-- ── Menu items: which dishes are on a Friday's menu ─────────────────────
create table menu_items (
  menu_id         uuid not null references menus (id) on delete cascade,
  dish_id         uuid not null references dishes (id) on delete restrict,
  price_agorot    integer check (price_agorot >= 0),   -- this week only; empty = the dish's price
  portion_limit   integer check (portion_limit > 0),   -- empty = no limit
  sort_order      integer not null default 0,
  primary key (menu_id, dish_id)
);

-- ── Clients: one per phone number ───────────────────────────────────────
create table clients (
  id              uuid primary key default gen_random_uuid(),
  phone           text not null unique
                  check (phone ~ '^\+[1-9][0-9]{7,14}$'),  -- international, e.g. +972501234567
  name            text not null,
  notes           text not null default '',  -- Adi's private notes (allergies …)
  created_at      timestamptz not null default now()
);

-- ── Orders ──────────────────────────────────────────────────────────────
create table orders (
  id              uuid primary key default gen_random_uuid(),
  number          bigint generated always as identity unique,  -- "order #12", for WhatsApp
  menu_id         uuid not null references menus (id) on delete restrict,
  client_id       uuid not null references clients (id) on delete restrict,
  pickup_slot     text not null,
  client_notes    text not null default '',
  status          order_status not null default 'new',
  total_agorot    integer not null check (total_agorot >= 0),  -- worked out by the server
  created_at      timestamptz not null default now()
);

-- Each dish in an order. Name and price are copied at ordering time, so a
-- later change to the dish never changes an old order.
create table order_items (
  order_id           uuid not null references orders (id) on delete cascade,
  dish_id            uuid not null references dishes (id) on delete restrict,
  dish_name_he       text not null,
  dish_name_en       text not null,
  quantity           integer not null check (quantity > 0),
  unit_price_agorot  integer not null check (unit_price_agorot >= 0),
  primary key (order_id, dish_id)
);

create index orders_menu_idx   on orders (menu_id);
create index orders_client_idx on orders (client_id);

-- ── Access rules ────────────────────────────────────────────────────────
alter table dishes      enable row level security;
alter table menus       enable row level security;
alter table menu_items  enable row level security;
alter table clients     enable row level security;
alter table orders      enable row level security;
alter table order_items enable row level security;

create policy "public reads active dishes"
  on dishes for select to anon, authenticated
  using (active);

create policy "public reads published menus"
  on menus for select to anon, authenticated
  using (status in ('open', 'closed'));

create policy "public reads items of published menus"
  on menu_items for select to anon, authenticated
  using (exists (
    select 1 from menus m
    where m.id = menu_items.menu_id and m.status in ('open', 'closed')
  ));

-- clients, orders, order_items: no policies on purpose = closed to the public.

-- Table rights (the policies above narrow these to rows). Supabase gives the
-- public roles full rights on new tables by default; take them back first so
-- the public can only ever read, and only the three menu tables.
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant select on dishes, menus, menu_items to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
