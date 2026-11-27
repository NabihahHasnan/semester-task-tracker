-- Run once on existing project; no existing rows are removed.
begin;
alter table public.courses add column if not exists lecturer text not null default '', add column if not exists resource_person text not null default '', add column if not exists contact text not null default '', add column if not exists email text not null default '', add column if not exists grade text not null default '', add column if not exists course_status text not null default 'Currently taking', add column if not exists credits integer, add column if not exists materials text not null default '', add column if not exists remarks text not null default '';
alter table public.pages add column if not exists template text not null default 'notes', add column if not exists archived boolean not null default false;
alter table public.semesters add column if not exists archived boolean not null default false, add column if not exists breaks jsonb not null default '[]'::jsonb;
create table if not exists public.workspace_items (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, kind text not null, scope text not null default '', payload jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
create index if not exists workspace_items_owner_idx on public.workspace_items(user_id,kind,scope);
alter table public.workspace_items enable row level security;
drop policy if exists "own records" on public.workspace_items;
create policy "own records" on public.workspace_items for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant usage on schema public to authenticated;
grant select,insert,update,delete on public.semesters,public.courses,public.pages,public.tasks,public.attachments,public.workspace_items to authenticated;
commit;
