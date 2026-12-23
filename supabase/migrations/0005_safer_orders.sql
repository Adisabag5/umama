-- Umama · safer orders: no duplicates, fewer fakes, client names stay.
-- Run once in Supabase → SQL Editor, after 0004_restore_order_limits.sql and
-- BEFORE the website version that uses it goes live. Backward-compatible: the
-- website version before this one keeps working (it leaves out the new
-- parameters).
--
-- 1. Retries. The order form sends an id with every order (p_request_id). If
--    an order with that id is already saved — the connection dropped before
--    the client saw the answer — place_order() returns that order and saves
--    nothing. "changed": true means the retry asked for something else than
--    what was saved, so the website can say so.
-- 2. Fake orders. The limit of 3 orders per phone per hour doesn't stop made-up
--    phone numbers, so one internet connection (p_visitor, a keyed hash of its
--    address, never the address) can send 8 orders and 80 portions an hour.
--    Generous on purpose: phones on one mobile network can share an address.
--    Visits are deleted after a day, with the next order.
-- 3. Names. Anyone can type any phone number, so an order no longer renames
--    the client. Each order keeps the name typed on it (orders.client_name).

alter table orders
  add column request_id  uuid unique,
  add column client_name text not null default '';

update orders o set client_name = c.name from clients c where c.id = o.client_id;

create table order_visitors (
  id          bigint generated always as identity primary key,
  visitor     text not null,
  portions    integer not null,
  created_at  timestamptz not null default now()
);
create index order_visitors_idx on order_visitors (visitor, created_at);

-- Closed to everyone; only place_order() uses it.
alter table order_visitors enable row level security;
revoke all on order_visitors from anon, authenticated;

drop function place_order(uuid, text, text, text, text, jsonb);

create function place_order(
  p_menu_id     uuid,
  p_phone       text,
  p_name        text,
  p_pickup_slot text,
  p_notes       text,
  p_items       jsonb,               -- [{"dish_id": "…", "quantity": 2}, …]
  p_request_id  uuid default null,   -- the same for every retry of one order
  p_visitor     text default null    -- null = unknown, not limited
)
returns jsonb  -- {"number": 12, "total_agorot": 16500, "changed": false, "items": […]}
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_menu      menus%rowtype;
  v_saved     orders%rowtype;
  v_changed   boolean := false;
  v_portions  integer;
  v_visits    integer;
  v_visited   integer;
  v_client_id uuid;
  v_order_id  uuid;
  v_total     integer;
begin
  -- Lock this menu: orders for it are placed one at a time.
  select * into v_menu from menus where id = p_menu_id for update;

  -- Already saved? Checked first, so a retry finds its order even after the
  -- deadline, or once its own portions sold the dish out.
  if p_request_id is not null then
    select * into v_saved from orders where request_id = p_request_id;
  end if;

  if v_saved.id is not null then
    v_order_id := v_saved.id;
    v_changed := v_saved.menu_id <> p_menu_id
      or v_saved.pickup_slot <> p_pickup_slot
      or v_saved.client_notes <> coalesce(p_notes, '')
      or v_saved.client_name <> p_name
      or not exists (select 1 from clients c where c.id = v_saved.client_id and c.phone = p_phone)
      or (select jsonb_object_agg(oi.dish_id, oi.quantity)
          from order_items oi where oi.order_id = v_saved.id)
         is distinct from
         (select jsonb_object_agg(r.dish_id, r.quantity)
          from (select (e ->> 'dish_id')::uuid as dish_id,
                       sum((e ->> 'quantity')::integer)::integer as quantity
                from jsonb_array_elements(p_items) e
                group by 1) r);
  else
    if v_menu.id is null or v_menu.status <> 'open' or now() >= v_menu.order_deadline then
      raise exception 'menu_closed';
    end if;

    if not (p_pickup_slot = any (v_menu.pickup_slots)) then
      raise exception 'bad_pickup_slot';
    end if;

    if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
      raise exception 'empty_order';
    end if;

    if (select count(*) from orders o join clients c on c.id = o.client_id
        where c.phone = p_phone and o.created_at > now() - interval '1 hour') >= 3 then
      raise exception 'too_many_orders';
    end if;

    -- The requested dishes, merged by dish, with this week's price and limit.
    drop table if exists requested;
    create temp table requested on commit drop as
    with req as (
      select (e ->> 'dish_id')::uuid as dish_id,
             sum((e ->> 'quantity')::integer)::integer as quantity
      from jsonb_array_elements(p_items) e
      group by 1
    )
    select r.dish_id,
           r.quantity,
           d.id is not null                           as known,
           coalesce(mi.price_agorot, d.price_agorot)  as unit_price_agorot,
           mi.portion_limit,
           d.name_he,
           d.name_en,
           coalesce((
             select sum(oi.quantity)
             from order_items oi
             join orders o on o.id = oi.order_id
             where o.menu_id = p_menu_id
               and oi.dish_id = r.dish_id
               and o.status <> 'cancelled'
           ), 0)::integer                             as already_ordered
    from req r
    left join menu_items mi on mi.menu_id = p_menu_id and mi.dish_id = r.dish_id
    left join dishes d      on d.id = mi.dish_id and d.active;

    if exists (select 1 from requested where quantity is null or quantity < 1 or quantity > 20) then
      raise exception 'bad_quantity';
    end if;
    if exists (select 1 from requested where not known) then
      raise exception 'unknown_dish';
    end if;
    if exists (select 1 from requested
               where portion_limit is not null
                 and already_ordered + quantity > portion_limit) then
      raise exception 'sold_out';
    end if;

    select sum(quantity * unit_price_agorot)::integer into v_total from requested;

    if p_visitor is not null then
      select sum(quantity) into v_portions from requested;
      select count(*), coalesce(sum(portions), 0) into v_visits, v_visited
      from order_visitors
      where visitor = p_visitor and created_at > now() - interval '1 hour';
      if v_visits >= 8 or v_visited + v_portions > 80 then
        raise exception 'too_many_orders';
      end if;
      insert into order_visitors (visitor, portions) values (p_visitor, v_portions);
    end if;
    delete from order_visitors where id in (
      select id from order_visitors
      where created_at < now() - interval '1 day'
      for update skip locked
    );

    -- One client per phone. An order never changes a client that exists.
    insert into clients (phone, name) values (p_phone, p_name)
    on conflict (phone) do nothing;
    select id into v_client_id from clients where phone = p_phone;

    insert into orders (menu_id, client_id, client_name, pickup_slot, client_notes,
                        total_agorot, request_id)
    values (p_menu_id, v_client_id, p_name, p_pickup_slot, coalesce(p_notes, ''),
            v_total, p_request_id)
    returning id into v_order_id;

    insert into order_items (order_id, dish_id, dish_name_he, dish_name_en, quantity, unit_price_agorot)
    select v_order_id, dish_id, name_he, name_en, quantity, unit_price_agorot
    from requested;
  end if;

  -- The order as it is saved, new or found.
  return (
    select jsonb_build_object(
      'number', o.number,
      'total_agorot', o.total_agorot,
      'changed', v_changed,
      'items', (select jsonb_agg(jsonb_build_object(
                         'name_he', oi.dish_name_he, 'name_en', oi.dish_name_en,
                         'quantity', oi.quantity, 'unit_price_agorot', oi.unit_price_agorot)
                       order by oi.dish_name_he)
                from order_items oi where oi.order_id = o.id))
    from orders o where o.id = v_order_id
  );
end;
$$;

revoke execute on function place_order(uuid, text, text, text, text, jsonb, uuid, text)
  from public, anon, authenticated;
grant execute on function place_order(uuid, text, text, text, text, jsonb, uuid, text)
  to service_role;
