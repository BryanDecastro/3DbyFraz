# FD Custom 3D

Site da loja FD Custom 3D (impressão 3D).

- **Pedido personalizado**: formulário que monta a mensagem e abre o WhatsApp da loja.
- **Loja**: modelos prontos com carrinho (salvo no navegador) e checkout em 3 etapas.
- **Stripe**: preparado em `js/config.js` (`stripe.publishableKey` e `stripe.checkoutEndpoint`). O backend deve receber `{ itens, cliente }` e devolver `{ url }` da Checkout Session.

Produtos, WhatsApp e frete são configurados em `js/config.js`.

Para rodar localmente: `npx http-server . -p 5173`
