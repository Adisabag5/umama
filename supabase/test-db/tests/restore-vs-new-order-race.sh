#!/usr/bin/env bash
# U-01: a restore and a new order at the same moment can't both take the
# last portions. Each scenario holds one side's transaction open for 2 s
# while the other side runs; whichever commits first wins.
set -euo pipefail
sql() { psql_on "$DB" -tA "$@"; }

ADMIN="set role authenticated; select set_config('request.jwt.claims', '{\"sub\":\"00000000-0000-4000-8000-00000000000a\"}', true);"

sql -c "select test_order('a', '+972500000001', 6); select test_order('c', '+972500000002', 4);
        update orders set status = 'cancelled' where id = test_id('c');" >/dev/null

# 1. A new order of 4 holds its transaction; the restore of c runs meanwhile.
sql -c "begin; select test_order('d', '+972500000003', 4); select pg_sleep(2); commit;" >/dev/null &
first=$!
sleep 0.7
restore=$(sql -c "begin; $ADMIN select error_of(\$\$update orders set status = 'new' where id = test_id('c')\$\$); commit;" | tail -1)
wait $first
taken=$(sql -c "select chickens_taken()")
[[ "$restore" == "sold_out" ]] || { echo "  restore during a new order: expected sold_out, got '$restore'"; exit 1; }
[[ "$taken" == "10" ]] || { echo "  restore during a new order: $taken of 10 taken"; exit 1; }

# 2. The other way round: cancel d, restore c holding its transaction; a new
#    order of 4 runs meanwhile and must be refused.
sql -c "update orders set status = 'cancelled' where id = test_id('d')" >/dev/null
sql -c "begin; $ADMIN update orders set status = 'new' where id = test_id('c'); select pg_sleep(2); commit;" >/dev/null &
first=$!
sleep 0.7
order=$(sql -c "select error_of(\$\$select test_order('f', '+972500000005', 4)\$\$)" | tail -1)
wait $first
taken=$(sql -c "select chickens_taken()")
[[ "$order" == "sold_out" ]] || { echo "  new order during a restore: expected sold_out, got '$order'"; exit 1; }
[[ "$taken" == "10" ]] || { echo "  new order during a restore: $taken of 10 taken"; exit 1; }
