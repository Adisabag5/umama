-- Made-up phone numbers don't get around the limits: one internet connection
-- can send 8 orders and 80 portions an hour, whatever the numbers.

create function send(p_visitor text, p_n integer, p_qty integer) returns jsonb
language plpgsql as $$
begin
  return place_order(
    p_menu_id => 'a0000000-0000-4000-8000-000000000001',
    p_phone => '+97250' || lpad(p_n::text, 7, '0'), p_name => 'Test',
    p_pickup_slot => '12:00–13:00', p_notes => '',
    p_items => jsonb_build_array(jsonb_build_object(
      'dish_id', 'd0000000-0000-4000-8000-000000000002', 'quantity', p_qty)),
    p_request_id => gen_random_uuid(), p_visitor => p_visitor);
end $$;

select send('a', n, 1) from generate_series(1, 8) n;
select check_that(error_of($$select send('a', 9, 1)$$) = 'too_many_orders', 'the 9th order is refused');
select check_that(error_of($$select send('b', 10, 1)$$) = '', 'another connection still orders');

select send('c', n, 20) from generate_series(11, 14) n;
select check_that(error_of($$select send('c', 15, 1)$$) = 'too_many_orders', 'more than 80 portions are refused');

-- An unknown connection is limited by phone number only.
select check_that(error_of($$select send(null, 16, 1)$$) = '', 'no visitor: not refused');

-- After an hour it works again; after a day nothing is kept about the visit.
update order_visitors set created_at = now() - interval '61 minutes';
select check_that(error_of($$select send('a', 17, 1)$$) = '', 'an hour later it works again');
update order_visitors set created_at = now() - interval '25 hours';
select send('b', 18, 1);
select check_that((select count(*) from order_visitors) = 1, 'visits older than a day are deleted');

-- Nobody but the function reads visits.
set role authenticated;
select check_that(error_of('select 1 from order_visitors') like 'permission denied%', 'closed to signed-in users');
reset role;
