-- =====================================================================
--  FD Custom 3D — arquivos de referência dos pedidos personalizados
--  Bucket PRIVADO: visitantes só enviam; só admin vê e apaga.
-- =====================================================================

alter table public.custom_requests
  add column if not exists ref_paths text[] not null default '{}';

alter table public.custom_requests drop constraint if exists custom_requests_ref_paths_max;
alter table public.custom_requests
  add constraint custom_requests_ref_paths_max check (cardinality(ref_paths) <= 5);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('custom-refs', 'custom-refs', false, 20971520,
        array['image/jpeg','image/png','image/webp','image/gif',
              'model/stl','model/obj','model/3mf','application/sla',
              'application/vnd.ms-pki.stl','application/octet-stream'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Visitante só pode CRIAR arquivo dentro da pasta "pedidos/" (não lê, não troca, não apaga)
drop policy if exists "visitante envia referencia" on storage.objects;
create policy "visitante envia referencia" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'custom-refs' and (storage.foldername(name))[1] = 'pedidos');

drop policy if exists "admin ve referencias" on storage.objects;
create policy "admin ve referencias" on storage.objects
  for select to authenticated
  using (bucket_id = 'custom-refs' and (select public.is_admin()));

drop policy if exists "admin apaga referencias" on storage.objects;
create policy "admin apaga referencias" on storage.objects
  for delete to authenticated
  using (bucket_id = 'custom-refs' and (select public.is_admin()));
