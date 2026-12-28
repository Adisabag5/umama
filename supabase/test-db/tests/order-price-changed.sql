-- The client saw one total and the prices changed before the order arrived:
-- nothing is saved until they send the new total.

create function send(p_request uuid, p_total integer) returns jsonb
language plpgsql as $$
begin
  return place_order(
    p_menu_id => 'a0000000-0000-4000-8000-000000000001', p_phone => '+972500000001',
    p_name => 'Dana', p_pickup_slot => '12:00–13:00', p_notes => '',
    p_items => '[{"dish_id": "d0000000-0000-4000-8000-000000000001", "quantity": 2}]',
    p_request_id => p_request, p_visitor => 'v', p_expected_total => p_total);
end $$;

update dishes set price_agorot = 5000 where id = 'd0000000-0000-4000-8000-000000000001';
select check_that(
  error_of($$select send('b0000000-0000-4000-8000-000000000001', 9000)$$) = 'price_changed',
  'the old total is refused');
select check_that((select count(*) from orders) = 0, 'nothing is saved');
select check_that((select count(*) from order_visitors) = 0, 'it does not count against the connection');

select check_that(
  send('b0000000-0000-4000-8000-000000000001', 10000) ->> 'total_agorot' = '10000',
  'the new total is accepted, with the same request id');

-- Saved, but the answer was lost, and the price changed again: the retry still
-- finds its order, at the price the client agreed to.
update dishes set price_agorot = 6000 where id = 'd0000000-0000-4000-8000-000000000001';
select check_that(
  send('b0000000-0000-4000-8000-000000000001', 10000) ->> 'total_agorot' = '10000',
  'a retry gets the saved order');

-- The website's previous version doesn't send a total.
select check_that(
  send('b0000000-0000-4000-8000-000000000002', null) ->> 'total_agorot' = '12000',
  'without a total nothing is compared');
