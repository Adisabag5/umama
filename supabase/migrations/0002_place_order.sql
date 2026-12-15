-- Umama · Milestone 5 · placing orders.
-- Run once in Supabase → SQL Editor, after 0001_init.sql.
--
-- place_order(): saves a whole order in one transaction, or nothing at all.
--   The website's server calls it with the secret key; the public cannot.
--   It trusts nothing from the browser except which dishes and how many:
--   it checks the menu is open and before its deadline, the pickup time is
--   one of the menu's, every dish is on the menu, quantities are 1–20,
--   portion limits, and at most 3 orders per phone per hour. Prices come
--   from the database. It locks the menu row while it works, so two clients
--   can never both take the last portion.
--
-- menu_portions_left(): how many portions are left of each limited dish on
--   a published menu, so the page can show "sold out". Public.
--
-- Errors are raised with a short code as the message (menu_closed,
-- bad_pickup_slot, empty_order, bad_quantity, unknown_dish, sold_out,
-- too_many_orders); the website turns each into a sentence for the client.

create function menu_portions_left(p_menu_id uuid)
returns table (dish_id uuid, portions_left integer)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select mi.dish_id,
         greatest(
           mi.portion_limit - coalesce((
             select sum(oi.quantity)
             from order_items oi
             join orders o on o.id = oi.order_id
             where o.menu_id = mi.menu_id
               and oi.dish_id = mi.dish_id
               and o.status <> 'cancelled'
           ), 0),
           0
         )::integer
  from menu_items mi
  join menus m on m.id = mi.menu_id
  where mi.menu_id = p_menu_id
    and mi.portion_limit is not null
    and m.status in ('open', 'closed');
$$;

create function place_order(
  p_menu_id     uuid,
  p_phone       text,
  p_name        text,
  p_pickup_slot text,
  p_notes       text,
  p_items       jsonb   -- [{"dish_id": "…", "quantity": 2}, …]
)
returns jsonb           -- {"number": 12, "total_agorot": 16500, "items": […]}
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_menu      menus%rowtype;
  v_client_id uuid;
  v_order_id  uuid;
  v_number    bigint;
  v_total     integer;
  v_items     jsonb;
begin
  -- Lock this menu: orders for it are placed one at a time.
  select * into v_menu from menus where id = p_menu_id for update;
  if not found or v_menu.status <> 'open' or now() >= v_menu.order_deadline then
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

  -- One client per phone; the latest name wins.
  insert into clients (phone, name) values (p_phone, p_name)
  on conflict (phone) do update set name = excluded.name
  returning id into v_client_id;

  insert into orders (menu_id, client_id, pickup_slot, client_notes, total_agorot)
  values (p_menu_id, v_client_id, p_pickup_slot, coalesce(p_notes, ''), v_total)
  returning id, number into v_order_id, v_number;

  insert into order_items (order_id, dish_id, dish_name_he, dish_name_en, quantity, unit_price_agorot)
  select v_order_id, dish_id, name_he, name_en, quantity, unit_price_agorot
  from requested;

  select jsonb_agg(jsonb_build_object(
           'name_he', name_he, 'name_en', name_en,
           'quantity', quantity, 'unit_price_agorot', unit_price_agorot)
         order by name_he)
  into v_items from requested;

  return jsonb_build_object('number', v_number, 'total_agorot', v_total, 'items', v_items);
end;
$$;

-- Who may call what. Postgres lets everyone run new functions by default.
revoke execute on function menu_portions_left(uuid) from public;
revoke execute on function place_order(uuid, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function menu_portions_left(uuid) to anon, authenticated, service_role;
grant execute on function place_order(uuid, text, text, text, text, jsonb) to service_role;
