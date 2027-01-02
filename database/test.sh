#!/bin/bash
# Tests the database rules on a throwaway PostgreSQL. Needs PostgreSQL installed; touches nothing else.
set -e; D=$(mktemp -d); H=$(cd "$(dirname "$0")" && pwd); B=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
cp "$H"/0*.sql "$D"; chown -R postgres "$D"; R="runuser -u postgres --"
$R "$B/initdb" -D "$D/data" -A trust >/dev/null; $R "$B/pg_ctl" -D "$D/data" -o "-p 55439 -k $D -c listen_addresses=''" -w start >/dev/null
trap '$R "$B/pg_ctl" -D "$D/data" -m immediate stop >/dev/null; rm -rf "$D"' EXIT
Q="$R psql -h $D -p 55439 -U postgres -v ON_ERROR_STOP=1 -qAt"
$Q <<'S'
create role anon; create role authenticated; create schema extensions; create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true),'')::uuid $$;
grant usage on schema public, auth, extensions to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;
S
for f in 01_schema 02_logic 03_security 04_time 05_photos 06_links; do $Q -1 -f "$D/$f.sql"; done
$Q <<'S'
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||i)::uuid, 'user'||i||'@team-board.local' from generate_series(1,5) i;
insert into members (auth_id,user_id,full_name,is_lead,is_active) values ('00000000-0000-0000-0000-000000000001','lead','Lead One',true,true),('00000000-0000-0000-0000-000000000002','ana','Ana Two',false,true),('00000000-0000-0000-0000-000000000003','left','Left Three',false,false);
insert into brands (brand_name) values ('Brand A'); insert into request_links (department,token) values ('Sales','tok'),('Closed','off'); update request_links set is_active=false where token='off';
S
F=0
as(){ case $1 in anon) echo "set role anon;";; lead) echo "set role authenticated; set app.uid='00000000-0000-0000-0000-000000000001';";; ana) echo "set role authenticated; set app.uid='00000000-0000-0000-0000-000000000002';";; left) echo "set role authenticated; set app.uid='00000000-0000-0000-0000-000000000003';";; stranger) echo "set role authenticated; set app.uid='00000000-0000-0000-0000-000000000004';";; owner) echo "";; esac; }
is(){ G=$($Q -c "$(as $2) $3" 2>&1 | tail -1) || true; if [ "$G" = "$4" ]; then echo "PASS $1"; else echo "FAIL $1: got '$G', wanted '$4'"; F=1; fi; }
no(){ if G=$($Q -c "$(as $2) $3" 2>&1); then echo "FAIL $1: was allowed"; F=1; elif echo "$G" | grep -qi "$4"; then echo "PASS $1"; else echo "FAIL $1: $G"; F=1; fi; }
S="send_request('tok','Karim','Eid reel','Full details',1,1,'2027-01-05','2027-01-09')"
no "no login: cannot read projects" anon "select * from projects" "permission denied"
no "no login: cannot read requests" anon "select * from project_requests" "permission denied"
no "no login: cannot read links" anon "select * from request_links" "permission denied"
no "no login: cannot approve" anon "select approve_request(1,1)" "permission denied"
is "form shows for a live link" anon "select request_form('tok')->>'department'" Sales
is "form is empty for a closed link" anon "select request_form('off') is null" t
is "request is sent" anon "select $S" 1
no "closed link refuses requests" anon "select send_request('off','K','T','D',1,1,'2027-01-05','2027-01-09')" "not active"
no "end before start refused" anon "select send_request('tok','K','T','D',1,1,'2027-01-09','2027-01-05')" "check constraint"
no "unsafe link refused" anon "select send_request('tok','K','T','D',1,1,'2027-01-05','2027-01-09','mid','javascript:x')" "check constraint"
no "empty details refused" anon "select send_request('tok','K','T',' ',1,1,'2027-01-05','2027-01-09')" "check constraint"
is "stranger with a login sees nothing" stranger "select count(*) from projects" 0
is "stranger sees no members" stranger "select count(*) from members" 0
is "removed member sees no members" left "select count(*) from members" 0
is "member does not see requests" ana "select count(*) from project_requests" 0
no "member cannot approve" ana "select approve_request(1,2)" "Only the lead"
no "approve needs a person" lead "select approve_request(1,null)" "Choose who"
is "failed approval leaves it pending" owner "select status||(select count(*) from projects) from project_requests where request_id=1" pending0
is "lead approves" lead "select approve_request(1,2)" 1
is "project has all details" lead "select title||'|'||brand_name||'|'||type_name||'|'||assigned_name||'|'||assigned_by||'|'||start_date||'|'||due_date from project_overview" "Eid reel|Brand A|Reel edit|Ana Two|Karim|2027-01-05|2027-01-09"
no "cannot approve twice" lead "select approve_request(1,2)" "already answered"
is "member moves own project" ana "select set_status(1,'review'); select status from projects" review
no "member cannot edit projects directly" ana "with x as (update projects set title='x' returning 1) select 1/count(*) from x" "division by zero"
no "member cannot make themselves lead" ana "update members set is_lead=true" "permission denied"
no "lead cannot delete a project" lead "delete from projects" "permission denied"
no "even the owner cannot delete" owner "delete from projects" "never deleted"
no "even the owner cannot empty a table" owner "truncate projects cascade" "never deleted"
$Q -c "$(as lead) insert into projects (title,brand_id,type_id,assigned_to,assigned_by,start_date) values ('Not hers',1,1,1,'Lead','2027-01-02')"
no "member cannot move others' work" ana "select set_status(2,'completed')" "only change your own"
is "member adds the link of own work" ana "select set_link(1,' https://drive.google.com/x '); select work_link from projects where project_id=1" https://drive.google.com/x
no "member cannot add a link to others' work" ana "select set_link(2,'https://drive.google.com/x')" "only change your own"
no "stranger cannot add a link" stranger "select set_link(1,'https://drive.google.com/x')" "only change your own"
no "no login: cannot add a link" anon "select set_link(1,'https://drive.google.com/x')" "permission denied"
no "unsafe work link refused" ana "select set_link(1,'javascript:x')" "starts with https"
is "lead can clear a link" lead "select set_link(1,''); select work_link is null from projects where project_id=1" t
is "completed date is filled in" ana "select set_status(1,'completed'); select completed_on is not null from projects where project_id=1" t
is "report counts review and completion" lead "select sent_for_review||'|'||completed from team_report(current_date-1,current_date+1) where full_name='Ana Two'" "1|1"
is "removed projects leave the report" lead "update projects set is_archived=true where project_id=1; select sent_for_review||'|'||completed from team_report(current_date-1,current_date+1) where full_name='Ana Two'" "0|0"
$Q -c "$(as lead) update projects set is_archived=false where project_id=1"
is "old versions are kept" lead "select old_row->>'status' from change_history where table_name='projects' and action='UPDATE' order by change_id limit 1" planned
is "lead makes a link with a long token" lead "insert into request_links (department) values ('HR'); select length(token) from request_links where department='HR'" 36
$Q -c "insert into project_requests (link_id,requested_by,title,details,brand_id,type_id,start_date,due_date) select 1,'K','T','D',1,1,'2027-01-05','2027-01-09' from generate_series(1,39)"
is "lead adds a person with a login" lead "select add_member('user5','Five','Editor') is not null" t
no "adding needs a login first" lead "select add_member('nobody','X')" "First create the login"
no "same user ID refused" lead "select add_member('user5','X')" "already on the team"
no "member cannot add people" ana "select add_member('user4','X')" "Only the lead"
no "app cannot call first_lead" lead "select first_lead('user4','X')" "permission denied"
no "second first lead refused" owner "select first_lead('user4','X')" "already a lead"
is "member sets own project picture" ana "insert into project_covers values (1,'data:image/jpeg;base64,AAAA') returning project_id" 1
no "member cannot set others' picture" ana "insert into project_covers values (2,'data:image/jpeg;base64,AAAA')" "row-level security"
no "only pictures accepted" lead "insert into project_covers values (2,'javascript:x')" "check constraint"
is "stranger sees no pictures" stranger "select count(*) from project_covers" 0
no "daily limit stops spam" anon "select $S" "limit for today"
# Work time and time off
no "no login: cannot start a timer" anon "select start_work()" "permission denied"
no "no login: cannot read times" anon "select * from work_sessions" "permission denied"
no "stranger cannot start a timer" stranger "select start_work()" "not allowed"
is "member starts work" ana "select start_work()" 1
no "only one timer at a time" ana "select start_work()" "already running"
is "lead sees who is working" lead "select count(*) from work_sessions where ended_at is null" 1
no "member cannot write times directly" ana "update work_sessions set started_at=now()-interval '5 hours'" "permission denied"
no "finish time in the future refused" ana "select stop_work('x', now()+interval '1 hour')" "finish time must be"
is "member stops work" ana "select stop_work('Eid reel'); select done||by_hand from work_sessions" "Eid reelfalse"
no "cannot stop twice" ana "select stop_work()" "not running"
$Q -c "insert into work_sessions (member_id,started_at) values (2, now()-interval '20 hours')"
no "forgotten timer needs a finish time" ana "select stop_work()" "left running"
no "finish time over 16 hours refused" ana "select stop_work(null, now()-interval '1 hour')" "within 16 hours"
is "forgotten timer closed by hand" ana "select stop_work(null, now()-interval '12 hours'); select by_hand from work_sessions where session_id=2" t
is "report counts 8 hours" lead "select minutes from time_report(current_date-3,current_date+1) where member_id=2" 480
no "member cannot correct times" ana "select fix_work(2,now()-interval '9 hours',now())" "Only the lead"
is "lead corrects a time" lead "select fix_work(2,now()-interval '20 hours',now()-interval '10 hours'); select minutes from time_report(current_date-3,current_date+1) where member_id=2" 600
is "member asks for leave" ana "select ask_time_off('leave','2027-02-01','2027-02-03',null,null,'Family'); select status from time_off" pending
no "same days twice refused" ana "select ask_time_off('sick','2027-02-03','2027-02-04',null,null,'Fever')" "already have a ticket"
no "a reason is needed" ana "select ask_time_off('sick','2027-02-10','2027-02-10',null,null,'  ')" "check constraint"
no "hours need a time block" ana "select ask_time_off('hours','2027-02-10','2027-02-10',null,null,'Bank')" "check constraint"
no "time block must end later" ana "select ask_time_off('hours','2027-02-10','2027-02-10','15:00','14:00','Bank')" "check constraint"
is "member out for some hours" ana "select ask_time_off('hours','2027-02-10','2027-02-10','14:00','16:30','Bank'); select count(*) from time_off" 2
is "two blocks on one day are fine" ana "select ask_time_off('hours','2027-02-10','2027-02-10','16:30','17:00','Call'); select count(*) from time_off" 3
no "member cannot approve time off" ana "select answer_time_off(1,true)" "Only the lead"
is "lead approves time off" lead "select answer_time_off(1,true,'Enjoy'); select status||reply from time_off where off_id=1" approvedEnjoy
no "cannot answer twice" lead "select answer_time_off(1,false)" "already answered"
is "leave days are counted" lead "select leave_days from time_report('2027-02-02','2027-02-28') where member_id=2" 2
is "member cancels a ticket" ana "select cancel_time_off((select max(off_id) from time_off)); select status from time_off order by off_id desc limit 1" cancelled
is "lead's own ticket is approved at once" lead "select ask_time_off('leave','2027-02-01','2027-02-01',null,null,'Trip'); select status from time_off where member_id=1" approved
is "member does not see others' tickets" ana "select count(*) from time_off where member_id<>2" 0
is "member's report has only them" ana "select count(*) from time_report('2027-02-01','2027-02-28')" 1
no "member cannot cancel others' tickets" ana "select cancel_time_off((select max(off_id)+1 from time_off))" "cannot be cancelled"
no "member cannot change hours" ana "select set_hours(2,5,true,'09:00','18:00')" "Only the lead"
is "lead sets a day off" lead "select set_hours(2,5,true,'09:00','18:00'); select set_hours(2,5,true,'10:00','18:00'); select is_off||start_time::text from work_hours" "true10:00:00"
is "stranger sees no hours" stranger "select count(*) from work_hours" 0
is "member sets own photo" ana "insert into member_photos values (2,'data:image/jpeg;base64,AAAA') returning member_id" 2
no "member cannot set others' photo" ana "insert into member_photos values (1,'data:image/jpeg;base64,AAAA')" "row-level security"
is "stranger sees no photos" stranger "select count(*) from member_photos" 0
no "no login: cannot see photos" anon "select * from member_photos" "permission denied"
no "times are never deleted" owner "delete from work_sessions" "never deleted"
exit $F
