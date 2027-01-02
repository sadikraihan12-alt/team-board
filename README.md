# FoxMerit Creatives Cohort-space
A project management system for a creative department: monthly projects by brand, a status board, a calendar, requests from other departments, and weekly and monthly reports.

## How it works
| Part | What it is | Files |
|---|---|---|
| Page | Plain HTML, CSS and JavaScript. No build step. Hosted free on GitHub Pages | `index.html`, `style.css`, `js/` |
| Database | PostgreSQL on Supabase. It holds the data, the rules and the logins | `database/` |

- `js/app.js`: what every button and form does
- `js/pages.js`: what every page looks like
- `js/today.js`: the Today page: work timer, the week and time off
- `js/api.js`: the only file that talks to the database
- `js/util.js`: dates, safe text and small pictures
- `js/demo.js`: sample data, used only while `js/config.js` is empty
- `lib/`: the Supabase library, version 2.110.0 (MIT licence)

## Set it up
1. **Database:** make a project on supabase.com. In the SQL Editor, run `database/01_schema.sql`, `02_logic.sql`, `03_security.sql`, `04_time.sql`, `05_photos.sql` and `06_links.sql`, in this order.
2. **Close sign-up:** in Authentication, turn off "Allow new users to sign up". Only the lead makes logins.
3. **First login:** in Authentication, Users, add a user with the email `yourid@team-board.local` and a password, and mark it as confirmed. Then run this in the SQL Editor:
   ```sql
   select first_lead('yourid', 'Your Name');
   ```
4. **Connect the page:** put the project address and the public ("publishable" or "anon") key in `js/config.js`.
5. **Put it online:** in the GitHub repository, open Settings, Pages, and choose the `main` branch.
6. **Team:** make a login for each person the same way, then add them on the Team page of the board.

## Run it on a computer
In this folder run `python3 -m http.server 8000`, then open `http://localhost:8000`. With an empty `js/config.js` it shows the demo.

## Tests
- `database/test.sh` checks the database rules (84 checks).
- `tests/live.sh` runs the whole app in a browser on a temporary database (65 checks).

## Work time
- Start and Stop use the server's clock. A timer can be forgotten: after 16 hours it asks for the real finish time, and the record is marked as typed in.
- The timer shows when someone pressed Start. It does not check where they are.
- Each person sees only their own times and tickets. The lead sees everyone's, answers tickets, corrects times and sets weekly hours.

## Rules
- No passwords or secret keys in this repository. It is public. The key in `js/config.js` is the public one; the database rules decide what each login can see.
- No real project data in this repository.
- Nothing is deleted from the database. Projects are archived, and every change is kept in `change_history`.
- Supabase's free plan has no automatic backups. Use "Download backup" on the Team page every week.
