-- Loaded into every test database before the test (supabase/test-db).
-- One admin, one dish, and an open menu where the dish is limited to 10.

insert into auth.users (id) values ('00000000-0000-4000-8000-00000000000a');
insert into admins (user_id) values ('00000000-0000-4000-8000-00000000000a');
insert into dishes (id, category, name_he, name_en, price_agorot)
values ('d0000000-0000-4000-8000-000000000001', 'mains', 'עוף', 'Chicken', 4500),
       ('d0000000-0000-4000-8000-000000000002', 'sides', 'אורז', 'Rice', 1500);
insert into menus (id, friday_date, order_deadline, pickup_slots, status)
values ('a0000000-0000-4000-8000-000000000001', '2099-01-02', '2099-01-01 20:00+00',
        '{12:00–13:00}', 'open');
insert into menu_items (menu_id, dish_id, portion_limit)
values ('a0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 10),
       ('a0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', null);

-- Named ids a test saves and reads back (readable by the admin role too).
create table test_ids (name text primary key, id uuid not null);
grant select on test_ids to authenticated;

-- Places an order of `qty` chickens (and one rice) for `phone` through
-- place_order(), and saves its id as `name`.
create function test_order(name text, phone text, qty integer) returns uuid
language plpgsql as $$
declare r jsonb; v_id uuid;
begin
  r := place_order('a0000000-0000-4000-8000-000000000001', phone, 'Test', '12:00–13:00', '',
    jsonb_build_array(
      jsonb_build_object('dish_id', 'd0000000-0000-4000-8000-000000000001', 'quantity', qty),
      jsonb_build_object('dish_id', 'd0000000-0000-4000-8000-000000000002', 'quantity', 1)));
  select id into v_id from orders where number = (r ->> 'number')::bigint;
  insert into test_ids values (name, v_id);
  return v_id;
end $$;

create function test_id(p_name text) returns uuid language sql stable as $$
  select id from test_ids where name = p_name
$$;
grant execute on function test_id(text) to authenticated;

-- Chickens taken by orders that aren't cancelled.
create function chickens_taken() returns integer language sql stable as $$
  select coalesce(sum(oi.quantity), 0)::integer
  from order_items oi join orders o on o.id = oi.order_id
  where oi.dish_id = 'd0000000-0000-4000-8000-000000000001' and o.status <> 'cancelled'
$$;

create function check_that(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'check failed: %', what; end if;
end $$;
grant execute on function check_that(boolean, text) to authenticated;

-- Runs `stmt` and returns the error message it raised ('' if none).
create function error_of(stmt text) returns text language plpgsql as $$
begin
  execute stmt;
  return '';
exception when others then
  return sqlerrm;
end $$;
grant execute on function error_of(text) to authenticated;
