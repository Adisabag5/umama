#!/usr/bin/env bash
# The same order sent twice at the same moment is saved once: the second
# waits for the first and gets its order.
set -euo pipefail
sql() { psql_on "$DB" -tA "$@"; }

SEND="select place_order('a0000000-0000-4000-8000-000000000001', '+972500000001', 'Dana', '12:00–13:00', '',
  '[{\"dish_id\": \"d0000000-0000-4000-8000-000000000001\", \"quantity\": 6}]',
  'b0000000-0000-4000-8000-000000000001') ->> 'number'"

sql -c "begin; $SEND; select pg_sleep(2); commit;" >/dev/null &
first=$!
sleep 0.7
second=$(sql -c "$SEND")
wait $first
saved=$(sql -c "select string_agg(number::text, ',') from orders")
[[ "$second" == "$saved" ]] || { echo "  expected one order, the same for both: saved '$saved', second got '$second'"; exit 1; }
