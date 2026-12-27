-- Functions, triggers and views.
create function my_member_id() returns int language sql stable security definer set search_path = '' as
$$ select member_id from public.members where auth_id = auth.uid() and is_active $$;
create function am_lead() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.members where auth_id = auth.uid() and is_active and is_lead) $$;

-- Safety copy of every change
create function keep_history() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.change_history (table_name, action, old_row, new_row, changed_by)
  values (tg_table_name, tg_op, case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end, auth.uid());
  return null;
end $$;
create function no_delete() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'Rows in % are never deleted. Archive them instead.', tg_table_name; end $$;
do $$ declare t text; begin
  foreach t in array array['members','brands','project_types','projects','request_links','project_requests'] loop
    execute format('create trigger history after insert or update on %I for each row execute function keep_history()', t);
  end loop;
  foreach t in array array['members','brands','project_types','projects','status_history','request_links','project_requests','change_history','project_covers'] loop
    execute format('create trigger keep_rows before delete on %I for each row execute function no_delete()', t);
    execute format('create trigger keep_table before truncate on %I for each statement execute function no_delete()', t);
  end loop;
end $$;

-- Completed date follows the status, and each status change is logged for the reports
create function status_date() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'completed' then new.completed_on := coalesce(new.completed_on, (now() at time zone 'Asia/Dhaka')::date);
  else new.completed_on := null; end if;
  return new;
end $$;
create trigger status_date before insert or update on projects for each row execute function status_date();
create function log_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.status_history (project_id, member_id, changed_by, new_status) values (new.project_id, new.assigned_to, public.my_member_id(), new.status);
  elsif new.status <> old.status then
    insert into public.status_history (project_id, member_id, changed_by, old_status, new_status) values (new.project_id, new.assigned_to, public.my_member_id(), old.status, new.status);
  end if;
  return null;
end $$;
create trigger log_status after insert or update on projects for each row execute function log_status();

-- Logins live in Supabase Auth as <user id>@team-board.local. These two connect a login to a person.
create function first_lead(p_user_id text, p_name text) returns text language plpgsql security definer set search_path = '' as $$
declare v_auth uuid;
begin
  if exists (select 1 from public.members where is_lead) then raise exception 'There is already a lead.'; end if;
  select id into v_auth from auth.users where lower(email) = p_user_id || '@team-board.local';
  if v_auth is null then raise exception 'First create the login %@team-board.local in Authentication.', p_user_id; end if;
  insert into public.members (auth_id, user_id, full_name, is_lead) values (v_auth, p_user_id, trim(p_name), true);
  return trim(p_name) || ' is now the lead';
end $$;
create function add_member(p_user_id text, p_name text, p_job_title text default null) returns int language plpgsql security definer set search_path = '' as $$
declare v_auth uuid; v_id int;
begin
  if not public.am_lead() then raise exception 'Only the lead can add people.'; end if;
  if exists (select 1 from public.members where user_id = p_user_id) then raise exception 'This user ID is already on the team.'; end if;
  select id into v_auth from auth.users where lower(email) = p_user_id || '@team-board.local';
  if v_auth is null then raise exception 'First create the login %@team-board.local in Supabase, then add the person here.', p_user_id; end if;
  insert into public.members (auth_id, user_id, full_name, job_title) values (v_auth, p_user_id, trim(p_name), nullif(trim(p_job_title), '')) returning member_id into v_id;
  return v_id;
end $$;

-- A member moves their own work; the lead can move any
create function set_status(p_project int, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.projects set status = p_status
   where project_id = p_project and not is_archived and (public.am_lead() or assigned_to = public.my_member_id());
  if not found then raise exception 'You can only change your own projects.'; end if;
end $$;

-- Request link: what the public form needs, and nothing else
create function request_form(p_token text) returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('department', l.department,
    'brands', (select json_agg(json_build_object('id', brand_id, 'name', brand_name) order by brand_name) from public.brands where is_active),
    'types',  (select json_agg(json_build_object('id', type_id, 'name', type_name) order by type_id) from public.project_types where is_active))
  from public.request_links l where l.token = p_token and l.is_active $$;
create function send_request(p_token text, p_requested_by text, p_title text, p_details text, p_brand int, p_type int,
  p_start date, p_due date, p_priority text default 'mid', p_link text default null) returns int
language plpgsql security definer set search_path = '' as $$
declare v_link int; v_id int;
begin
  select link_id into v_link from public.request_links where token = p_token and is_active for update;
  if v_link is null then raise exception 'This request link is not active. Ask the creative team for a new one.'; end if;
  if (select count(*) from public.project_requests where link_id = v_link and sent_at > now() - interval '1 day') >= 40 then
    raise exception 'This link has reached its limit for today. Try again tomorrow.'; end if;
  if not exists (select 1 from public.brands where brand_id = p_brand and is_active)
     or not exists (select 1 from public.project_types where type_id = p_type and is_active) then
    raise exception 'Choose a brand and a project type from the list.'; end if;
  insert into public.project_requests (link_id, requested_by, title, details, brand_id, type_id, start_date, due_date, priority, file_link)
  values (v_link, trim(p_requested_by), trim(p_title), trim(p_details), p_brand, p_type, p_start, p_due, coalesce(p_priority,'mid'), nullif(trim(p_link),''))
  returning request_id into v_id;
  return v_id;
end $$;

-- Approving creates the project and closes the request together, or neither happens
create function approve_request(p_request int, p_assigned_to int, p_start date default null, p_due date default null, p_priority text default null) returns int
language plpgsql security definer set search_path = '' as $$
declare r public.project_requests; v_project int;
begin
  if not public.am_lead() then raise exception 'Only the lead can approve requests.'; end if;
  select * into r from public.project_requests where request_id = p_request for update;
  if r.request_id is null or r.status <> 'pending' then raise exception 'This request was already answered.'; end if;
  if not exists (select 1 from public.members where member_id = p_assigned_to and is_active) then raise exception 'Choose who will do this project.'; end if;
  insert into public.projects (title, brand_id, type_id, assigned_to, assigned_by, start_date, due_date, priority, file_link, notes)
  values (r.title, r.brand_id, r.type_id, p_assigned_to, r.requested_by, coalesce(p_start, r.start_date), coalesce(p_due, r.due_date), coalesce(p_priority, r.priority), r.file_link, left(r.details, 2000))
  returning project_id into v_project;
  update public.project_requests set status = 'approved', project_id = v_project, decided_by = public.my_member_id(), decided_at = now() where request_id = p_request;
  return v_project;
end $$;
create function decline_request(p_request int, p_reply text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_lead() then raise exception 'Only the lead can decline requests.'; end if;
  update public.project_requests set status = 'declined', reply = p_reply, decided_by = public.my_member_id(), decided_at = now()
   where request_id = p_request and status = 'pending';
  if not found then raise exception 'This request was already answered.'; end if;
end $$;

create function on_time_rate(p_member int, p_from date, p_to date) returns numeric language sql stable set search_path = '' as $$
  select round(100.0 * count(*) filter (where completed_on <= due_date) / nullif(count(*), 0), 0)
  from public.projects where not is_archived and due_date is not null and completed_on between p_from and p_to and (p_member is null or assigned_to = p_member) $$;

create view project_overview with (security_invoker = true) as
select p.*, b.brand_name, b.color, t.type_name, m.full_name as assigned_name,
       (p.status <> 'completed' and p.due_date < (now() at time zone 'Asia/Dhaka')::date) as is_late
from projects p join brands b using (brand_id) join project_types t using (type_id) left join members m on m.member_id = p.assigned_to
where not p.is_archived;

-- Weekly or monthly report: one row per person
create function team_report(p_from date, p_to date, p_brand int default null)
returns table (member_id int, full_name varchar, new_projects bigint, completed bigint, sent_for_review bigint, revisions bigint, late_now bigint, on_time numeric)
language sql stable set search_path = '' as $$
  select m.member_id, m.full_name,
    count(p.project_id) filter (where p.start_date between p_from and p_to),
    count(p.project_id) filter (where p.completed_on between p_from and p_to),
    (select count(*) from public.status_history h join public.projects x using (project_id) where h.member_id = m.member_id and not x.is_archived and h.new_status = 'review' and (h.changed_at at time zone 'Asia/Dhaka')::date between p_from and p_to and (p_brand is null or x.brand_id = p_brand)),
    (select count(*) from public.status_history h join public.projects x using (project_id) where h.member_id = m.member_id and not x.is_archived and h.new_status = 'revision' and (h.changed_at at time zone 'Asia/Dhaka')::date between p_from and p_to and (p_brand is null or x.brand_id = p_brand)),
    count(p.project_id) filter (where p.is_late),
    round(100.0 * count(p.project_id) filter (where p.completed_on between p_from and p_to and p.completed_on <= p.due_date)
      / nullif(count(p.project_id) filter (where p.completed_on between p_from and p_to and p.due_date is not null), 0), 0)
  from public.members m left join public.project_overview p on p.assigned_to = m.member_id and (p_brand is null or p.brand_id = p_brand)
  where m.is_active group by m.member_id, m.full_name order by m.full_name $$;
