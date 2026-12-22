-- Sending the same order again (the connection dropped after it was saved)
-- answers with the saved order and never saves a second one.

create function send(p_request uuid, p_qty integer, p_notes text default '') returns jsonb
language plpgsql as $$
begin
  return place_order(
    p_menu_id => 'a0000000-0000-4000-8000-000000000001', p_phone => '+972500000001',
    p_name => 'Dana', p_pickup_slot => '12:00–13:00', p_notes => p_notes,
    p_items => jsonb_build_array(jsonb_build_object(
      'dish_id', 'd0000000-0000-4000-8000-000000000001', 'quantity', p_qty)),
    p_request_id => p_request);
end $$;

create temp table answers (n integer, r jsonb);
insert into answers values (1, send('b0000000-0000-4000-8000-000000000001', 6));
insert into answers values (2, send('b0000000-0000-4000-8000-000000000001', 6));
select check_that((select count(*) from orders) = 1, 'one order saved');
select check_that(chickens_taken() = 6, 'portions are taken once');
select check_that(
  (select r from answers where n = 1) = (select r from answers where n = 2),
  'the retry gets the same answer');
select check_that((select r ->> 'changed' from answers where n = 2) = 'false', 'not marked as changed');

-- The cart was edited before the retry: still one order, the answer is the
-- order that was saved, and it says the changes aren't in it.
insert into answers values (3, send('b0000000-0000-4000-8000-000000000001', 7));
select check_that((select count(*) from orders) = 1, 'an edited retry saves no second order');
select check_that((select r ->> 'changed' from answers where n = 3) = 'true', 'edited cart is marked');
select check_that((select r -> 'items' -> 0 ->> 'quantity' from answers where n = 3) = '6', 'the saved order is returned');
select check_that(send('b0000000-0000-4000-8000-000000000001', 6, 'no nuts') ->> 'changed' = 'true', 'edited notes are marked');

-- A retry works even after the deadline: the order is already in.
update menus set order_deadline = now() - interval '1 minute';
select check_that(
  send('b0000000-0000-4000-8000-000000000001', 6) ->> 'number' = (select number::text from orders),
  'a retry after the deadline finds the order');
update menus set order_deadline = '2099-01-01 20:00+00';

-- Another request is another order, and so is one without an id (the
-- website's previous version doesn't send one).
select send('b0000000-0000-4000-8000-000000000002', 1);
select send(null, 1);
select check_that((select count(*) from orders) = 3, 'new requests are new orders');
