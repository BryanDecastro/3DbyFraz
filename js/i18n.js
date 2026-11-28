// ============================================================
//  TEXTOS DA LOJA — Português (pt) e Inglês (en)
//  Para mudar um texto, edite aqui. Funções recebem valores (ex.: preço).
// ============================================================
window.TEXTOS = {
  pt: {
    docTitle: "FD Custom 3D — Impressão 3D personalizada",
    navLoja: "Loja", navPers: "Personalizado", carrinhoAria: "Carrinho", idiomaAria: "Idioma",
    rodapeTxt: "Peças impressas em 3D, feitas sob medida.", rodPedidoPers: "Pedido personalizado",

    selo: "Impressão 3D sob medida",
    h1a: "Tire sua ideia do papel e ", h1b: "imprima em 3D",
    heroP: "Compre um dos nossos modelos prontos ou peça uma peça exclusiva, criada do zero pra você.",
    op1T: "Criar um modelo personalizado",
    op1P: "Tem uma ideia, um desenho ou uma foto? Conta pra gente o que você precisa e entramos em contato com orçamento.",
    op1S: "Fazer pedido →",
    op2T: "Comprar modelos prontos",
    op2P: "Escolha entre os modelos que já temos, coloque no carrinho e finalize sua compra.",
    op2S: "Ver a loja →",
    comoT: "Como funciona o personalizado", comoS: "Do primeiro contato até a peça pronta na sua mão.",
    passos: [["Você descreve", "Conte a ideia, tamanho, cor e mande referências."], ["A gente modela", "Criamos o modelo 3D e mandamos o orçamento."], ["Imprimimos", "Com sua aprovação, a peça vai pra impressora."], ["Entregamos", "Enviamos pra sua casa ou você retira."]],
    destT: "Destaques da loja", destS: "Alguns dos modelos prontos para comprar agora.",
    emBreveT: "Novos modelos em breve", emBreveP: "Enquanto isso, peça o seu personalizado.",
    pedirPers: "Pedir personalizado", verTodos: "Ver todos os modelos",
    instaSelo: "Instagram",
    instaT: "Siga a FD Custom 3D no Instagram",
    instaP: "Bastidores das impressões, lançamentos e peças entregues — tudo aparece primeiro por lá. Mande uma mensagem também!",
    instaBtn: "Seguir no Instagram",

    carregandoT: "Carregando produtos…", carregandoP: "Só um instante.",
    erroT: "Não foi possível carregar os produtos", erroP: "Verifique sua conexão e tente de novo.", tentar: "Tentar novamente",

    fotoAnt: "Foto anterior", fotoProx: "Próxima foto", esgotado: "Esgotado", addCarrinho: "Adicionar ao carrinho", cor: "Cor",

    lojaT: "Loja", lojaS: "Modelos prontos, impressos com cuidado. Escolha a cor e adicione ao carrinho.", lojaS2: "Modelos prontos, impressos com cuidado.",
    todos: "Todos", semProd: "Ainda não há produtos aqui.",
    naoAchouT: "Não achou o que queria?", naoAchouP: "A gente cria do zero pra você.",

    persT: "Pedido personalizado",
    persS: "Preencha o formulário e entraremos em contato com o orçamento e o prazo do seu modelo.",
    beneficios: [["Orçamento sem compromisso", "Você só paga se aprovar."], ["Modelagem do zero", "Criamos o arquivo 3D a partir da sua ideia."], ["Várias cores e materiais", "PLA, PETG e acabamentos diferentes."]],
    fCriar: "O que você quer criar?",
    fIdeia: "Descreva sua ideia", fIdeiaPh: "Ex: Quero um copo com o escudo do meu time e meu nome em relevo...",
    opcional: "(opcional)",
    fTam: "Tamanho aproximado", fTamPh: "Ex: 10 cm de altura",
    fCor: "Cor(es)", fCorPh: "Ex: preto e dourado",
    fQtd: "Quantidade", fPrazo: "Pra quando precisa?",
    fRef: "Imagens ou arquivos 3D de referência", fRefDica: "(opcional — até 5 arquivos, 20 MB cada: JPG, PNG, WEBP, STL, OBJ, 3MF)",
    fNome: "Seu nome", fWhatsPh: "(11) 99999-9999", fEnviar: "Enviar pedido",
    // valor salvo no banco (sempre em português) → rótulo mostrado
    tipos: { "Copo / Caneca": "Copo / Caneca", "Decoração": "Decoração", "Chaveiro": "Chaveiro", "Miniatura / Figura": "Miniatura / Figura", "Peça técnica": "Peça técnica", "Outro": "Outro" },

    etapas: ["Carrinho", "Seus dados", "Pagamento"],
    resumo: "Resumo", frete: "Frete", gratis: "Grátis", faltam: (v) => `Faltam ${v} para frete grátis`,
    carrinhoT: "Carrinho", vazioT: "Seu carrinho está vazio", vazioP: "Que tal dar uma olhada nos nossos modelos?", irLoja: "Ir para a loja",
    cada: "cada", diminuir: "Diminuir", aumentar: "Aumentar", remover: "Remover",
    continuarComprando: "← Continuar comprando", continuar: "Continuar",
    dadosT: "Seus dados", voltarCarrinho: "← Voltar ao carrinho",
    dNome: "Nome completo", dCep: "CEP", dEnd: "Endereço", dEndPh: "Rua, número, complemento",
    dCid: "Cidade", dUf: "Estado", dUfPh: "SP", irPagamento: "Ir para o pagamento",
    pagT: "Pagamento", voltarDados: "← Voltar aos dados", entregaPara: "Entrega para", cepCurto: "CEP",
    stripeT: "Pagamento seguro com Stripe", stripeP: "Você será redirecionado para a página segura de pagamento (cartão e outros).",
    comoPagT: "Como funciona o pagamento", comoPagP: "Ao finalizar, seu pedido fica registrado e entramos em contato pelo WhatsApp para combinar o pagamento. O pagamento online chega em breve.",
    finalizar: (v) => `Finalizar pedido · ${v}`,
    enviandoPedido: "Enviando pedido…", redirecionando: "Indo para o pagamento seguro…",
    pagoT: (n) => `Pagamento aprovado! Pedido #${n}`,
    pagoP: (nome) => `Obrigado${nome ? ", " + nome : ""}! Você vai receber o recibo por e-mail. Vamos preparar seu pedido e avisar pelo WhatsApp quando for enviado.`,
    pagCancelado: "Pagamento cancelado — seu carrinho continua salvo.",
    erroEstoque: (nome) => `Estoque insuficiente para ${nome}`, erroIndisp: "Um produto do carrinho não está mais disponível", erroPedido: "Não foi possível finalizar o pedido",
    pedidoRecebido: (n) => `Pedido #${n} recebido!`,
    obrigado: (nome) => `Obrigado, ${nome}! Vamos entrar em contato pelo WhatsApp para combinar o pagamento e a entrega.`,
    falarWhats: "Falar no WhatsApp", voltarLoja: "Voltar à loja",
    msgPedido: (n, total) => `Olá! Acabei de fazer o pedido #${n} no site (total ${total}).`,

    enviadoT: "Pedido enviado!", prontoT: "Pedido pronto pra enviar!",
    recebemos: "Recebemos seu pedido e vamos entrar em contato pelo WhatsApp com o orçamento. ",
    dicaWhats: "Se quiser, mande também as imagens de referência pelo WhatsApp.",
    dicaInstaSalvo: "Se quiser adiantar, copie o resumo e mande pelo Instagram.",
    dicaInsta: "Copie o resumo abaixo e envie pelo nosso Instagram.",
    abrirWhats: "Abrir WhatsApp", copiar: "Copiar resumo", abrirInsta: "Abrir Instagram", voltarInicio: "Voltar ao início", copiado: "Copiado ✓",

    carrinhoAtualizado: "Seu carrinho foi atualizado com o estoque atual",
    soTemos: (n) => `Só temos ${n} em estoque`, esgotadoToast: "Produto esgotado", adicionado: "Adicionado ao carrinho ✓",
    max5: "Envie no máximo 5 arquivos",
    arquivoRuim: (n) => `"${n}" não pode ser enviado (formato ou maior que 20 MB)`,
    enviando: "Enviando…", enviandoArq: (i, n) => `Enviando arquivo ${i}/${n}…`,
    falharam: (l) => `Não deu para enviar: ${l}. Mande pelo WhatsApp.`,
    msgPers: (d, tipo, prazo, refs) =>
`Olá! Quero um pedido personalizado:
• Tipo: ${tipo}
• Ideia: ${d.ideia}
• Tamanho: ${d.tamanho || "—"}
• Cor(es): ${d.cor || "—"}
• Quantidade: ${d.quantidade}
• Prazo: ${prazo || "—"}
• Referências: ${refs || "—"}
Nome: ${d.nome}
WhatsApp: ${d.whats}
E-mail: ${d.email || "—"}`
  },

  en: {
    docTitle: "FD Custom 3D — Custom 3D printing",
    navLoja: "Shop", navPers: "Custom", carrinhoAria: "Cart", idiomaAria: "Language",
    rodapeTxt: "3D printed pieces, made to order.", rodPedidoPers: "Custom order",

    selo: "Made-to-order 3D printing",
    h1a: "Turn your idea into ", h1b: "a 3D print",
    heroP: "Buy one of our ready-made models or order an exclusive piece, designed from scratch just for you.",
    op1T: "Create a custom model",
    op1P: "Have an idea, a sketch or a photo? Tell us what you need and we'll get back to you with a quote.",
    op1S: "Request a quote →",
    op2T: "Shop ready-made models",
    op2P: "Choose from the models we already have, add them to your cart and check out.",
    op2S: "Visit the shop →",
    comoT: "How custom orders work", comoS: "From first contact to the finished piece in your hands.",
    passos: [["You describe it", "Tell us the idea, size and color, and send references."], ["We design it", "We create the 3D model and send you a quote."], ["We print it", "Once you approve, your piece goes to the printer."], ["We deliver", "We ship it to you or you pick it up."]],
    destT: "Shop highlights", destS: "Some of the ready-made models you can buy right now.",
    emBreveT: "New models coming soon", emBreveP: "Meanwhile, order your own custom piece.",
    pedirPers: "Order a custom piece", verTodos: "See all models",
    instaSelo: "Instagram",
    instaT: "Follow FD Custom 3D on Instagram",
    instaP: "Behind-the-scenes prints, new releases and delivered pieces — it all shows up there first. Send us a message too!",
    instaBtn: "Follow on Instagram",

    carregandoT: "Loading products…", carregandoP: "Just a moment.",
    erroT: "Couldn't load the products", erroP: "Check your connection and try again.", tentar: "Try again",

    fotoAnt: "Previous photo", fotoProx: "Next photo", esgotado: "Sold out", addCarrinho: "Add to cart", cor: "Color",

    lojaT: "Shop", lojaS: "Ready-made models, printed with care. Pick a color and add to cart.", lojaS2: "Ready-made models, printed with care.",
    todos: "All", semProd: "No products here yet.",
    naoAchouT: "Didn't find what you wanted?", naoAchouP: "We'll create it from scratch for you.",

    persT: "Custom order",
    persS: "Fill out the form and we'll get back to you with a quote and timeline for your model.",
    beneficios: [["Free, no-obligation quote", "You only pay if you approve it."], ["Designed from scratch", "We create the 3D file from your idea."], ["Many colors and materials", "PLA, PETG and different finishes."]],
    fCriar: "What do you want to create?",
    fIdeia: "Describe your idea", fIdeiaPh: "E.g.: A cup with my team's crest and my name embossed...",
    opcional: "(optional)",
    fTam: "Approximate size", fTamPh: "E.g.: 4 in tall",
    fCor: "Color(s)", fCorPh: "E.g.: black and gold",
    fQtd: "Quantity", fPrazo: "When do you need it?",
    fRef: "Reference images or 3D files", fRefDica: "(optional — up to 5 files, 20 MB each: JPG, PNG, WEBP, STL, OBJ, 3MF)",
    fNome: "Your name", fWhatsPh: "+1 555 123 4567", fEnviar: "Send request",
    tipos: { "Copo / Caneca": "Cup / Mug", "Decoração": "Decor", "Chaveiro": "Keychain", "Miniatura / Figura": "Miniature / Figure", "Peça técnica": "Technical part", "Outro": "Other" },

    etapas: ["Cart", "Your details", "Payment"],
    resumo: "Summary", frete: "Shipping", gratis: "Free", faltam: (v) => `${v} away from free shipping`,
    carrinhoT: "Cart", vazioT: "Your cart is empty", vazioP: "How about taking a look at our models?", irLoja: "Go to the shop",
    cada: "each", diminuir: "Decrease", aumentar: "Increase", remover: "Remove",
    continuarComprando: "← Continue shopping", continuar: "Continue",
    dadosT: "Your details", voltarCarrinho: "← Back to cart",
    dNome: "Full name", dCep: "ZIP / Postal code", dEnd: "Address", dEndPh: "Street, number, apt",
    dCid: "City", dUf: "State", dUfPh: "CA", irPagamento: "Continue to payment",
    pagT: "Payment", voltarDados: "← Back to details", entregaPara: "Ship to", cepCurto: "ZIP",
    stripeT: "Secure payment with Stripe", stripeP: "You'll be redirected to a secure payment page (card and more).",
    comoPagT: "How payment works", comoPagP: "When you place the order it's saved, and we'll contact you on WhatsApp to arrange payment. Online payment is coming soon.",
    finalizar: (v) => `Place order · ${v}`,
    enviandoPedido: "Sending order…", redirecionando: "Going to secure checkout…",
    pagoT: (n) => `Payment approved! Order #${n}`,
    pagoP: (nome) => `Thank you${nome ? ", " + nome : ""}! You will get the receipt by email. We will prepare your order and let you know on WhatsApp when it ships.`,
    pagCancelado: "Payment canceled — your cart is still saved.",
    erroEstoque: (nome) => `Not enough stock for ${nome}`, erroIndisp: "A product in your cart is no longer available", erroPedido: "Couldn't place the order",
    pedidoRecebido: (n) => `Order #${n} received!`,
    obrigado: (nome) => `Thank you, ${nome}! We'll contact you on WhatsApp to arrange payment and delivery.`,
    falarWhats: "Chat on WhatsApp", voltarLoja: "Back to the shop",
    msgPedido: (n, total) => `Hi! I just placed order #${n} on the website (total ${total}).`,

    enviadoT: "Request sent!", prontoT: "Request ready to send!",
    recebemos: "We received your request and will contact you on WhatsApp with a quote. ",
    dicaWhats: "You can also send the reference images on WhatsApp.",
    dicaInstaSalvo: "To speed things up, copy the summary and send it on Instagram.",
    dicaInsta: "Copy the summary below and send it to us on Instagram.",
    abrirWhats: "Open WhatsApp", copiar: "Copy summary", abrirInsta: "Open Instagram", voltarInicio: "Back to home", copiado: "Copied ✓",

    carrinhoAtualizado: "Your cart was updated with current stock",
    soTemos: (n) => `Only ${n} in stock`, esgotadoToast: "Sold out", adicionado: "Added to cart ✓",
    max5: "Send at most 5 files",
    arquivoRuim: (n) => `"${n}" can't be uploaded (format or larger than 20 MB)`,
    enviando: "Sending…", enviandoArq: (i, n) => `Uploading file ${i}/${n}…`,
    falharam: (l) => `Couldn't upload: ${l}. Please send them on WhatsApp.`,
    msgPers: (d, tipo, prazo, refs) =>
`Hi! I'd like a custom order:
• Type: ${tipo}
• Idea: ${d.ideia}
• Size: ${d.tamanho || "—"}
• Color(s): ${d.cor || "—"}
• Quantity: ${d.quantidade}
• Needed by: ${prazo || "—"}
• References: ${refs || "—"}
Name: ${d.nome}
WhatsApp: ${d.whats}
Email: ${d.email || "—"}`
  }
};
