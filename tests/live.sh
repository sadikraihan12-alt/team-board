#!/bin/bash
# Runs the whole app on a throwaway database: PostgreSQL + PostgREST (the data server Supabase uses) + a browser.
# Needs: PostgreSQL 15+, Node with Playwright, and POSTGREST=/path/to/postgrest
H=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); R="runuser -u postgres --"; SECRET=$(head -c 32 /dev/urandom | base64 | tr -d '/+=')
cp "$H"/../database/0*.sql "$D"; chown -R postgres "$D"
$R "$B/initdb" -D "$D/data" -A trust >/dev/null; $R "$B/pg_ctl" -D "$D/data" -o "-p 55440 -k $D -c listen_addresses=localhost" -w start >/dev/null
trap 'kill $P1 $P2 2>/dev/null; $R "$B/pg_ctl" -D "$D/data" -m immediate stop >/dev/null; rm -rf "$D"' EXIT
Q="$R psql -h $D -p 55440 -U postgres -v ON_ERROR_STOP=1 -qAt"
$Q <<'S'
create role anon; create role authenticated; create role web login noinherit; grant anon, authenticated to web; create schema extensions; create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true),'')::json->>'sub')::uuid $$;
grant usage on schema public, auth, extensions to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;
S
for f in 01_schema 02_logic 03_security 04_time 05_photos 06_links; do $Q -1 -f "$D/$f.sql" || exit 1; done
$Q -c "insert into auth.users values ('00000000-0000-0000-0000-000000000001','lead@team-board.local'),('00000000-0000-0000-0000-000000000002','ana@team-board.local'),('00000000-0000-0000-0000-000000000003','ben@team-board.local'),('00000000-0000-0000-0000-000000000004','stranger@team-board.local')" -c "select first_lead('lead','Lead One')"
PGRST_DB_URI="postgres://web@localhost:55440/postgres" PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon PGRST_JWT_SECRET=$SECRET PGRST_SERVER_PORT=3999 PGRST_DB_MAX_ROWS=1000 "$POSTGREST" >"$D/rest.log" 2>&1 & P1=$!
node "$H/server.js" 8099 3999 "$SECRET" & P2=$!
for i in $(seq 50); do curl -s localhost:3999/ >/dev/null && break; sleep .1; done
timeout 80 node "$H/live.test.js" http://localhost:8099; exit $?
