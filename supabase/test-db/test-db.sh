#!/usr/bin/env bash
# Database tests on a throwaway local Postgres in Docker (the standard, §7:
# persistence invariants against a real disposable database). Never touches
# Supabase: the database lives in a container that is removed afterwards.
#
#   supabase/test-db/test-db.sh        run every test in supabase/test-db/tests
#
# Each test gets a fresh copy of the schema (supabase-stubs.sql, then every
# migration in number order), then fixture.sql. A .sql test fails by raising
# an exception; a .sh test gets `psql_on` and its database name in $DB (for
# races between two sessions) and fails by exiting non-zero.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
IMAGE="postgres:17-alpine"
NAME="umama-test-db-$$"

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$NAME" -e POSTGRES_PASSWORD=test "$IMAGE" >/dev/null
# Over TCP: during first-time setup the image runs a temporary server on a
# local socket only, then restarts; only the final server answers on TCP.
for _ in $(seq 1 120); do
  docker exec "$NAME" psql -h 127.0.0.1 -U postgres -tAc "select 1" >/dev/null 2>&1 && break
  sleep 0.5
done

psql_on() { docker exec -i -e PGOPTIONS=--client-min-messages=warning "$NAME" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q -X -d "$1" "${@:2}"; }
export -f psql_on
export NAME

psql_on postgres -c "create database umama_template"
{
  cat "$HERE/supabase-stubs.sql"
  for m in "$ROOT"/supabase/migrations/*.sql; do cat "$m"; done
} | psql_on umama_template >/dev/null

failed=0
for t in "$HERE"/tests/*; do
  db="t_$(basename "$t" | tr -c 'a-z0-9\n' '_')"
  psql_on postgres -c "create database $db template umama_template" >/dev/null
  psql_on "$db" < "$HERE/fixture.sql" >/dev/null
  if [[ "$t" == *.sql ]]; then
    if psql_on "$db" < "$t" >/dev/null; then echo "ok    $(basename "$t")"; else echo "FAIL  $(basename "$t")"; failed=1; fi
  else
    if DB="$db" bash "$t"; then echo "ok    $(basename "$t")"; else echo "FAIL  $(basename "$t")"; failed=1; fi
  fi
done
exit $failed
