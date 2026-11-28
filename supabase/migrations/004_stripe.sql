-- FD Custom 3D — campos do Stripe nos pedidos
alter table public.orders add column if not exists stripe_session_id text;
alter table public.orders add column if not exists paid_at timestamptz;
create index if not exists orders_stripe_session_idx on public.orders (stripe_session_id);
