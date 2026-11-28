// ============================================================
//  CONFIGURAÇÃO DA LOJA — edite aqui
//  Os produtos agora são cadastrados no painel: /admin
// ============================================================
window.CONFIG = {
  nomeLoja: "FD Custom 3D",
  instagram: "https://www.instagram.com/fd_custom_3d/",
  // Coloque o número com DDI + DDD, só dígitos. Ex: "5511999998888"
  // Se ficar vazio, o pedido personalizado mostra um resumo para copiar.
  whatsapp: "",
  email: "",
  frete: { gratis_acima: 200, valor: 19.9 },

  // Supabase — só a URL e a chave PUBLICÁVEL (pode ficar no site).
  // NUNCA coloque a service_role / secret key aqui.
  supabase: {
    url: "https://ahjmtqxrsqvxolobgbpe.supabase.co",
    anonKey: "sb_publishable_JJvYsgCNRcvR3csgZOx10w_17r39K42",
    bucket: "product-images"
  },

  // Stripe: true = botão "Finalizar pedido" abre o pagamento do Stripe.
  // As chaves do Stripe ficam SÓ no Supabase (Edge Functions → Secrets), nunca aqui.
  stripe: {
    ativo: true
  }
};
