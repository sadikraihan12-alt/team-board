-- A small square picture for each person. Run after 04_time.sql.
create table member_photos (
  member_id  int primary key references members,
  image      text not null check (image ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' and length(image) <= 60000),
  updated_at timestamptz not null default now()
);
create trigger keep_rows before delete on member_photos for each row execute function no_delete();
create trigger keep_table before truncate on member_photos for each statement execute function no_delete();
alter table member_photos enable row level security;
revoke all on member_photos from anon, authenticated;
grant select, insert, update on member_photos to authenticated;
create policy team_reads on member_photos for select to authenticated using ((select my_member_id()) is not null);
create policy own_adds  on member_photos for insert to authenticated with check ((select am_lead()) or member_id = (select my_member_id()));
create policy own_edits on member_photos for update to authenticated using ((select am_lead()) or member_id = (select my_member_id())) with check ((select am_lead()) or member_id = (select my_member_id()));
