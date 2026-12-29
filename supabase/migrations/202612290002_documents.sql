begin;
insert into storage.buckets(id,name,public,file_size_limit)
values ('documents','documents',false,8000000)
on conflict(id) do update set public=false,file_size_limit=8000000;
create policy nesvist_read on storage.objects for select to authenticated
using (bucket_id='documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy nesvist_upload on storage.objects for insert to authenticated
with check (bucket_id='documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy nesvist_delete on storage.objects for delete to authenticated
using (bucket_id='documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
