-- Anyone can type any phone number, so an order never renames a client. Each
-- order keeps the name that was typed on it.

create function send(p_name text) returns jsonb language plpgsql as $$
begin
  return place_order('a0000000-0000-4000-8000-000000000001', '+972500000001', p_name,
    '12:00–13:00', '',
    '[{"dish_id": "d0000000-0000-4000-8000-000000000002", "quantity": 1}]');
end $$;
select send('Dana');
select send('Someone else');
select check_that((select count(*) from clients) = 1, 'one client per phone');
select check_that((select name from clients) = 'Dana', 'the client keeps the first name');
select check_that(
  (select array_agg(client_name order by number) from orders) = array['Dana', 'Someone else'],
  'each order keeps its own name');
