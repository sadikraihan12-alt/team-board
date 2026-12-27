-- Creative team board: tables, rules and history. PostgreSQL 15+ (Supabase).
-- Nothing here can be hard-deleted from the app: rows are archived, and every change is kept in change_history.
create extension if not exists pgcrypto with schema extensions;

create table members (
  member_id  int generated always as identity primary key,
  auth_id    uuid unique references auth.users(id) on delete set null,
  user_id    varchar(30) not null unique check (user_id ~ '^[a-z0-9_.]{3,30}$'),
  full_name  varchar(80) not null check (length(trim(full_name)) > 0),
  job_title  varchar(60),
  is_lead    boolean not null default false,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create table brands (
  brand_id   int generated always as identity primary key,
  brand_name varchar(60) not null check (length(trim(brand_name)) > 0),
  color      varchar(7) not null default '#1f66e5' check (color ~ '^#[0-9a-fA-F]{6}$'),
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index brands_name_once on brands (lower(brand_name));
create table project_types (
  type_id   int generated always as identity primary key,
  type_name varchar(40) not null unique,
  is_active boolean not null default true
);
create table projects (
  project_id   int generated always as identity primary key,
  title        varchar(140) not null check (length(trim(title)) > 0),
  brand_id     int not null references brands,
  type_id      int not null references project_types,
  assigned_to  int references members,
  assigned_by  varchar(80) not null,
  start_date   date not null,
  due_date     date,
  priority     varchar(10) not null default 'mid' check (priority in ('highest','high','mid','low')),
  status       varchar(10) not null default 'planned' check (status in ('planned','ongoing','review','revision','completed')),
  completed_on date,
  file_link    text check (file_link ~ '^https://'),
  notes        varchar(2000),
  is_archived  boolean not null default false,
  created_at   timestamptz not null default now(),
  check (due_date >= start_date),
  check ((status = 'completed') = (completed_on is not null))
);
create index on projects (start_date); create index on projects (assigned_to); create index on projects (brand_id);
create table project_covers (                  -- one small picture per project, kept apart so lists stay fast
  project_id int primary key references projects,
  image      text not null check (image ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' and length(image) <= 120000),
  updated_at timestamptz not null default now()
);
create table status_history (
  history_id bigint generated always as identity primary key,
  project_id int not null references projects,
  member_id  int references members,          -- who the project was assigned to
  changed_by int references members,          -- who made the change
  old_status varchar(10),
  new_status varchar(10) not null,
  changed_at timestamptz not null default now()
);
create index on status_history (project_id); create index on status_history (changed_at);
create table request_links (
  link_id    int generated always as identity primary key,
  department varchar(60) not null check (length(trim(department)) > 0),
  token      text not null unique default encode(extensions.gen_random_bytes(18),'hex'),
  is_active  boolean not null default true,
  created_by int references members,
  created_at timestamptz not null default now()
);
create table project_requests (
  request_id   int generated always as identity primary key,
  link_id      int not null references request_links,
  requested_by varchar(80) not null check (length(trim(requested_by)) > 0),
  title        varchar(140) not null check (length(trim(title)) > 0),
  details      varchar(4000) not null check (length(trim(details)) > 0),
  brand_id     int not null references brands,
  type_id      int not null references project_types,
  start_date   date not null,
  due_date     date not null,
  priority     varchar(10) not null default 'mid' check (priority in ('highest','high','mid','low')),
  file_link    text check (file_link ~ '^https://' and length(file_link) <= 500),
  status       varchar(10) not null default 'pending' check (status in ('pending','approved','declined')),
  project_id   int unique references projects,
  reply        varchar(500),
  decided_by   int references members,
  decided_at   timestamptz,
  sent_at      timestamptz not null default now(),
  check (due_date >= start_date),
  check ((status = 'approved') = (project_id is not null))
);
create table change_history (                  -- safety copy of every row before and after a change
  change_id  bigint generated always as identity primary key,
  table_name text not null,
  action     text not null,
  old_row    jsonb,
  new_row    jsonb,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
insert into project_types (type_name) values ('Reel edit'),('Short-form promo'),('Video editing'),('Motion design'),('Talking head'),('AI video'),('Other');
