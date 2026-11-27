// ============================================================
//  CONFIGURAÇÃO DA LOJA — edite aqui
// ============================================================
window.CONFIG = {
  nomeLoja: "FD Custom 3D",
  instagram: "https://www.instagram.com/fd_custom_3d/",
  // Coloque o número com DDI + DDD, só dígitos. Ex: "5511999998888"
  // Se ficar vazio, o pedido personalizado mostra um resumo para copiar.
  whatsapp: "",
  email: "", // ex: "contato@fdcustom3d.com"
  frete: { gratis_acima: 200, valor: 19.9 },

  // Stripe (próxima etapa). Quando tiver, coloque a chave pública (pk_...)
  // e a URL do seu backend que cria a Checkout Session.
  stripe: {
    publishableKey: "",
    checkoutEndpoint: "" // ex: "/api/create-checkout-session"
  }
};

// ============================================================
//  PRODUTOS — adicione/edite os modelos que já existem
//  img: caminho de uma foto (ex: "img/copo.jpg"). Se vazio, usa ilustração.
// ============================================================
window.PRODUTOS = [
  { id: "copo-personalizado", nome: "Copo Personalizado", categoria: "Copos & Canecas", preco: 49.9, img: "", icone: "cup", cores: ["Preto", "Branco", "Vermelho", "Azul"], descricao: "Copo impresso em 3D com nome ou logo em relevo. Ótimo para presente." },
  { id: "caneca-tematica", nome: "Caneca Temática", categoria: "Copos & Canecas", preco: 59.9, img: "", icone: "mug", cores: ["Preto", "Branco", "Verde"], descricao: "Caneca com detalhes temáticos em alto relevo." },
  { id: "porta-garrafa", nome: "Suporte para Garrafa", categoria: "Casa & Cozinha", preco: 39.9, img: "", icone: "bottle", cores: ["Preto", "Cinza", "Branco"], descricao: "Suporte firme e leve para garrafas e squeezes." },
  { id: "dose-shot", nome: "Copo de Dose (kit 4)", categoria: "Copos & Canecas", preco: 44.9, img: "", icone: "shot", cores: ["Preto", "Vermelho", "Dourado"], descricao: "Kit com 4 copinhos de dose com acabamento personalizado." },
  { id: "vaso-geometrico", nome: "Vaso Geométrico", categoria: "Decoração", preco: 54.9, img: "", icone: "plant", cores: ["Branco", "Terracota", "Verde"], descricao: "Vaso com design geométrico para suculentas e plantas pequenas." },
  { id: "aranha-articulada", nome: "Aranha Articulada", categoria: "Colecionáveis", preco: 34.9, img: "", icone: "spider", cores: ["Preto", "Roxo", "Verde neon"], descricao: "Figura articulada impressa em uma peça só. Mexe todas as patas!" },
  { id: "pote-hermetico", nome: "Pote / Canister", categoria: "Casa & Cozinha", preco: 42.9, img: "", icone: "jar", cores: ["Branco", "Preto", "Bege"], descricao: "Pote com tampa rosqueável para cozinha ou organização." },
  { id: "chaveiro-nome", nome: "Chaveiro com Nome", categoria: "Colecionáveis", preco: 19.9, img: "", icone: "key", cores: ["Várias cores"], descricao: "Chaveiro personalizado com nome, placa ou logo." }
];
