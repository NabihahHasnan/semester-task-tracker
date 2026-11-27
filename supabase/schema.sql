-- Semester Hub database setup. Run once in Supabase → SQL Editor.
-- Never put your Supabase service_role key in a GitHub Pages frontend.
create extension if not exists pgcrypto;

create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'My Semester',
  start_date date not null default current_date,
  total_weeks integer not null default 14 check (total_weeks between 1 and 52),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  code text not null,
  title text not null default '',
  color text not null default '#bfc7f1',
  created_at timestamptz not null default now(),
  unique (semester_id, code)
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.pages(id) on delete cascade,
  title text not null default 'Untitled',
  icon text not null default '📄',
  content text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint no_self_parent check (id is distinct from parent_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  week integer check (week between 1 and 52),
  due_date date,
  task_type text not null default 'Assignment',
  status text not null default 'Not started',
  replied text not null default 'Not applicable',
  task_name text not null,
  priority text not null default 'Medium',
  description text not null default '',
  assignee text not null default 'Me',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  file_name text not null,
  storage_path text,
  external_url text,
  bytes bigint not null default 0,
  created_at timestamptz not null default now(),
  check ((storage_path is not null) <> (external_url is not null))
);

create index if not exists semesters_user_idx on public.semesters(user_id);
create index if not exists courses_user_semester_idx on public.courses(user_id,semester_id);
create index if not exists tasks_user_semester_idx on public.tasks(user_id,semester_id);
create index if not exists tasks_due_date_idx on public.tasks(due_date);
create index if not exists pages_user_parent_idx on public.pages(user_id,parent_id);
create index if not exists attachments_user_task_idx on public.attachments(user_id,task_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists tasks_touch_updated_at on public.tasks;
create trigger tasks_touch_updated_at before update on public.tasks
  for each row execute function public.touch_updated_at();

-- All records are private to the signed-in account.
alter table public.semesters enable row level security;
alter table public.courses enable row level security;
alter table public.pages enable row level security;
alter table public.tasks enable row level security;
alter table public.attachments enable row level security;

do $$
declare tab text;
begin
  foreach tab in array array['semesters','courses','pages','tasks','attachments'] loop
    execute format('drop policy if exists "own records" on public.%I',tab);
    execute format('create policy "own records" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',tab);
  end loop;
end $$;

-- Prevent cross-account references even if someone knows another UUID.
create or replace function public.enforce_semester_ownership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.semesters s where s.id=new.semester_id and s.user_id=new.user_id) then
    raise exception 'Semester does not belong to this user';
  end if;
  return new;
end; $$;
drop trigger if exists courses_check_semester on public.courses;
create trigger courses_check_semester before insert or update on public.courses
  for each row execute function public.enforce_semester_ownership();
drop trigger if exists tasks_check_semester on public.tasks;
create trigger tasks_check_semester before insert or update on public.tasks
  for each row execute function public.enforce_semester_ownership();

create or replace function public.enforce_task_references()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.course_id is not null and not exists (
    select 1 from public.courses c where c.id=new.course_id and c.user_id=new.user_id and c.semester_id=new.semester_id
  ) then raise exception 'Course does not belong to this semester'; end if;
  return new;
end; $$;
drop trigger if exists tasks_check_course on public.tasks;
create trigger tasks_check_course before insert or update on public.tasks
  for each row execute function public.enforce_task_references();

create or replace function public.enforce_parent_ownership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.pages p where p.id=new.parent_id and p.user_id=new.user_id
  ) then raise exception 'Parent page does not belong to this user'; end if;
  return new;
end; $$;
drop trigger if exists pages_check_parent on public.pages;
create trigger pages_check_parent before insert or update on public.pages
  for each row execute function public.enforce_parent_ownership();

create or replace function public.enforce_attachment_ownership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.tasks t where t.id=new.task_id and t.user_id=new.user_id) then
    raise exception 'Task does not belong to this user'; end if;
  if new.storage_path is not null and split_part(new.storage_path,'/',1) <> new.user_id::text then
    raise exception 'Invalid attachment storage path'; end if;
  return new;
end; $$;
drop trigger if exists attachments_check_task on public.attachments;
create trigger attachments_check_task before insert or update on public.attachments
  for each row execute function public.enforce_attachment_ownership();

-- A private storage bucket for uploads, maximum 10 MB per file.
insert into storage.buckets (id,name,public,file_size_limit)
values ('semester-attachments','semester-attachments',false,10485760)
on conflict (id) do update set public=false,file_size_limit=10485760;

drop policy if exists "owner reads semester files" on storage.objects;
create policy "owner reads semester files" on storage.objects for select to authenticated
  using (bucket_id='semester-attachments' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "owner uploads semester files" on storage.objects;
create policy "owner uploads semester files" on storage.objects for insert to authenticated
  with check (bucket_id='semester-attachments' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "owner removes semester files" on storage.objects;
create policy "owner removes semester files" on storage.objects for delete to authenticated
  using (bucket_id='semester-attachments' and (storage.foldername(name))[1]=(select auth.uid())::text);
