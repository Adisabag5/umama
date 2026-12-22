#!/usr/bin/env bash
# A throwaway, Supabase-shaped data API for builds and browser tests (U-03,
# CA-13, TE-2): Postgres + PostgREST behind /rest/v1, built from
# supabase-stubs.sql and every migration, with no data. It runs in Docker on
# this machine (or the CI runner) and is removed by `down`. It is never
# Supabase, so a build or a test using it can't read or change real data.
#
#   supabase/test-db/stack.sh up      start it; prints the settings to use
#   supabase/test-db/stack.sh down    remove it
#
# `up` prints three lines for the environment (CI: append to $GITHUB_ENV;
# a shell: `eval "$(supabase/test-db/stack.sh up | sed 's/^/export /')"`):
#   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY
# The keys are signed with a fixed, public local secret: they only open this
# throwaway stack. There is no Supabase Auth or Storage here (signed-out
# pages, the public menu and place_order() work; signing in does not).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
PORT="${UMAMA_STACK_PORT:-54321}"
NET="umama-stack"
JWT_SECRET="umama-throwaway-local-stack-secret-not-a-real-key"

log() { echo "stack: $*" >&2; }

down() {
  docker rm -f umama-stack-gw umama-stack-rest umama-stack-db >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
}

jwt() {
  node -e '
    const c = require("node:crypto");
    const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const head = b({ alg: "HS256", typ: "JWT" });
    const body = b({ role: process.argv[1], iss: "umama-throwaway-stack", iat: 1700000000, exp: 4102444800 });
    const sig = c.createHmac("sha256", process.argv[2]).update(head + "." + body).digest("base64url");
    console.log(head + "." + body + "." + sig);
  ' "$1" "$JWT_SECRET"
}

up() {
  down
  docker network create "$NET" >/dev/null
  log "starting Postgres"
  docker run -d --name umama-stack-db --network "$NET" -e POSTGRES_PASSWORD=stack \
    postgres:17-alpine >/dev/null
  # Over TCP: during first-time setup the image runs a temporary server on a
  # local socket only, then restarts; only the final server answers on TCP.
  for _ in $(seq 1 120); do
    docker exec umama-stack-db psql -h 127.0.0.1 -U postgres -tAc "select 1" >/dev/null 2>&1 && break
    sleep 0.5
  done
  log "loading the schema (stubs + every migration)"
  {
    cat "$HERE/supabase-stubs.sql"
    for m in "$ROOT"/supabase/migrations/*.sql; do cat "$m"; done
    cat "$HERE/test-database-marker.sql"
    # PostgREST logs in as `authenticator` and switches to the key's role.
    echo "create role authenticator login password 'stack' noinherit;"
    echo "grant anon, authenticated, service_role to authenticator;"
  } | docker exec -i -e PGOPTIONS=--client-min-messages=warning umama-stack-db \
      psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q -X >/dev/null

  log "starting PostgREST"
  docker run -d --name umama-stack-rest --network "$NET" \
    -e PGRST_DB_URI="postgres://authenticator:stack@umama-stack-db:5432/postgres" \
    -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anon \
    -e PGRST_JWT_SECRET="$JWT_SECRET" \
    postgrest/postgrest:v12.2.12 >/dev/null

  # Supabase serves PostgREST under /rest/v1; supabase-js expects that path.
  log "starting the gateway on 127.0.0.1:$PORT"
  docker run -d --name umama-stack-gw --network "$NET" -p "127.0.0.1:$PORT:80" \
    nginx:1.27-alpine sh -c 'cat > /etc/nginx/conf.d/default.conf <<CONF
server {
  listen 80;
  location /rest/v1/ { proxy_pass http://umama-stack-rest:3000/; }
}
CONF
exec nginx -g "daemon off;"' >/dev/null

  local anon
  anon="$(jwt anon)"
  for _ in $(seq 1 60); do
    curl -fsS -o /dev/null -H "apikey: $anon" -H "Authorization: Bearer $anon" \
      "http://127.0.0.1:$PORT/rest/v1/umama_test_database?select=marked_at" 2>/dev/null && break
    sleep 0.5
  done
  curl -fsS -o /dev/null -H "apikey: $anon" -H "Authorization: Bearer $anon" \
    "http://127.0.0.1:$PORT/rest/v1/umama_test_database?select=marked_at" \
    || { log "the stack did not come up"; docker logs umama-stack-rest >&2 || true; exit 1; }
  log "ready"

  echo "NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:$PORT"
  echo "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$anon"
  echo "SUPABASE_SECRET_KEY=$(jwt service_role)"
}

case "${1:-}" in
  up) up ;;
  down) down ;;
  *) echo "usage: $0 up|down" >&2; exit 2 ;;
esac
