# FD Custom 3D

Site da loja FD Custom 3D (impressão 3D). HTML/CSS/JS estático, sem build, hospedado no Vercel.

- **Pedido personalizado**: formulário que monta a mensagem e abre o WhatsApp da loja.
- **Loja**: produtos carregados do Supabase (só os ativos), carrinho salvo no navegador, checkout em 3 etapas.
- **Painel admin**: `/admin` (login em `/admin/login`). Não há link para o painel na loja.
  - Dashboard: pessoas que visitaram, páginas vistas, pedidos, faturamento, mais vendidos, mais colocados no carrinho.
  - Produtos: cadastrar, editar, excluir, ativar/desativar, até 10 imagens por produto.
  - Pedidos: pedidos da loja e personalizados, com troca de status. Ao marcar como "pago" o estoque baixa sozinho; ao cancelar, volta.
- **Pedidos**: criados pela função `create_order` no banco (preço, frete e estoque conferidos no servidor). Frete: grátis acima de US$ 200, senão US$ 19.90 (valores em dólar) — mude em `js/config.js` **e** na função `create_order` (`supabase/migrations/002_pedidos_visitas.sql`).
- **Idiomas**: botões PT/EN no topo; textos em `js/i18n.js`.
- **Stripe** (pagamento): botão "Finalizar pedido" → função `criar-checkout` (valores do banco) → página do Stripe → função `stripe-webhook` (assinatura verificada) marca o pedido como **pago** e o estoque baixa. Avisos repetidos não baixam o estoque duas vezes (só muda se ainda estiver "pendente").
  - Código das funções: `supabase/functions/`. Publicadas no Supabase com "Verify JWT" desligado.
  - Secrets no Supabase (Edge Functions → Secrets): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (opcionais: `STRIPE_CURRENCY`, padrão usd; `SITE_URLS`).
  - Webhook no Stripe: `https://ahjmtqxrsqvxolobgbpe.supabase.co/functions/v1/stripe-webhook` com os eventos checkout.session.completed, async_payment_succeeded, async_payment_failed e expired.
  - **Trocar para a conta do cliente**: só trocar os dois secrets e criar o webhook na conta dele. O código não muda.

## Supabase

- Projeto: `ahjmtqxrsqvxolobgbpe`. O site usa só a URL e a chave **publicável** (`js/config.js`). Nunca coloque a `service_role`/secret key no código.
- Estrutura e segurança em `supabase/migrations/001_produtos_admin.sql` (tabelas `products`, `product_images`, `admins`, função `is_admin()`, políticas RLS e bucket `product-images`).
- Visitantes leem só produtos ativos. Criar/editar/excluir produtos e imagens só é permitido para usuários que estão em `public.admins` — isso é verificado pelo banco (RLS), não pela tela.

### Configuração manual (uma vez)
1. Authentication → Sign In / Providers → desligar **Allow new users to sign up**.
2. Authentication → Users → **Add user** → criar o e-mail/senha do admin.
3. SQL Editor: `insert into public.admins (user_id) select id from auth.users where email = 'SEU_EMAIL';`
4. Authentication → URL Configuration → Site URL: `https://3dbyfranz.vercel.app`

Para tirar alguém do painel: `delete from public.admins where user_id = (select id from auth.users where email = 'EMAIL');`

## Rodar localmente
`npx http-server . -p 5173` e abra http://localhost:5173 (painel em http://localhost:5173/admin/).
