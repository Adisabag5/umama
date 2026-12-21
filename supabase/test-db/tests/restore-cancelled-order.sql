-- U-01: restoring a cancelled order must not sell more than the limit.
-- Chicken is limited to 10.

select test_order('a', '+972500000001', 6);
select test_order('c', '+972500000002', 4);   -- 10 of 10 taken
update orders set status = 'cancelled' where id = test_id('c');
select test_order('d', '+972500000003', 4);   -- c's 4 went to d: 10 of 10 again

-- As the admin, through the same access rules the admin page uses.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a"}', false);

-- Restoring c would make 14 of 10: refused with sold_out, and c stays cancelled.
select check_that(
  error_of($$update orders set status = 'new' where id = test_id('c')$$) = 'sold_out',
  'restoring c is refused with sold_out');
select check_that((select status from orders where id = test_id('c')) = 'cancelled', 'c stays cancelled');
reset role;
select check_that(chickens_taken() = 10, '10 of 10 taken');

-- Cancel d: now c fits again, and restoring it works (to any active status).
update orders set status = 'cancelled' where id = test_id('d');
set role authenticated;
select check_that(
  error_of($$update orders set status = 'paid' where id = test_id('c')$$) = '',
  'restoring c works when it fits');
reset role;
select check_that(chickens_taken() = 10, 'still 10 of 10');

-- Changes between active statuses never check the limit (nothing is added).
select check_that(
  error_of($$update orders set status = 'picked_up' where id = test_id('a')$$) = '',
  'active to active is not checked');

-- A dish with no limit never blocks a restore.
update orders set status = 'cancelled' where id = test_id('a');
select test_order('e', '+972500000004', 6);
select check_that(
  error_of($$update orders set status = 'new' where id = test_id('a')$$) = 'sold_out',
  'a is still refused: chicken is full (rice has no limit and is not the reason)');
