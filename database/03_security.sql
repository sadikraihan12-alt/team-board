-- Who may do what. Without a login: only the two request-form functions.
do $$ declare t text; begin
  foreach t in array array['members','brands','project_types','projects','status_history','request_links','project_requests','change_history','project_covers'] loop
    execute format('alter table %I enable row level security', t);
  end loop; end $$;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

grant select on members, brands, project_types, projects, status_history, request_links, project_requests, change_history, project_covers, project_overview to authenticated;
grant insert, update on brands, projects, project_covers to authenticated;
grant update (full_name, job_title, is_active) on members to authenticated;
grant insert (department, created_by), update (department, is_active) on request_links to authenticated;
grant execute on function my_member_id(), am_lead(), set_status(int,text), add_member(text,text,text), approve_request(int,int,date,date,text), decline_request(int,text), on_time_rate(int,date,date), team_report(date,date,int) to authenticated;
grant execute on function request_form(text), send_request(text,text,text,text,int,int,date,date,text,text) to anon, authenticated;

create policy team_reads on members          for select to authenticated using ((select my_member_id()) is not null);
create policy team_reads on brands           for select to authenticated using ((select my_member_id()) is not null);
create policy team_reads on project_types    for select to authenticated using ((select my_member_id()) is not null);
create policy team_reads on projects         for select to authenticated using ((select my_member_id()) is not null);
create policy team_reads on status_history   for select to authenticated using ((select my_member_id()) is not null);
create policy team_reads on project_covers   for select to authenticated using ((select my_member_id()) is not null);
create policy lead_reads on request_links    for select to authenticated using ((select am_lead()));
create policy lead_reads on project_requests for select to authenticated using ((select am_lead()));
create policy lead_reads on change_history   for select to authenticated using ((select am_lead()));
create policy lead_adds on brands        for insert to authenticated with check ((select am_lead()));
create policy lead_edits on brands       for update to authenticated using ((select am_lead())) with check ((select am_lead()));
create policy lead_adds on projects      for insert to authenticated with check ((select am_lead()));
create policy lead_edits on projects     for update to authenticated using ((select am_lead())) with check ((select am_lead()));
create policy lead_edits on members      for update to authenticated using ((select am_lead())) with check ((select am_lead()));
-- A project's picture can be set by the lead or by the person doing the project
create policy own_adds on project_covers for insert to authenticated with check ((select am_lead()) or exists (select 1 from projects p where p.project_id = project_covers.project_id and p.assigned_to = (select my_member_id())));
create policy own_edits on project_covers for update to authenticated using ((select am_lead()) or exists (select 1 from projects p where p.project_id = project_covers.project_id and p.assigned_to = (select my_member_id())));
create policy lead_adds on request_links for insert to authenticated with check ((select am_lead()));
create policy lead_edits on request_links for update to authenticated using ((select am_lead())) with check ((select am_lead()));
