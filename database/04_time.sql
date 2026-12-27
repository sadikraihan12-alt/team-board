-- Work time, weekly hours and time off. Run after 03_security.sql.
-- Each person sees only their own times and tickets. The lead sees everyone's.
create table work_hours (                      -- a person's week. A day without a row is 9:00 to 18:00
  member_id  int not null references members,
  weekday    smallint not null check (weekday between 0 and 6),   -- 0 is Sunday
  is_off     boolean not null default false,
  start_time time not null default '09:00',
  end_time   time not null default '18:00',
  primary key (member_id, weekday),
  check (end_time > start_time)
);
create table work_sessions (                   -- one row each time someone presses Start work
  session_id bigint generated always as identity primary key,
  member_id  int not null references members,
  started_at timestamptz not null default now(),
  ended_at   timestamptz,
  done       varchar(1000),                    -- what they finished, written when they stop
  by_hand    boolean not null default false,   -- true when a time was typed in, not taken from the timer
  check (ended_at > started_at and ended_at <= started_at + interval '16 hours')
);
create unique index one_timer_each on work_sessions (member_id) where ended_at is null;
create index on work_sessions (member_id, started_at);
create table time_off (                        -- a ticket: leave, sick leave, or out for some hours
  off_id     int generated always as identity primary key,
  member_id  int not null references members,
  kind       varchar(10) not null check (kind in ('leave','sick','hours')),
  start_date date not null,
  end_date   date not null,
  from_time  time,
  to_time    time,
  reason     varchar(1000) not null check (length(trim(reason)) > 0),
  status     varchar(10) not null default 'pending' check (status in ('pending','approved','declined','cancelled')),
  reply      varchar(500),
  decided_by int references members,
  decided_at timestamptz,
  sent_at    timestamptz not null default now(),
  check (end_date >= start_date and end_date <= start_date + 60),
  check ((kind = 'hours') = (from_time is not null and to_time is not null)),
  check (kind <> 'hours' or (end_date = start_date and to_time > from_time))
);
create index on time_off (member_id, start_date);

do $$ declare t text; begin
  foreach t in array array['work_hours','work_sessions','time_off'] loop
    execute format('create trigger history after insert or update on %I for each row execute function keep_history()', t);
    execute format('create trigger keep_rows before delete on %I for each row execute function no_delete()', t);
    execute format('create trigger keep_table before truncate on %I for each statement execute function no_delete()', t);
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
  end loop;
end $$;

-- The timer. The time comes from the server, so a wrong clock on a phone does not matter
create function start_work() returns bigint language plpgsql security definer set search_path = '' as $$
declare v_me int := public.my_member_id(); v_id bigint;
begin
  if v_me is null then raise exception 'Your login is not allowed to do this.'; end if;
  if exists (select 1 from public.work_sessions where member_id = v_me and ended_at is null) then raise exception 'Your timer is already running.'; end if;
  insert into public.work_sessions (member_id) values (v_me) returning session_id into v_id;
  return v_id;
end $$;
-- p_end is only for a timer that was forgotten: the person types when they really finished
create function stop_work(p_done text default null, p_end timestamptz default null) returns void language plpgsql security definer set search_path = '' as $$
declare s public.work_sessions;
begin
  select * into s from public.work_sessions where member_id = public.my_member_id() and ended_at is null for update;
  if s.session_id is null then raise exception 'Your timer is not running.'; end if;
  if p_end is null and now() > s.started_at + interval '16 hours' then raise exception 'This timer was left running. Type the time you finished.'; end if;
  if p_end is not null and (p_end <= s.started_at or p_end > now() or p_end > s.started_at + interval '16 hours') then
    raise exception 'The finish time must be after you started, not in the future, and within 16 hours.'; end if;
  update public.work_sessions set ended_at = greatest(coalesce(p_end, now()), started_at + interval '1 second'), done = nullif(trim(p_done), ''), by_hand = p_end is not null where session_id = s.session_id;
end $$;
create function fix_work(p_session bigint, p_start timestamptz, p_end timestamptz) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_lead() then raise exception 'Only the lead can correct times.'; end if;
  if p_end <= p_start or p_end > now() or p_end > p_start + interval '16 hours' then raise exception 'Check the times: the end must be after the start, not in the future, and within 16 hours.'; end if;
  update public.work_sessions set started_at = p_start, ended_at = p_end, by_hand = true where session_id = p_session;
  if not found then raise exception 'This time was not found.'; end if;
end $$;
create function set_hours(p_member int, p_weekday int, p_off boolean, p_start time, p_end time) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_lead() then raise exception 'Only the lead can change the weekly hours.'; end if;
  if p_end <= p_start then raise exception 'The day must end after it starts.'; end if;
  insert into public.work_hours values (p_member, p_weekday, p_off, p_start, p_end)
  on conflict (member_id, weekday) do update set is_off = excluded.is_off, start_time = excluded.start_time, end_time = excluded.end_time;
end $$;

-- Time off. The lead's own tickets need no second person, so they are approved at once
create function ask_time_off(p_kind text, p_start date, p_end date, p_from time, p_to time, p_reason text) returns int language plpgsql security definer set search_path = '' as $$
declare v_me int := public.my_member_id(); v_lead boolean := public.am_lead(); v_id int;
begin
  if v_me is null then raise exception 'Your login is not allowed to do this.'; end if;
  perform 1 from public.members where member_id = v_me for update;                 -- one ticket at a time per person
  if exists (select 1 from public.time_off t where t.member_id = v_me and t.status in ('pending','approved')
      and t.start_date <= p_end and t.end_date >= p_start
      and (p_kind <> 'hours' or t.kind <> 'hours' or (t.from_time < p_to and t.to_time > p_from))) then
    raise exception 'You already have a ticket for this time. Cancel it first if it changed.'; end if;
  insert into public.time_off (member_id, kind, start_date, end_date, from_time, to_time, reason, status, decided_by, decided_at)
  values (v_me, p_kind, p_start, p_end, p_from, p_to, trim(p_reason), case when v_lead then 'approved' else 'pending' end, case when v_lead then v_me end, case when v_lead then now() end)
  returning off_id into v_id;
  return v_id;
end $$;
create function cancel_time_off(p_off int) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.time_off set status = 'cancelled' where off_id = p_off and member_id = public.my_member_id()
    and (status = 'pending' or (status = 'approved' and end_date >= (now() at time zone 'Asia/Dhaka')::date));
  if not found then raise exception 'This ticket cannot be cancelled any more.'; end if;
end $$;
create function answer_time_off(p_off int, p_yes boolean, p_reply text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_lead() then raise exception 'Only the lead can answer time off.'; end if;
  update public.time_off set status = case when p_yes then 'approved' else 'declined' end, reply = nullif(trim(p_reply), ''), decided_by = public.my_member_id(), decided_at = now()
   where off_id = p_off and status = 'pending';
  if not found then raise exception 'This ticket was already answered.'; end if;
end $$;

-- Hours for the weekly and monthly report. A day counts by the date the work started in Dhaka
create function time_report(p_from date, p_to date) returns table (member_id int, minutes bigint, days_worked bigint, leave_days bigint, sick_days bigint, hours_out numeric)
language sql stable set search_path = '' as $$
  select m.member_id,
    (select coalesce(sum(extract(epoch from least(coalesce(s.ended_at, now()), s.started_at + interval '16 hours') - s.started_at) / 60), 0)::bigint from public.work_sessions s where s.member_id = m.member_id and (s.started_at at time zone 'Asia/Dhaka')::date between p_from and p_to),
    (select count(distinct (s.started_at at time zone 'Asia/Dhaka')::date) from public.work_sessions s where s.member_id = m.member_id and (s.started_at at time zone 'Asia/Dhaka')::date between p_from and p_to),
    (select coalesce(sum(least(t.end_date, p_to) - greatest(t.start_date, p_from) + 1), 0) from public.time_off t where t.member_id = m.member_id and t.kind = 'leave' and t.status = 'approved' and t.start_date <= p_to and t.end_date >= p_from),
    (select coalesce(sum(least(t.end_date, p_to) - greatest(t.start_date, p_from) + 1), 0) from public.time_off t where t.member_id = m.member_id and t.kind = 'sick' and t.status = 'approved' and t.start_date <= p_to and t.end_date >= p_from),
    (select round(coalesce(sum(extract(epoch from t.to_time - t.from_time) / 3600), 0), 1) from public.time_off t where t.member_id = m.member_id and t.kind = 'hours' and t.status = 'approved' and t.start_date between p_from and p_to)
  from public.members m where m.is_active and (public.am_lead() or m.member_id = public.my_member_id()) $$;

revoke all on function start_work(), stop_work(text,timestamptz), fix_work(bigint,timestamptz,timestamptz), set_hours(int,int,boolean,time,time), ask_time_off(text,date,date,time,time,text), cancel_time_off(int), answer_time_off(int,boolean,text), time_report(date,date) from public, anon, authenticated;
grant execute on function start_work(), stop_work(text,timestamptz), fix_work(bigint,timestamptz,timestamptz), set_hours(int,int,boolean,time,time), ask_time_off(text,date,date,time,time,text), cancel_time_off(int), answer_time_off(int,boolean,text), time_report(date,date) to authenticated;
create policy team_reads on work_hours for select to authenticated using ((select my_member_id()) is not null);
create policy own_or_lead on work_sessions for select to authenticated using (member_id = (select my_member_id()) or (select am_lead()));
create policy own_or_lead on time_off for select to authenticated using (member_id = (select my_member_id()) or (select am_lead()));
