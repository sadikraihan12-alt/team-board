# Team board
A project management system for a creative department: monthly projects by brand, a status tracker, requests from other departments, and weekly and monthly reports.

**Status:** the database is ready and tested. The web page is being built and does not run yet.

## Database (PostgreSQL)
Run the files in `database/` in this order:
1. `01_schema.sql` creates the tables, keys and constraints.
2. `02_logic.sql` adds functions, triggers and views, such as approving a request and the team report.
3. `03_security.sql` sets who can read and change what.

They expect a new Supabase project, which already has the `auth` schema and the `anon` and `authenticated` roles.

`database/test.sh` checks the rules on a temporary PostgreSQL server (Linux, PostgreSQL 15 or newer).

## Rules
- No passwords or secret keys in this repository. It is public.
- No real project data in this repository.
- Nothing is deleted from the database. Rows are archived, and every change is kept in `change_history`.
