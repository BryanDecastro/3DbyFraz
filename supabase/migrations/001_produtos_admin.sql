-- =====================================================================
--  FD Custom 3D — produtos, imagens e administradores
--  Cole este arquivo inteiro no Supabase: SQL Editor → New query → Run
-- =====================================================================

-- ---------- Administradores ----------
-- Só entra aqui quem você adicionar pelo SQL Editor. Não há política de
-- INSERT/UPDATE/DELETE, então ninguém consegue se tornar admin pelo site.
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

drop policy if exists "admin ve o proprio registro" on public.admins;
create policy "admin ve o proprio registro" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Produtos ----------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(trim(name)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  price       numeric(10,2) not null check (price >= 0),
  category    text not null default 'Geral' check (char_length(category) between 1 and 60),
  stock       integer not null default 0 check (stock >= 0),
  colors      text[] not null default '{}',
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists products_active_idx on public.products (active, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- Imagens dos produtos ----------
create table if not exists public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path       text not null unique,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images (product_id, position);

-- ---------- RLS ----------
alter table public.products       enable row level security;
alter table public.product_images enable row level security;

drop policy if exists "ver produtos ativos ou admin" on public.products;
create policy "ver produtos ativos ou admin" on public.products
  for select to anon, authenticated
  using (active or (select public.is_admin()));

drop policy if exists "admin cria produtos" on public.products;
create policy "admin cria produtos" on public.products
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "admin edita produtos" on public.products;
create policy "admin edita produtos" on public.products
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin exclui produtos" on public.products;
create policy "admin exclui produtos" on public.products
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists "ver imagens de produtos visiveis" on public.product_images;
create policy "ver imagens de produtos visiveis" on public.product_images
  for select to anon, authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_id and (p.active or (select public.is_admin()))
  ));

drop policy if exists "admin cria imagens" on public.product_images;
create policy "admin cria imagens" on public.product_images
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "admin edita imagens" on public.product_images;
create policy "admin edita imagens" on public.product_images
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "admin exclui imagens" on public.product_images;
create policy "admin exclui imagens" on public.product_images
  for delete to authenticated using ((select public.is_admin()));

-- Permissões da API (o RLS acima é quem decide o que cada um vê/altera)
grant select on public.products, public.product_images to anon, authenticated;
grant insert, update, delete on public.products, public.product_images to authenticated;
grant select on public.admins to authenticated;

-- ---------- Storage ----------
-- Bucket público para leitura (as fotos aparecem na loja). Nomes dos arquivos
-- são aleatórios. Só admin envia, troca ou apaga arquivos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin lista imagens" on storage.objects;
create policy "admin lista imagens" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "admin envia imagens" on storage.objects;
create policy "admin envia imagens" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "admin troca imagens" on storage.objects;
create policy "admin troca imagens" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "admin apaga imagens" on storage.objects;
create policy "admin apaga imagens" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
