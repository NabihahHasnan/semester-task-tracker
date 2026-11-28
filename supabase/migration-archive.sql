begin;
alter table public.attachments add column if not exists compression text, add column if not exists original_bytes bigint, add column if not exists original_mime text, add column if not exists archived_at timestamptz, add column if not exists archive_path text;
commit;
