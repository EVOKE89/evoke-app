-- Run after setup.sql. These queries inspect configuration; they do not prove RLS behavior.
select c.relname as table_name,c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='evoke_magazines';
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_policies where (schemaname='public' and tablename='evoke_magazines')
   or (schemaname='storage' and tablename='objects' and policyname like 'evoke_media_%')
order by schemaname,tablename,policyname;
select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='evoke-private-media';
select grantee,privilege_type from information_schema.role_table_grants
where table_schema='public' and table_name='evoke_magazines' and grantee in ('anon','authenticated','PUBLIC')
order by grantee,privilege_type;
