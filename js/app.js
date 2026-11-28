(function () {
  const C = window.CONFIG;
  let P = [];                 // produtos ativos, vindos do Supabase
  let estado = "carregando";  // carregando | ok | erro
  const app = document.getElementById("app");
  const brl = (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  document.getElementById("link-insta").href = C.instagram;

  // ---------- Ícones (usados quando o produto não tem foto) ----------
  const ICONES = {
    cup: '<path d="M6 4h12l-1.5 16h-9z"/><path d="M6.5 9h11"/>',
    mug: '<path d="M4 5h12v11a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M16 8h2a3 3 0 0 1 0 6h-2"/>',
    bottle: '<path d="M10 2h4v4l2 3v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3z"/><path d="M8 13h8"/>',
    shot: '<path d="M7 6h10l-1.5 13h-7z"/><path d="M7.6 11h8.8"/>',
    plant: '<path d="M7 14h10l-1.5 7h-7z"/><path d="M12 14V8"/><path d="M12 9c0-3 2-5 5-5 0 3-2 5-5 5z"/><path d="M12 11c0-2.5-1.7-4-4-4 0 2.5 1.7 4 4 4z"/>',
    spider: '<circle cx="12" cy="13" r="3.5"/><circle cx="12" cy="8" r="2"/><path d="M8.5 12 4 9M8.5 14 3 14M9 16l-4 4M15.5 12 20 9M15.5 14 21 14M15 16l4 4"/>',
    jar: '<rect x="6" y="7" width="12" height="14" rx="2"/><path d="M7 4h10v3H7z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3M14 9l2 2"/>',
    cubo: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>'
  };
  const icone = (n, w = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONES[n] || ICONES.cubo}</svg>`;
  const visual = (p) => p.imgs.length ? `<img src="${esc(p.imgs[0])}" alt="${esc(p.nome)}" loading="lazy">` : icone("cubo");

  // ---------- Produtos (Supabase) ----------
  async function carregarProdutos() {
    if (!window.sb) { estado = "erro"; return; }
    const { data, error } = await window.sb
      .from("products")
      .select("id, name, description, price, category, stock, colors, product_images(path, position)")
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) { console.error(error); estado = "erro"; return; }
    P = data.map((r) => ({
      id: r.id,
      nome: r.name,
      descricao: r.description,
      preco: Number(r.price),
      categoria: r.category,
      estoque: r.stock,
      cores: r.colors && r.colors.length ? r.colors : [],
      imgs: (r.product_images || []).sort((a, b) => a.position - b.position).map((i) => window.urlImagem(i.path))
    }));
    estado = "ok";
    // Ajusta o carrinho ao que existe de verdade (removidos, esgotados, estoque)
    const antes = JSON.stringify(carrinho);
    carrinho = carrinho.filter((i) => {
      const p = P.find((x) => x.id === i.id);
      if (!p || p.estoque < 1) return false;
      i.qtd = Math.min(i.qtd, p.estoque);
      return true;
    });
    if (JSON.stringify(carrinho) !== antes) { salvar(); toast("Seu carrinho foi atualizado com o estoque atual"); }
  }
  const qtdNoCarrinho = (id) => carrinho.filter((i) => i.id === id).reduce((s, i) => s + i.qtd, 0);

  const blocoEstado = () => estado === "carregando"
    ? `<div class="vazio"><h2>Carregando produtos…</h2><p>Só um instante.</p></div>`
    : `<div class="vazio"><h2>Não foi possível carregar os produtos</h2><p>Verifique sua conexão e tente de novo.</p><button class="btn btn-prim" id="recarregar">Tentar novamente</button></div>`;

  // ---------- Carrinho (salvo no navegador) ----------
  const CHAVE = "fd3d_carrinho";
  let carrinho = [];
  try { carrinho = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { carrinho = []; }
  let cliente = {};
  try { cliente = JSON.parse(localStorage.getItem("fd3d_cliente")) || {}; } catch (e) {}

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(carrinho)); } catch (e) {}
    atualizarContador();
  }
  function atualizarContador(pular) {
    const el = document.getElementById("contador");
    el.textContent = carrinho.reduce((s, i) => s + i.qtd, 0);
    if (pular) { el.classList.remove("pulo"); void el.offsetWidth; el.classList.add("pulo"); }
  }
  function adicionar(id, cor) {
    const p = P.find((x) => x.id === id);
    if (!p) return;
    if (qtdNoCarrinho(id) >= p.estoque) { toast(p.estoque ? `Só temos ${p.estoque} em estoque` : "Produto esgotado"); return; }
    const ex = carrinho.find((i) => i.id === id && i.cor === cor);
    if (ex) ex.qtd++; else carrinho.push({ id, cor, qtd: 1 });
    salvar(); atualizarContador(true);
    registrar("add_to_cart", "/loja", id);
    toast("Adicionado ao carrinho ✓");
  }
  function totais() {
    const subtotal = carrinho.reduce((s, i) => { const p = P.find((x) => x.id === i.id); return s + (p ? p.preco * i.qtd : 0); }, 0);
    const frete = subtotal === 0 || subtotal >= C.frete.gratis_acima ? 0 : C.frete.valor;
    return { subtotal, frete, total: subtotal + frete };
  }

  let tt;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("mostra");
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove("mostra"), 2200);
  }

  // ---------- Páginas ----------
  function inicio() {
    return `
    <section class="hero">
      <div class="grade"></div>
      <span class="selo">Impressão 3D sob medida</span>
      <h1>Tire sua ideia do papel e <span>imprima em 3D</span></h1>
      <p>Compre um dos nossos modelos prontos ou peça uma peça exclusiva, criada do zero pra você.</p>
      <div class="escolhas">
        <a href="#personalizado" class="escolha">
          <div class="ico">${icone("cubo", 1.8)}</div>
          <h2>Criar um modelo personalizado</h2>
          <p>Tem uma ideia, um desenho ou uma foto? Conta pra gente o que você precisa e entramos em contato com orçamento.</p>
          <span class="seta">Fazer pedido →</span>
        </a>
        <a href="#loja" class="escolha alt">
          <div class="ico">${icone("cup", 1.8)}</div>
          <h2>Comprar modelos prontos</h2>
          <p>Escolha entre os modelos que já temos, coloque no carrinho e finalize sua compra.</p>
          <span class="seta">Ver a loja →</span>
        </a>
      </div>
    </section>
    <section class="secao">
      <h2 class="titulo-secao">Como funciona o personalizado</h2>
      <p class="sub">Do primeiro contato até a peça pronta na sua mão.</p>
      <div class="passos">
        <div class="passo"><div class="n">01</div><h3>Você descreve</h3><p>Conte a ideia, tamanho, cor e mande referências.</p></div>
        <div class="passo"><div class="n">02</div><h3>A gente modela</h3><p>Criamos o modelo 3D e mandamos o orçamento.</p></div>
        <div class="passo"><div class="n">03</div><h3>Imprimimos</h3><p>Com sua aprovação, a peça vai pra impressora.</p></div>
        <div class="passo"><div class="n">04</div><h3>Entregamos</h3><p>Enviamos pra sua casa ou você retira.</p></div>
      </div>
    </section>
    <section class="secao">
      <h2 class="titulo-secao">Destaques da loja</h2>
      <p class="sub">Alguns dos modelos prontos para comprar agora.</p>
      ${estado !== "ok" ? blocoEstado() : P.length ? `<div class="grade-produtos">${P.slice(0, 4).map(cardProduto).join("")}</div>` : `<div class="vazio"><h2>Novos modelos em breve</h2><p>Enquanto isso, peça o seu personalizado.</p><a href="#personalizado" class="btn btn-prim">Pedir personalizado</a></div>`}
      <div style="text-align:center;margin-top:32px"><a href="#loja" class="btn btn-sec">Ver todos os modelos</a></div>
    </section>`;
  }

  function cardProduto(p) {
    return `
    <article class="produto">
      <div class="foto" data-galeria="${p.id}" data-i="0">${visual(p)}
        ${p.imgs.length > 1 ? `<button class="gal ant" data-gal="-1" aria-label="Foto anterior">‹</button><button class="gal prox" data-gal="1" aria-label="Próxima foto">›</button><span class="gal-n">1/${p.imgs.length}</span>` : ""}
        ${p.estoque < 1 ? `<span class="esgotado">Esgotado</span>` : ""}
      </div>
      <div class="info">
        <span class="cat">${esc(p.categoria)}</span>
        <h3>${esc(p.nome)}</h3>
        <p class="desc">${esc(p.descricao)}</p>
        <div class="preco">${brl(p.preco)}</div>
        ${p.cores.length > 1 ? `<select aria-label="Cor" data-cor="${p.id}">${p.cores.map((c) => `<option>${esc(c)}</option>`).join("")}</select>` : ""}
        <button class="btn btn-prim" data-add="${p.id}" ${p.estoque < 1 ? "disabled" : ""}>${p.estoque < 1 ? "Esgotado" : "Adicionar ao carrinho"}</button>
      </div>
    </article>`;
  }

  let filtro = "Todos";
  function loja() {
    if (estado !== "ok") return `<section class="secao"><h1 class="titulo-secao">Loja</h1><p class="sub">Modelos prontos, impressos com cuidado.</p>${blocoEstado()}</section>`;
    const cats = ["Todos", ...new Set(P.map((p) => p.categoria))];
    const lista = filtro === "Todos" ? P : P.filter((p) => p.categoria === filtro);
    return `
    <section class="secao">
      <h1 class="titulo-secao">Loja</h1>
      <p class="sub">Modelos prontos, impressos com cuidado. Escolha a cor e adicione ao carrinho.</p>
      <div class="filtros">${cats.map((c) => `<button class="chip ${c === filtro ? "ativo" : ""}" data-filtro="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      ${lista.length ? `<div class="grade-produtos">${lista.map(cardProduto).join("")}</div>` : `<div class="vazio"><h2>Novos modelos em breve</h2><p>Ainda não há produtos aqui.</p></div>`}
      <div class="caixa-stripe" style="margin-top:40px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
        <div><h3>Não achou o que queria?</h3><p>A gente cria do zero pra você.</p></div>
        <a href="#personalizado" class="btn btn-sec">Pedir personalizado</a>
      </div>
    </section>`;
  }

  function personalizado() {
    const tipos = ["Copo / Caneca", "Decoração", "Chaveiro", "Miniatura / Figura", "Peça técnica", "Outro"];
    return `
    <section class="secao">
      <div class="layout-pers">
        <div class="lado-info">
          <h1 class="titulo-secao">Pedido personalizado</h1>
          <p class="sub">Preencha o formulário e entraremos em contato com o orçamento e o prazo do seu modelo.</p>
          <ul>
            <li><span class="check">✓</span><div><b>Orçamento sem compromisso</b>Você só paga se aprovar.</div></li>
            <li><span class="check">✓</span><div><b>Modelagem do zero</b>Criamos o arquivo 3D a partir da sua ideia.</div></li>
            <li><span class="check">✓</span><div><b>Várias cores e materiais</b>PLA, PETG e acabamentos diferentes.</div></li>
          </ul>
        </div>
        <form class="form" id="form-pers" novalidate>
          <div class="campo">
            <label>O que você quer criar?</label>
            <div class="tipos">${tipos.map((t, i) => `<label class="tipo"><input type="radio" name="tipo" value="${t}" ${i === 0 ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
          </div>
          <div class="campo">
            <label for="ideia">Descreva sua ideia</label>
            <textarea id="ideia" name="ideia" required placeholder="Ex: Quero um copo com o escudo do meu time e meu nome em relevo..."></textarea>
          </div>
          <div class="duas">
            <div class="campo"><label for="tamanho">Tamanho aproximado <small>(opcional)</small></label><input id="tamanho" name="tamanho" placeholder="Ex: 10 cm de altura"></div>
            <div class="campo"><label for="cor">Cor(es) <small>(opcional)</small></label><input id="cor" name="cor" placeholder="Ex: preto e dourado"></div>
          </div>
          <div class="duas">
            <div class="campo"><label for="quantidade">Quantidade</label><input id="quantidade" name="quantidade" type="number" min="1" value="1"></div>
            <div class="campo"><label for="prazo">Pra quando precisa? <small>(opcional)</small></label><input id="prazo" name="prazo" type="date"></div>
          </div>
          <div class="campo"><label for="ref">Imagens ou arquivos 3D de referência <small>(opcional — até 5 arquivos, 20 MB cada: JPG, PNG, WEBP, STL, OBJ, 3MF)</small></label><input id="ref" name="ref" type="file" accept="image/jpeg,image/png,image/webp,image/gif,.stl,.obj,.3mf" multiple></div>
          <div class="duas">
            <div class="campo"><label for="nome">Seu nome</label><input id="nome" name="nome" required autocomplete="name"></div>
            <div class="campo"><label for="whats">WhatsApp</label><input id="whats" name="whats" required type="tel" autocomplete="tel" placeholder="(11) 99999-9999"></div>
          </div>
          <div class="campo"><label for="email">E-mail <small>(opcional)</small></label><input id="email" name="email" type="email" autocomplete="email"></div>
          <button class="btn btn-prim btn-full" type="submit">Enviar pedido</button>
        </form>
      </div>
    </section>`;
  }

  function etapas(atual) {
    const nomes = ["Carrinho", "Seus dados", "Pagamento"];
    return `<div class="etapas">${nomes.map((n, i) => `<div class="etapa ${i === atual ? "ativa" : i < atual ? "feita" : ""}"><span class="b">${i < atual ? "✓" : i + 1}</span>${n}</div>`).join("")}</div>`;
  }

  function resumo(botao) {
    const t = totais();
    const falta = C.frete.gratis_acima - t.subtotal;
    return `
    <aside class="resumo">
      <h3>Resumo</h3>
      <div class="linha-res"><span>Subtotal</span><span>${brl(t.subtotal)}</span></div>
      <div class="linha-res"><span>Frete</span><span>${t.frete === 0 ? "Grátis" : brl(t.frete)}</span></div>
      ${falta > 0 ? `<div class="aviso-frete">Faltam ${brl(falta)} para frete grátis</div>` : ""}
      <div class="linha-res total"><span>Total</span><span>${brl(t.total)}</span></div>
      ${botao || ""}
    </aside>`;
  }

  function paginaCarrinho() {
    if (estado !== "ok") return `<section class="secao"><h1 class="titulo-secao">Carrinho</h1>${etapas(0)}${blocoEstado()}</section>`;
    if (!carrinho.length) return `
      <section class="secao">${etapas(0)}
        <div class="vazio"><h2>Seu carrinho está vazio</h2><p>Que tal dar uma olhada nos nossos modelos?</p><a href="#loja" class="btn btn-prim">Ir para a loja</a></div>
      </section>`;
    const itens = carrinho.map((i, idx) => {
      const p = P.find((x) => x.id === i.id); if (!p) return "";
      return `
      <div class="item">
        <div class="mini">${visual(p)}</div>
        <div><h3>${esc(p.nome)}</h3><div class="var">Cor: ${esc(i.cor)} · ${brl(p.preco)} cada</div>
          <div class="qtd"><button data-menos="${idx}" aria-label="Diminuir">−</button><span>${i.qtd}</span><button data-mais="${idx}" aria-label="Aumentar">+</button></div>
        </div>
        <div class="dir"><span class="valor">${brl(p.preco * i.qtd)}</span><button class="remover" data-remover="${idx}">Remover</button></div>
      </div>`;
    }).join("");
    return `
    <section class="secao">
      <h1 class="titulo-secao">Carrinho</h1>
      ${etapas(0)}
      <div class="layout-carrinho">
        <div class="itens">${itens}<a href="#loja" class="voltar">← Continuar comprando</a></div>
        ${resumo('<a href="#dados" class="btn btn-prim btn-full">Continuar</a>')}
      </div>
    </section>`;
  }

  function paginaDados() {
    if (!carrinho.length) { location.hash = "#carrinho"; return ""; }
    const v = (k) => esc(cliente[k] || "");
    return `
    <section class="secao">
      <h1 class="titulo-secao">Seus dados</h1>
      ${etapas(1)}
      <div class="layout-carrinho">
        <form class="form" id="form-dados">
          <a href="#carrinho" class="voltar">← Voltar ao carrinho</a>
          <div class="duas">
            <div class="campo"><label for="d-nome">Nome completo</label><input id="d-nome" name="nome" required autocomplete="name" value="${v("nome")}"></div>
            <div class="campo"><label for="d-email">E-mail</label><input id="d-email" name="email" type="email" required autocomplete="email" value="${v("email")}"></div>
          </div>
          <div class="duas">
            <div class="campo"><label for="d-tel">WhatsApp</label><input id="d-tel" name="tel" type="tel" required autocomplete="tel" value="${v("tel")}"></div>
            <div class="campo"><label for="d-cep">CEP</label><input id="d-cep" name="cep" required autocomplete="postal-code" inputmode="numeric" value="${v("cep")}"></div>
          </div>
          <div class="campo"><label for="d-end">Endereço</label><input id="d-end" name="endereco" required autocomplete="street-address" placeholder="Rua, número, complemento" value="${v("endereco")}"></div>
          <div class="duas">
            <div class="campo"><label for="d-cid">Cidade</label><input id="d-cid" name="cidade" required autocomplete="address-level2" value="${v("cidade")}"></div>
            <div class="campo"><label for="d-uf">Estado</label><input id="d-uf" name="uf" required autocomplete="address-level1" maxlength="2" placeholder="SP" value="${v("uf")}"></div>
          </div>
          <button class="btn btn-prim btn-full" type="submit">Ir para o pagamento</button>
        </form>
        ${resumo()}
      </div>
    </section>`;
  }

  function paginaPagamento() {
    if (!carrinho.length) { location.hash = "#carrinho"; return ""; }
    if (!cliente.nome) { location.hash = "#dados"; return ""; }
    const pronto = C.stripe.publishableKey && C.stripe.checkoutEndpoint;
    return `
    <section class="secao">
      <h1 class="titulo-secao">Pagamento</h1>
      ${etapas(2)}
      <div class="layout-carrinho">
        <div class="form">
          <a href="#dados" class="voltar">← Voltar aos dados</a>
          <div>
            <h3>Entrega para</h3>
            <p style="color:var(--txt2)">${esc(cliente.nome)} · ${esc(cliente.email)}<br>${esc(cliente.endereco)} — ${esc(cliente.cidade)}/${esc(cliente.uf)} · CEP ${esc(cliente.cep)}</p>
          </div>
          <div class="caixa-stripe">
            <h3>${pronto ? "Pagamento seguro com Stripe" : "Como funciona o pagamento"}</h3>
            <p>${pronto ? "Você será redirecionado para a página segura de pagamento (cartão, Pix e outros)." : "Ao finalizar, seu pedido fica registrado e entramos em contato pelo WhatsApp para combinar o pagamento. O pagamento online chega em breve."}</p>
          </div>
          <button class="btn btn-prim btn-full" id="pagar">Finalizar pedido · ${brl(totais().total)}</button>
        </div>
        ${resumo()}
      </div>
    </section>`;
  }

  // ---------- Finalizar pedido ----------
  // O pedido é criado pela função create_order no Supabase, que calcula preços,
  // frete e confere estoque no banco. Stripe (próxima etapa) entra depois disso.
  async function pagar(btn) {
    btn.disabled = true; btn.textContent = "Enviando pedido…";
    const itens = carrinho.map((i) => ({ id: i.id, cor: i.cor, qtd: i.qtd }));
    const { data, error } = await window.sb.rpc("create_order", { p_items: itens, p_customer: cliente });
    if (error) {
      btn.disabled = false; btn.textContent = "Tentar novamente";
      toast(/estoque|indispon/i.test(error.message) ? error.message : "Não foi possível finalizar o pedido");
      carregarProdutos().then(() => {});
      return;
    }
    if (C.stripe.publishableKey && C.stripe.checkoutEndpoint) {
      // Próxima etapa: o backend cria a Checkout Session a partir do pedido salvo.
      try {
        const r = await fetch(C.stripe.checkoutEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pedido: data.id }) });
        const s = await r.json();
        if (s.url) { carrinho = []; salvar(); location.href = s.url; return; }
      } catch (e) { /* cai no fluxo sem pagamento online */ }
    }
    carrinho = []; salvar();
    const msg = `Olá! Acabei de fazer o pedido #${data.numero} no site (total ${brl(Number(data.total))}).`;
    app.innerHTML = `
    <section class="secao sucesso">
      <div class="ok">✓</div>
      <h1 class="titulo-secao">Pedido #${esc(data.numero)} recebido!</h1>
      <p class="sub" style="margin:0 auto 24px">Obrigado, ${esc(cliente.nome.split(" ")[0])}! Vamos entrar em contato pelo WhatsApp para combinar o pagamento e a entrega.</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        ${C.whatsapp ? `<a class="btn btn-prim" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}">Falar no WhatsApp</a>` : ""}
        <a href="#loja" class="btn btn-sec">Voltar à loja</a>
      </div>
    </section>`;
    window.scrollTo(0, 0);
  }

  // ---------- Visitas (estatísticas do painel) ----------
  let visitante;
  try { visitante = localStorage.getItem("fd3d_vid"); if (!visitante) { visitante = crypto.randomUUID(); localStorage.setItem("fd3d_vid", visitante); } }
  catch (e) { visitante = crypto.randomUUID(); }
  function registrar(event, path, productId) {
    if (!window.sb) return;
    window.sb.from("page_views").insert({
      session_id: visitante, event, path: String(path).slice(0, 200), product_id: productId || null,
      referrer: event === "pageview" && document.referrer ? document.referrer.slice(0, 500) : null
    }).then(() => {});
  }

  function sucessoPers(texto, salvo) {
    const temWhats = !!C.whatsapp;
    app.innerHTML = `
    <section class="secao sucesso">
      <div class="ok">✓</div>
      <h1 class="titulo-secao">${salvo ? "Pedido enviado!" : "Pedido pronto pra enviar!"}</h1>
      <p class="sub" style="margin:0 auto">${salvo ? "Recebemos seu pedido e vamos entrar em contato pelo WhatsApp com o orçamento. " : ""}${temWhats ? "Se quiser, mande também as imagens de referência pelo WhatsApp." : salvo ? "Se quiser adiantar, copie o resumo e mande pelo Instagram." : "Copie o resumo abaixo e envie pelo nosso Instagram."}</p>
      <pre>${esc(texto)}</pre>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        ${temWhats ? `<a class="btn btn-prim" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}">Abrir WhatsApp</a>` : `<button class="btn btn-prim" id="copiar">Copiar resumo</button><a class="btn btn-sec" target="_blank" rel="noopener" href="${C.instagram}">Abrir Instagram</a>`}
        <a href="#inicio" class="btn btn-sec">Voltar ao início</a>
      </div>
    </section>`;
    const cp = document.getElementById("copiar");
    if (cp) cp.onclick = () => navigator.clipboard.writeText(texto).then(() => toast("Copiado ✓"));
    window.scrollTo(0, 0);
  }

  // ---------- Roteador ----------
  const ROTAS = { inicio, loja, personalizado, carrinho: paginaCarrinho, dados: paginaDados, pagamento: paginaPagamento };
  function render() {
    const r = (location.hash.slice(1) || "inicio");
    const fn = ROTAS[r] || inicio;
    const html = fn();
    if (html) app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  // ---------- Eventos ----------
  app.addEventListener("click", (e) => {
    const t = e.target.closest("button, [data-filtro]");
    if (!t) return;
    if (t.dataset.add) {
      const sel = app.querySelector(`select[data-cor="${t.dataset.add}"]`);
      const p = P.find((x) => x.id === t.dataset.add);
      adicionar(p.id, sel ? sel.value : p.cores[0]);
    } else if (t.dataset.filtro) {
      filtro = t.dataset.filtro; app.innerHTML = loja();
    } else if (t.dataset.gal) {
      const box = t.closest("[data-galeria]");
      const p = P.find((x) => x.id === box.dataset.galeria);
      const i = (+box.dataset.i + +t.dataset.gal + p.imgs.length) % p.imgs.length;
      box.dataset.i = i;
      box.querySelector("img").src = p.imgs[i];
      box.querySelector(".gal-n").textContent = `${i + 1}/${p.imgs.length}`;
    } else if (t.id === "recarregar") {
      estado = "carregando"; render(); carregarProdutos().then(render);
    } else if (t.dataset.mais) {
      const it = carrinho[+t.dataset.mais];
      const p = P.find((x) => x.id === it.id);
      if (p && qtdNoCarrinho(it.id) >= p.estoque) { toast(`Só temos ${p.estoque} em estoque`); return; }
      it.qtd++; salvar(); app.innerHTML = paginaCarrinho();
    } else if (t.dataset.menos) {
      const i = carrinho[+t.dataset.menos]; i.qtd--; if (i.qtd < 1) carrinho.splice(+t.dataset.menos, 1); salvar(); app.innerHTML = paginaCarrinho();
    } else if (t.dataset.remover) {
      carrinho.splice(+t.dataset.remover, 1); salvar(); app.innerHTML = paginaCarrinho();
    } else if (t.id === "pagar") {
      pagar(t);
    }
  });

  app.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const d = Object.fromEntries(new FormData(f));
    if (f.id === "form-dados") {
      delete d.ref;
      cliente = d;
      try { localStorage.setItem("fd3d_cliente", JSON.stringify(cliente)); } catch (err) {}
      location.hash = "#pagamento";
    } else if (f.id === "form-pers") {
      const lista = [...f.ref.files];
      const EXT_OK = /\.(jpe?g|png|webp|gif|stl|obj|3mf)$/i;
      if (lista.length > 5) { toast("Envie no máximo 5 arquivos"); return; }
      const ruim = lista.find((x) => !EXT_OK.test(x.name) || x.size > 20 * 1024 * 1024);
      if (ruim) { toast(`"${ruim.name}" não pode ser enviado (formato ou maior que 20 MB)`); return; }
      const arquivos = lista.map((x) => x.name);
      const texto =
`Olá! Quero um pedido personalizado:
• Tipo: ${d.tipo}
• Ideia: ${d.ideia}
• Tamanho: ${d.tamanho || "—"}
• Cor(es): ${d.cor || "—"}
• Quantidade: ${d.quantidade}
• Prazo: ${d.prazo ? new Date(d.prazo + "T12:00").toLocaleDateString("pt-BR") : "—"}
• Referências: ${arquivos.length ? arquivos.join(", ") : "—"}
Nome: ${d.nome}
WhatsApp: ${d.whats}
E-mail: ${d.email || "—"}`;
      const btn = f.querySelector("button[type=submit]");
      btn.disabled = true; btn.textContent = "Enviando…";
      (async () => {
        // 1) envia os arquivos de referência (bucket privado: só o admin consegue ver)
        const pasta = `pedidos/${crypto.randomUUID()}`;
        const caminhos = [], falharam = [];
        for (let i = 0; i < lista.length; i++) {
          const arq = lista[i];
          btn.textContent = `Enviando arquivo ${i + 1}/${lista.length}…`;
          const ext = arq.name.split(".").pop().toLowerCase();
          const path = `${pasta}/${i + 1}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
          const { error } = await window.sb.storage.from("custom-refs")
            .upload(path, arq, { contentType: /^image\/(jpeg|png|webp|gif)$/.test(arq.type) ? arq.type : "application/octet-stream" });
          if (error) { console.error(error); falharam.push(arq.name); } else caminhos.push(path);
        }
        // 2) salva o pedido
        btn.textContent = "Enviando pedido…";
        const { error } = await window.sb.from("custom_requests").insert({
          kind: d.tipo, description: d.ideia.slice(0, 3000), size: d.tamanho || null, colors: d.cor || null,
          quantity: Math.max(1, parseInt(d.quantidade, 10) || 1), deadline: d.prazo || null,
          name: d.nome, phone: d.whats, email: d.email || null,
          files: arquivos.join(", ").slice(0, 500) || null, ref_paths: caminhos
        });
        if (error) console.error(error);
        if (falharam.length) toast(`Não deu para enviar: ${falharam.join(", ")}. Mande pelo WhatsApp.`);
        if (C.whatsapp) window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`, "_blank");
        sucessoPers(texto, !error);
      })();
    }
  });

  const rotaAtual = () => location.hash.slice(1) || "inicio";
  window.addEventListener("hashchange", () => { render(); registrar("pageview", "/" + rotaAtual()); });
  atualizarContador();
  render();
  registrar("pageview", "/" + rotaAtual());
  // Quando os produtos chegam, redesenha só as páginas que usam produtos
  // (não apaga o que a pessoa já digitou no formulário personalizado).
  carregarProdutos().then(() => {
    const r = location.hash.slice(1) || "inicio";
    if (["inicio", "loja", "carrinho", "dados", "pagamento"].includes(r)) {
      const y = window.scrollY; render(); window.scrollTo(0, y);
    }
  });
})();
