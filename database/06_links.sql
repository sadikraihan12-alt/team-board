-- The finished work's link (Google Drive), sent by the person who did the project. Run after 05_photos.sql.
-- file_link stays what it was: the files that came with the brief.
alter table projects add column work_link text check (work_link ~ '^https://[^[:space:]]+$' and length(work_link) <= 500);

-- A member adds, changes or clears the link of their own project; the lead can do it for any
create function set_link(p_project int, p_link text) returns void language plpgsql security definer set search_path = '' as $$
declare v_link text := nullif(trim(p_link), '');
begin
  if v_link !~ '^https://[^[:space:]]+$' or length(v_link) > 500 then raise exception 'Paste the full link. It starts with https://'; end if;
  update public.projects set work_link = v_link
   where project_id = p_project and not is_archived and (public.am_lead() or assigned_to = public.my_member_id());
  if not found then raise exception 'You can only change your own projects.'; end if;
end $$;
revoke all on function set_link(int,text) from public, anon, authenticated;
grant execute on function set_link(int,text) to authenticated;
