-- =====================================================================
--  FD Custom 3D — visitas, pedidos da loja, pedidos personalizados
--  e estatísticas do painel. Rode depois do 001.
-- =====================================================================

-- Imagens até 10 MB
update storage.buckets set file_size_limit = 10485760 where id = 'product-images';

-- ---------- Visitas ----------
create table if not exists public.page_views (
  id         bigint generated always as identity primary key,
  session_id text not null check (char_length(session_id) between 8 and 64),
  event      text not null default 'pageview' check (event in ('pageview', 'add_to_cart')),
  path       text not null check (char_length(path) <= 200),
  product_id uuid references public.products (id) on delete set null,
  referrer   text check (char_length(referrer) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists page_views_created_idx on public.page_views (created_at);
alter table public.page_views enable row level security;

drop policy if exists "qualquer um registra visita" on public.page_views;
create policy "qualquer um registra visita" on public.page_views
  for insert to anon, authenticated
  with check (created_at > now() - interval '1 minute' and created_at < now() + interval '1 minute');

drop policy if exists "admin ve visitas" on public.page_views;
create policy "admin ve visitas" on public.page_views
  for select to authenticated using ((select public.is_admin()));

grant insert on public.page_views to anon, authenticated;
grant select on public.page_views to authenticated;

-- ---------- Pedidos da loja ----------
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  number         bigint generated always as identity unique,
  status         text not null default 'pendente'
                 check (status in ('pendente', 'pago', 'enviado', 'entregue', 'cancelado')),
  customer_name  text not null,
  customer_email text not null,
  customer_phone text not null,
  address        jsonb not null default '{}',
  subtotal       numeric(10,2) not null,
  shipping       numeric(10,2) not null,
  total          numeric(10,2) not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders (created_at desc);

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id           bigint generated always as identity primary key,
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  product_name text not null,
  color        text,
  quantity     integer not null check (quantity > 0),
  unit_price   numeric(10,2) not null check (unit_price >= 0)
);
create index if not exists order_items_order_idx on public.order_items (order_id);

alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- Visitantes NÃO inserem direto: só pela função create_order (preço vem do banco).
drop policy if exists "admin ve pedidos" on public.orders;
create policy "admin ve pedidos" on public.orders
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin edita pedidos" on public.orders;
create policy "admin edita pedidos" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin exclui pedidos" on public.orders;
create policy "admin exclui pedidos" on public.orders
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists "admin ve itens" on public.order_items;
create policy "admin ve itens" on public.order_items
  for select to authenticated using ((select public.is_admin()));

grant select, update, delete on public.orders to authenticated;
grant select on public.order_items to authenticated;

-- Cria o pedido calculando preços e frete NO BANCO (o navegador só manda ids e quantidades).
create or replace function public.create_order(p_items jsonb, p_customer jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  frete_gratis_acima constant numeric := 200;
  valor_frete        constant numeric := 19.90;
  v_item   jsonb;
  v_prod   public.products%rowtype;
  v_qtd    integer;
  v_sub    numeric := 0;
  v_frete  numeric;
  v_order  public.orders%rowtype;
  v_nome   text := trim(coalesce(p_customer->>'nome', ''));
  v_email  text := trim(coalesce(p_customer->>'email', ''));
  v_tel    text := trim(coalesce(p_customer->>'tel', ''));
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'Carrinho inválido';
  end if;
  if char_length(v_nome) not between 2 and 120 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or char_length(v_email) > 200 or char_length(v_tel) not between 8 and 30 then
    raise exception 'Dados do cliente inválidos';
  end if;

  -- valida tudo antes de gravar (soma o mesmo produto em cores diferentes)
  for v_item in
    select jsonb_build_object('id', i->>'id', 'qtd', sum((i->>'qtd')::integer))
    from jsonb_array_elements(p_items) i group by i->>'id'
  loop
    v_qtd := (v_item->>'qtd')::integer;
    select * into v_prod from public.products where id = (v_item->>'id')::uuid and active;
    if not found then raise exception 'Produto indisponível'; end if;
    if v_qtd is null or v_qtd < 1 or v_qtd > v_prod.stock then
      raise exception 'Estoque insuficiente para %', v_prod.name;
    end if;
    v_sub := v_sub + v_prod.price * v_qtd;
  end loop;

  v_frete := case when v_sub >= frete_gratis_acima then 0 else valor_frete end;

  insert into public.orders (customer_name, customer_email, customer_phone, address, subtotal, shipping, total)
  values (v_nome, v_email, v_tel,
          jsonb_build_object(
            'endereco', left(coalesce(p_customer->>'endereco', ''), 200),
            'cidade',   left(coalesce(p_customer->>'cidade', ''), 80),
            'uf',       left(coalesce(p_customer->>'uf', ''), 2),
            'cep',      left(coalesce(p_customer->>'cep', ''), 12)),
          v_sub, v_frete, v_sub + v_frete)
  returning * into v_order;

  insert into public.order_items (order_id, product_id, product_name, color, quantity, unit_price)
  select v_order.id, p.id, p.name, left(i->>'cor', 40), (i->>'qtd')::integer, p.price
  from jsonb_array_elements(p_items) i
  join public.products p on p.id = (i->>'id')::uuid;

  return jsonb_build_object('id', v_order.id, 'numero', v_order.number, 'total', v_order.total);
end;
$$;
revoke all on function public.create_order(jsonb, jsonb) from public;
grant execute on function public.create_order(jsonb, jsonb) to anon, authenticated;

-- Quando o pedido vira "pago", baixa o estoque; se sair de pago para cancelado, devolve.
create or replace function public.ajusta_estoque_pedido()
returns trigger language plpgsql security definer set search_path = '' as $$
declare pagos constant text[] := array['pago', 'enviado', 'entregue'];
begin
  if not (old.status = any (pagos)) and new.status = any (pagos) then
    update public.products p set stock = greatest(p.stock - oi.quantity, 0)
      from public.order_items oi where oi.order_id = new.id and oi.product_id = p.id;
  elsif old.status = any (pagos) and not (new.status = any (pagos)) then
    update public.products p set stock = p.stock + oi.quantity
      from public.order_items oi where oi.order_id = new.id and oi.product_id = p.id;
  end if;
  return new;
end; $$;

drop trigger if exists orders_estoque on public.orders;
create trigger orders_estoque after update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute function public.ajusta_estoque_pedido();

-- ---------- Pedidos personalizados ----------
create table if not exists public.custom_requests (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (char_length(kind) <= 60),
  description text not null check (char_length(description) between 1 and 3000),
  size        text check (char_length(size) <= 120),
  colors      text check (char_length(colors) <= 120),
  quantity    integer not null default 1 check (quantity between 1 and 10000),
  deadline    date,
  name        text not null check (char_length(name) between 1 and 120),
  phone       text not null check (char_length(phone) between 6 and 30),
  email       text check (char_length(email) <= 200),
  files       text check (char_length(files) <= 500),
  status      text not null default 'novo'
              check (status in ('novo', 'em_contato', 'orcado', 'fechado', 'cancelado')),
  created_at  timestamptz not null default now()
);
create index if not exists custom_requests_created_idx on public.custom_requests (created_at desc);
alter table public.custom_requests enable row level security;

drop policy if exists "qualquer um envia personalizado" on public.custom_requests;
create policy "qualquer um envia personalizado" on public.custom_requests
  for insert to anon, authenticated with check (status = 'novo');
drop policy if exists "admin ve personalizados" on public.custom_requests;
create policy "admin ve personalizados" on public.custom_requests
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin edita personalizados" on public.custom_requests;
create policy "admin edita personalizados" on public.custom_requests
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin exclui personalizados" on public.custom_requests;
create policy "admin exclui personalizados" on public.custom_requests
  for delete to authenticated using ((select public.is_admin()));

grant insert on public.custom_requests to anon, authenticated;
grant select, update, delete on public.custom_requests to authenticated;

-- ---------- Estatísticas do painel (só admin) ----------
create or replace function public.admin_dashboard(p_days integer default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tz      constant text := 'America/Sao_Paulo';
  hoje    date := (now() at time zone tz)::date;
  inicio  date;
  desde   timestamptz;
  pagos   constant text[] := array['pago', 'enviado', 'entregue'];
  r       jsonb;
begin
  if not public.is_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  p_days := least(greatest(coalesce(p_days, 14), 1), 365);
  inicio := hoje - (p_days - 1);
  desde  := inicio::timestamp at time zone tz;

  select jsonb_build_object(
    'por_dia', (
      select coalesce(jsonb_agg(jsonb_build_object('dia', d, 'visitas', coalesce(v.visitas, 0), 'pessoas', coalesce(v.pessoas, 0)) order by d), '[]'::jsonb)
      from generate_series(inicio, hoje, interval '1 day') g(d0)
      cross join lateral (select g.d0::date as d) dd
      left join (
        select (created_at at time zone tz)::date as dia, count(*) as visitas, count(distinct session_id) as pessoas
        from public.page_views where event = 'pageview' and created_at >= desde group by 1
      ) v on v.dia = dd.d
    ),
    'visitas',    (select count(*) from public.page_views where event = 'pageview' and created_at >= desde),
    'pessoas',    (select count(distinct session_id) from public.page_views where created_at >= desde),
    'pedidos',    (select count(*) from public.orders where created_at >= desde),
    'faturamento',(select coalesce(sum(total), 0) from public.orders where status = any (pagos) and created_at >= desde),
    'vendidos',   (select coalesce(sum(oi.quantity), 0) from public.order_items oi join public.orders o on o.id = oi.order_id where o.status = any (pagos) and o.created_at >= desde),
    'pendentes',  (select count(*) from public.orders where status = 'pendente'),
    'personalizados_novos', (select count(*) from public.custom_requests where status = 'novo'),
    'mais_vendidos', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.qtd desc), '[]'::jsonb) from (
        select oi.product_name as nome, sum(oi.quantity) as qtd, sum(oi.quantity * oi.unit_price) as receita
        from public.order_items oi join public.orders o on o.id = oi.order_id
        where o.status = any (pagos) and o.created_at >= desde
        group by oi.product_name order by 2 desc limit 5) x
    ),
    'mais_no_carrinho', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.qtd desc), '[]'::jsonb) from (
        select p.name as nome, count(*) as qtd
        from public.page_views pv join public.products p on p.id = pv.product_id
        where pv.event = 'add_to_cart' and pv.created_at >= desde
        group by p.name order by 2 desc limit 5) x
    )
  ) into r;
  return r;
end;
$$;
revoke all on function public.admin_dashboard(integer) from public;
grant execute on function public.admin_dashboard(integer) to authenticated;
