-- EVOKE V7.0 - run in a NEW Supabase project as its owner via SQL Editor.
-- Idempotent for this EVOKE-specific table/bucket; does not touch other tables.
-- This is a private pilot, not a public publishing schema.
begin;
create table if not exists public.evoke_magazines (
  owner_id uuid not null references auth.users(id) on delete cascade,
  story_id text not null check (story_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$'),
  version uuid not null,
  title text not null check (char_length(title) between 1 and 100),
  collection text not null check (collection in ('art','luxury','travel','sound','taste','professional')),
  manifest jsonb not null check (jsonb_typeof(manifest) = 'object' and octet_length(manifest::text) <= 262144),
  media_bytes bigint not null check (media_bytes between 0 and 83886080),
  updated_at timestamptz not null default now(),
  primary key (owner_id, story_id)
);
create index if not exists evoke_magazines_owner_updated_idx on public.evoke_magazines(owner_id,updated_at desc);
alter table public.evoke_magazines enable row level security;
revoke all on public.evoke_magazines from public, anon, authenticated;
grant select,insert,update,delete on public.evoke_magazines to authenticated;
drop policy if exists evoke_magazine_read on public.evoke_magazines;
create policy evoke_magazine_read on public.evoke_magazines for select to authenticated using ((select auth.uid())=owner_id);
drop policy if exists evoke_magazine_insert on public.evoke_magazines;
create policy evoke_magazine_insert on public.evoke_magazines for insert to authenticated with check ((select auth.uid())=owner_id);
drop policy if exists evoke_magazine_update on public.evoke_magazines;
create policy evoke_magazine_update on public.evoke_magazines for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
drop policy if exists evoke_magazine_delete on public.evoke_magazines;
create policy evoke_magazine_delete on public.evoke_magazines for delete to authenticated using ((select auth.uid())=owner_id);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('evoke-private-media','evoke-private-media',false,26214400,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

-- Restrictive policies are additional guards against broader policies on a
-- shared storage.objects table. They leave all unrelated buckets unaffected.
drop policy if exists evoke_media_guard_read on storage.objects;
create policy evoke_media_guard_read on storage.objects as restrictive for select to public
using (bucket_id <> 'evoke-private-media' or ((select auth.uid())::text = (storage.foldername(name))[1]));
drop policy if exists evoke_media_guard_insert on storage.objects;
create policy evoke_media_guard_insert on storage.objects as restrictive for insert to public
with check (bucket_id <> 'evoke-private-media' or ((select auth.uid())::text = (storage.foldername(name))[1] and array_length(storage.foldername(name),1)=3));
drop policy if exists evoke_media_guard_update on storage.objects;
create policy evoke_media_guard_update on storage.objects as restrictive for update to public
using (bucket_id <> 'evoke-private-media') with check (bucket_id <> 'evoke-private-media');
drop policy if exists evoke_media_guard_delete on storage.objects;
create policy evoke_media_guard_delete on storage.objects as restrictive for delete to public
using (bucket_id <> 'evoke-private-media' or ((select auth.uid())::text = (storage.foldername(name))[1]));

drop policy if exists evoke_media_read on storage.objects;
create policy evoke_media_read on storage.objects for select to authenticated
using (bucket_id='evoke-private-media' and (select auth.uid())::text=(storage.foldername(name))[1]);
drop policy if exists evoke_media_insert on storage.objects;
create policy evoke_media_insert on storage.objects for insert to authenticated
with check (bucket_id='evoke-private-media' and (select auth.uid())::text=(storage.foldername(name))[1] and array_length(storage.foldername(name),1)=3);
drop policy if exists evoke_media_delete on storage.objects;
create policy evoke_media_delete on storage.objects for delete to authenticated
using (bucket_id='evoke-private-media' and (select auth.uid())::text=(storage.foldername(name))[1]);
commit;
