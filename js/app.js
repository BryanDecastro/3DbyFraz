(function () {
  const C = window.CONFIG;
  let P = [];                 // produtos ativos, vindos do Supabase
  let estado = "carregando";  // carregando | ok | erro
  const app = document.getElementById("app");
  const brl = (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Idioma (pt / en) ----------
  let lang;
  try { lang = localStorage.getItem("fd3d_lang"); } catch (e) {}
  if (!["pt", "en"].includes(lang)) lang = (navigator.language || "").toLowerCase().startsWith("pt") ? "pt" : "en";
  const t = (k, ...a) => { const v = window.TEXTOS[lang][k] ?? window.TEXTOS.pt[k]; return typeof v === "function" ? v(...a) : v; };
  const dataLocal = (iso) => new Date(iso + "T12:00").toLocaleDateString(lang === "pt" ? "pt-BR" : "en-US");
  const instaUser = "@" + (C.instagram.replace(/\/+$/, "").split("/").pop() || "");

  function aplicarTextosFixos() {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    document.title = t("docTitle");
    document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll("[data-t-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.tAria)); });
    document.querySelectorAll("[data-lang]").forEach((b) => {
      const on = b.dataset.lang === lang;
      b.classList.toggle("ativo", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }
  document.querySelectorAll(".link-insta").forEach((a) => { a.href = C.instagram; });
  document.getElementById("idioma").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b || b.dataset.lang === lang) return;
    lang = b.dataset.lang;
    try { localStorage.setItem("fd3d_lang", lang); } catch (err) {}
    aplicarTextosFixos();
    const y = window.scrollY; render(); window.scrollTo(0, y);
  });

  // ---------- Ícones ----------
  const ICONES = {
    cup: '<path d="M6 4h12l-1.5 16h-9z"/><path d="M6.5 9h11"/>',
    cubo: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
    insta: '<rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/>'
  };
  const icone = (n, w = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n] || ICONES.cubo}</svg>`;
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
    if (JSON.stringify(carrinho) !== antes) { salvar(); toast(t("carrinhoAtualizado")); }
  }
  const qtdNoCarrinho = (id) => carrinho.filter((i) => i.id === id).reduce((s, i) => s + i.qtd, 0);

  const blocoEstado = () => estado === "carregando"
    ? `<div class="vazio"><h2>${t("carregandoT")}</h2><p>${t("carregandoP")}</p></div>`
    : `<div class="vazio"><h2>${t("erroT")}</h2><p>${t("erroP")}</p><button class="btn btn-prim" id="recarregar">${t("tentar")}</button></div>`;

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
    if (qtdNoCarrinho(id) >= p.estoque) { toast(p.estoque ? t("soTemos", p.estoque) : t("esgotadoToast")); return; }
    const ex = carrinho.find((i) => i.id === id && i.cor === cor);
    if (ex) ex.qtd++; else carrinho.push({ id, cor, qtd: 1 });
    salvar(); atualizarContador(true);
    registrar("add_to_cart", "/loja", id);
    toast(t("adicionado"));
  }
  function totais() {
    const subtotal = carrinho.reduce((s, i) => { const p = P.find((x) => x.id === i.id); return s + (p ? p.preco * i.qtd : 0); }, 0);
    const frete = subtotal === 0 || subtotal >= C.frete.gratis_acima ? 0 : C.frete.valor;
    return { subtotal, frete, total: subtotal + frete };
  }

  let tt;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("mostra");
    clearTimeout(tt); tt = setTimeout(() => el.classList.remove("mostra"), 2600);
  }

  // ---------- Chamada para o Instagram ----------
  const blocoInstagram = () => `
    <section class="secao">
      <div class="insta-cta">
        <div class="insta-ico">${icone("insta", 1.8)}</div>
        <div class="insta-txt">
          <span class="insta-user">${esc(instaUser)}</span>
          <h2>${t("instaT")}</h2>
          <p>${t("instaP")}</p>
        </div>
        <a class="btn insta-btn" href="${esc(C.instagram)}" target="_blank" rel="noopener">${icone("insta", 2)} ${t("instaBtn")}</a>
      </div>
    </section>`;

  // ---------- Páginas ----------
  function inicio() {
    return `
    <section class="hero">
      <div class="grade"></div>
      <span class="selo">${t("selo")}</span>
      <h1>${t("h1a")}<span>${t("h1b")}</span></h1>
      <p>${t("heroP")}</p>
      <div class="escolhas">
        <a href="#personalizado" class="escolha">
          <div class="ico">${icone("cubo", 1.8)}</div>
          <h2>${t("op1T")}</h2>
          <p>${t("op1P")}</p>
          <span class="seta">${t("op1S")}</span>
        </a>
        <a href="#loja" class="escolha alt">
          <div class="ico">${icone("cup", 1.8)}</div>
          <h2>${t("op2T")}</h2>
          <p>${t("op2P")}</p>
          <span class="seta">${t("op2S")}</span>
        </a>
      </div>
    </section>
    <section class="secao">
      <h2 class="titulo-secao">${t("comoT")}</h2>
      <p class="sub">${t("comoS")}</p>
      <div class="passos">${t("passos").map(([h, p], i) => `<div class="passo"><div class="n">0${i + 1}</div><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
    </section>
    <section class="secao">
      <h2 class="titulo-secao">${t("destT")}</h2>
      <p class="sub">${t("destS")}</p>
      ${estado !== "ok" ? blocoEstado() : P.length ? `<div class="grade-produtos">${P.slice(0, 4).map(cardProduto).join("")}</div>` : `<div class="vazio"><h2>${t("emBreveT")}</h2><p>${t("emBreveP")}</p><a href="#personalizado" class="btn btn-prim">${t("pedirPers")}</a></div>`}
      <div style="text-align:center;margin-top:32px"><a href="#loja" class="btn btn-sec">${t("verTodos")}</a></div>
    </section>
    ${blocoInstagram()}`;
  }

  function cardProduto(p) {
    return `
    <article class="produto">
      <div class="foto" data-galeria="${p.id}" data-i="0">${visual(p)}
        ${p.imgs.length > 1 ? `<button class="gal ant" data-gal="-1" aria-label="${t("fotoAnt")}">‹</button><button class="gal prox" data-gal="1" aria-label="${t("fotoProx")}">›</button><span class="gal-n">1/${p.imgs.length}</span>` : ""}
        ${p.estoque < 1 ? `<span class="esgotado">${t("esgotado")}</span>` : ""}
      </div>
      <div class="info">
        <span class="cat">${esc(p.categoria)}</span>
        <h3>${esc(p.nome)}</h3>
        <p class="desc">${esc(p.descricao)}</p>
        <div class="preco">${brl(p.preco)}</div>
        ${p.cores.length > 1 ? `<select aria-label="${t("cor")}" data-cor="${p.id}">${p.cores.map((c) => `<option>${esc(c)}</option>`).join("")}</select>` : ""}
        <button class="btn btn-prim" data-add="${p.id}" ${p.estoque < 1 ? "disabled" : ""}>${p.estoque < 1 ? t("esgotado") : t("addCarrinho")}</button>
      </div>
    </article>`;
  }

  const TODOS = "__todos__";
  let filtro = TODOS;
  function loja() {
    if (estado !== "ok") return `<section class="secao"><h1 class="titulo-secao">${t("lojaT")}</h1><p class="sub">${t("lojaS2")}</p>${blocoEstado()}</section>`;
    const cats = [TODOS, ...new Set(P.map((p) => p.categoria))];
    if (!cats.includes(filtro)) filtro = TODOS;
    const lista = filtro === TODOS ? P : P.filter((p) => p.categoria === filtro);
    return `
    <section class="secao">
      <h1 class="titulo-secao">${t("lojaT")}</h1>
      <p class="sub">${t("lojaS")}</p>
      <div class="filtros">${cats.map((c) => `<button class="chip ${c === filtro ? "ativo" : ""}" data-filtro="${esc(c)}">${c === TODOS ? t("todos") : esc(c)}</button>`).join("")}</div>
      ${lista.length ? `<div class="grade-produtos">${lista.map(cardProduto).join("")}</div>` : `<div class="vazio"><h2>${t("emBreveT")}</h2><p>${t("semProd")}</p></div>`}
      <div class="caixa-stripe" style="margin-top:40px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
        <div><h3>${t("naoAchouT")}</h3><p>${t("naoAchouP")}</p></div>
        <a href="#personalizado" class="btn btn-sec">${t("pedirPers")}</a>
      </div>
    </section>
    ${blocoInstagram()}`;
  }

  function personalizado() {
    const tipos = Object.entries(t("tipos"));
    return `
    <section class="secao">
      <div class="layout-pers">
        <div class="lado-info">
          <h1 class="titulo-secao">${t("persT")}</h1>
          <p class="sub">${t("persS")}</p>
          <ul>${t("beneficios").map(([b, p]) => `<li><span class="check">✓</span><div><b>${b}</b>${p}</div></li>`).join("")}</ul>
        </div>
        <form class="form" id="form-pers" novalidate>
          <div class="campo">
            <label>${t("fCriar")}</label>
            <div class="tipos">${tipos.map(([valor, rotulo], i) => `<label class="tipo"><input type="radio" name="tipo" value="${esc(valor)}" ${i === 0 ? "checked" : ""}><span>${esc(rotulo)}</span></label>`).join("")}</div>
          </div>
          <div class="campo">
            <label for="ideia">${t("fIdeia")}</label>
            <textarea id="ideia" name="ideia" required placeholder="${esc(t("fIdeiaPh"))}"></textarea>
          </div>
          <div class="duas">
            <div class="campo"><label for="tamanho">${t("fTam")} <small>${t("opcional")}</small></label><input id="tamanho" name="tamanho" placeholder="${esc(t("fTamPh"))}"></div>
            <div class="campo"><label for="cor">${t("fCor")} <small>${t("opcional")}</small></label><input id="cor" name="cor" placeholder="${esc(t("fCorPh"))}"></div>
          </div>
          <div class="duas">
            <div class="campo"><label for="quantidade">${t("fQtd")}</label><input id="quantidade" name="quantidade" type="number" min="1" value="1"></div>
            <div class="campo"><label for="prazo">${t("fPrazo")} <small>${t("opcional")}</small></label><input id="prazo" name="prazo" type="date"></div>
          </div>
          <div class="campo"><label for="ref">${t("fRef")} <small>${t("fRefDica")}</small></label><input id="ref" name="ref" type="file" accept="image/jpeg,image/png,image/webp,image/gif,.stl,.obj,.3mf" multiple></div>
          <div class="duas">
            <div class="campo"><label for="nome">${t("fNome")}</label><input id="nome" name="nome" required autocomplete="name"></div>
            <div class="campo"><label for="whats">WhatsApp</label><input id="whats" name="whats" required type="tel" autocomplete="tel" placeholder="${esc(t("fWhatsPh"))}"></div>
          </div>
          <div class="campo"><label for="email">E-mail <small>${t("opcional")}</small></label><input id="email" name="email" type="email" autocomplete="email"></div>
          <button class="btn btn-prim btn-full" type="submit">${t("fEnviar")}</button>
        </form>
      </div>
    </section>`;
  }

  function etapas(atual) {
    return `<div class="etapas">${t("etapas").map((n, i) => `<div class="etapa ${i === atual ? "ativa" : i < atual ? "feita" : ""}"><span class="b">${i < atual ? "✓" : i + 1}</span>${n}</div>`).join("")}</div>`;
  }

  function resumo(botao) {
    const tot = totais();
    const falta = C.frete.gratis_acima - tot.subtotal;
    return `
    <aside class="resumo">
      <h3>${t("resumo")}</h3>
      <div class="linha-res"><span>Subtotal</span><span>${brl(tot.subtotal)}</span></div>
      <div class="linha-res"><span>${t("frete")}</span><span>${tot.frete === 0 ? t("gratis") : brl(tot.frete)}</span></div>
      ${falta > 0 ? `<div class="aviso-frete">${t("faltam", brl(falta))}</div>` : ""}
      <div class="linha-res total"><span>Total</span><span>${brl(tot.total)}</span></div>
      ${botao || ""}
    </aside>`;
  }

  function paginaCarrinho() {
    if (estado !== "ok") return `<section class="secao"><h1 class="titulo-secao">${t("carrinhoT")}</h1>${etapas(0)}${blocoEstado()}</section>`;
    if (!carrinho.length) return `
      <section class="secao">${etapas(0)}
        <div class="vazio"><h2>${t("vazioT")}</h2><p>${t("vazioP")}</p><a href="#loja" class="btn btn-prim">${t("irLoja")}</a></div>
      </section>`;
    const itens = carrinho.map((i, idx) => {
      const p = P.find((x) => x.id === i.id); if (!p) return "";
      return `
      <div class="item">
        <div class="mini">${visual(p)}</div>
        <div><h3>${esc(p.nome)}</h3><div class="var">${i.cor ? `${t("cor")}: ${esc(i.cor)} · ` : ""}${brl(p.preco)} ${t("cada")}</div>
          <div class="qtd"><button data-menos="${idx}" aria-label="${t("diminuir")}">−</button><span>${i.qtd}</span><button data-mais="${idx}" aria-label="${t("aumentar")}">+</button></div>
        </div>
        <div class="dir"><span class="valor">${brl(p.preco * i.qtd)}</span><button class="remover" data-remover="${idx}">${t("remover")}</button></div>
      </div>`;
    }).join("");
    return `
    <section class="secao">
      <h1 class="titulo-secao">${t("carrinhoT")}</h1>
      ${etapas(0)}
      <div class="layout-carrinho">
        <div class="itens">${itens}<a href="#loja" class="voltar">${t("continuarComprando")}</a></div>
        ${resumo(`<a href="#dados" class="btn btn-prim btn-full">${t("continuar")}</a>`)}
      </div>
    </section>`;
  }

  function paginaDados() {
    if (!carrinho.length) { location.hash = "#carrinho"; return ""; }
    const v = (k) => esc(cliente[k] || "");
    return `
    <section class="secao">
      <h1 class="titulo-secao">${t("dadosT")}</h1>
      ${etapas(1)}
      <div class="layout-carrinho">
        <form class="form" id="form-dados">
          <a href="#carrinho" class="voltar">${t("voltarCarrinho")}</a>
          <div class="duas">
            <div class="campo"><label for="d-nome">${t("dNome")}</label><input id="d-nome" name="nome" required autocomplete="name" value="${v("nome")}"></div>
            <div class="campo"><label for="d-email">E-mail</label><input id="d-email" name="email" type="email" required autocomplete="email" value="${v("email")}"></div>
          </div>
          <div class="duas">
            <div class="campo"><label for="d-tel">WhatsApp</label><input id="d-tel" name="tel" type="tel" required autocomplete="tel" value="${v("tel")}"></div>
            <div class="campo"><label for="d-cep">${t("dCep")}</label><input id="d-cep" name="cep" required autocomplete="postal-code" value="${v("cep")}"></div>
          </div>
          <div class="campo"><label for="d-end">${t("dEnd")}</label><input id="d-end" name="endereco" required autocomplete="street-address" placeholder="${esc(t("dEndPh"))}" value="${v("endereco")}"></div>
          <div class="duas">
            <div class="campo"><label for="d-cid">${t("dCid")}</label><input id="d-cid" name="cidade" required autocomplete="address-level2" value="${v("cidade")}"></div>
            <div class="campo"><label for="d-uf">${t("dUf")}</label><input id="d-uf" name="uf" required autocomplete="address-level1" maxlength="2" placeholder="${esc(t("dUfPh"))}" value="${v("uf")}"></div>
          </div>
          <button class="btn btn-prim btn-full" type="submit">${t("irPagamento")}</button>
        </form>
        ${resumo()}
      </div>
    </section>`;
  }

  function paginaPagamento() {
    if (!carrinho.length) { location.hash = "#carrinho"; return ""; }
    if (!cliente.nome) { location.hash = "#dados"; return ""; }
    const pronto = !!C.stripe.ativo;
    return `
    <section class="secao">
      <h1 class="titulo-secao">${t("pagT")}</h1>
      ${etapas(2)}
      <div class="layout-carrinho">
        <div class="form">
          <a href="#dados" class="voltar">${t("voltarDados")}</a>
          <div>
            <h3>${t("entregaPara")}</h3>
            <p style="color:var(--txt2)">${esc(cliente.nome)} · ${esc(cliente.email)}<br>${esc(cliente.endereco)} — ${esc(cliente.cidade)}/${esc(cliente.uf)} · ${t("cepCurto")} ${esc(cliente.cep)}</p>
          </div>
          <div class="caixa-stripe">
            <h3>${pronto ? t("stripeT") : t("comoPagT")}</h3>
            <p>${pronto ? t("stripeP") : t("comoPagP")}</p>
          </div>
          <button class="btn btn-prim btn-full" id="pagar">${t("finalizar", brl(totais().total))}</button>
        </div>
        ${resumo()}
      </div>
    </section>`;
  }

  // ---------- Finalizar pedido ----------
  // O pedido é criado pela função create_order no Supabase, que calcula preços,
  // frete e confere estoque no banco. Stripe (próxima etapa) entra depois disso.
  async function pagar(btn) {
    btn.disabled = true; btn.textContent = t("enviandoPedido");
    const itens = carrinho.map((i) => ({ id: i.id, cor: i.cor, qtd: i.qtd }));
    const { data, error } = await window.sb.rpc("create_order", { p_items: itens, p_customer: cliente });
    if (error) {
      btn.disabled = false; btn.textContent = t("tentar");
      const m = error.message || "";
      toast(/estoque insuficiente para (.+)/i.test(m) ? t("erroEstoque", m.replace(/.*estoque insuficiente para /i, ""))
        : /indispon/i.test(m) ? t("erroIndisp") : t("erroPedido"));
      carregarProdutos().then(() => {});
      return;
    }
    if (C.stripe.ativo) {
      // A função criar-checkout (servidor) monta o pagamento com os valores do banco.
      btn.textContent = t("redirecionando");
      try {
        const { data: s, error: e2 } = await window.sb.functions.invoke("criar-checkout", {
          body: { pedido: data.id, origem: location.origin, lang }
        });
        if (!e2 && s && s.url) {
          try { localStorage.setItem("fd3d_ultimo_pedido", JSON.stringify({ numero: data.numero, nome: cliente.nome })); } catch (e) {}
          location.href = s.url; // o carrinho só é limpo quando o pagamento for aprovado
          return;
        }
        console.error(e2 || s);
      } catch (e) { console.error(e); }
      // Se o Stripe falhar, o pedido continua registrado e seguimos pelo WhatsApp
    }
    carrinho = []; salvar();
    const msg = t("msgPedido", data.numero, brl(Number(data.total)));
    app.innerHTML = `
    <section class="secao sucesso">
      <div class="ok">✓</div>
      <h1 class="titulo-secao">${t("pedidoRecebido", esc(data.numero))}</h1>
      <p class="sub" style="margin:0 auto 24px">${t("obrigado", esc(cliente.nome.split(" ")[0]))}</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        ${C.whatsapp ? `<a class="btn btn-prim" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}">${t("falarWhats")}</a>` : ""}
        <a href="#loja" class="btn btn-sec">${t("voltarLoja")}</a>
      </div>
    </section>
    ${blocoInstagram()}`;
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
      <h1 class="titulo-secao">${salvo ? t("enviadoT") : t("prontoT")}</h1>
      <p class="sub" style="margin:0 auto">${salvo ? t("recebemos") : ""}${temWhats ? t("dicaWhats") : salvo ? t("dicaInstaSalvo") : t("dicaInsta")}</p>
      <pre>${esc(texto)}</pre>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        ${temWhats ? `<a class="btn btn-prim" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}">${t("abrirWhats")}</a>` : `<button class="btn btn-prim" id="copiar">${t("copiar")}</button><a class="btn btn-sec" target="_blank" rel="noopener" href="${esc(C.instagram)}">${t("abrirInsta")}</a>`}
        <a href="#inicio" class="btn btn-sec">${t("voltarInicio")}</a>
      </div>
    </section>`;
    const cp = document.getElementById("copiar");
    if (cp) cp.onclick = () => navigator.clipboard.writeText(texto).then(() => toast(t("copiado")));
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
    const el = e.target.closest("button, [data-filtro]");
    if (!el) return;
    if (el.dataset.add) {
      const sel = app.querySelector(`select[data-cor="${el.dataset.add}"]`);
      const p = P.find((x) => x.id === el.dataset.add);
      adicionar(p.id, sel ? sel.value : p.cores[0]);
    } else if (el.dataset.filtro) {
      filtro = el.dataset.filtro; app.innerHTML = loja();
    } else if (el.dataset.gal) {
      const box = el.closest("[data-galeria]");
      const p = P.find((x) => x.id === box.dataset.galeria);
      const i = (+box.dataset.i + +el.dataset.gal + p.imgs.length) % p.imgs.length;
      box.dataset.i = i;
      box.querySelector("img").src = p.imgs[i];
      box.querySelector(".gal-n").textContent = `${i + 1}/${p.imgs.length}`;
    } else if (el.id === "recarregar") {
      estado = "carregando"; render(); carregarProdutos().then(render);
    } else if (el.dataset.mais) {
      const it = carrinho[+el.dataset.mais];
      const p = P.find((x) => x.id === it.id);
      if (p && qtdNoCarrinho(it.id) >= p.estoque) { toast(t("soTemos", p.estoque)); return; }
      it.qtd++; salvar(); app.innerHTML = paginaCarrinho();
    } else if (el.dataset.menos) {
      const i = carrinho[+el.dataset.menos]; i.qtd--; if (i.qtd < 1) carrinho.splice(+el.dataset.menos, 1); salvar(); app.innerHTML = paginaCarrinho();
    } else if (el.dataset.remover) {
      carrinho.splice(+el.dataset.remover, 1); salvar(); app.innerHTML = paginaCarrinho();
    } else if (el.id === "pagar") {
      pagar(el);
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
      if (lista.length > 5) { toast(t("max5")); return; }
      const ruim = lista.find((x) => !EXT_OK.test(x.name) || x.size > 20 * 1024 * 1024);
      if (ruim) { toast(t("arquivoRuim", ruim.name)); return; }
      const arquivos = lista.map((x) => x.name);
      const texto = t("msgPers", d, t("tipos")[d.tipo] || d.tipo, d.prazo ? dataLocal(d.prazo) : "", arquivos.join(", "));
      const btn = f.querySelector("button[type=submit]");
      btn.disabled = true; btn.textContent = t("enviando");
      (async () => {
        // 1) envia os arquivos de referência (bucket privado: só o admin consegue ver)
        const pasta = `pedidos/${crypto.randomUUID()}`;
        const caminhos = [], falharam = [];
        for (let i = 0; i < lista.length; i++) {
          const arq = lista[i];
          btn.textContent = t("enviandoArq", i + 1, lista.length);
          const ext = arq.name.split(".").pop().toLowerCase();
          const path = `${pasta}/${i + 1}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
          const { error } = await window.sb.storage.from("custom-refs")
            .upload(path, arq, { contentType: /^image\/(jpeg|png|webp|gif)$/.test(arq.type) ? arq.type : "application/octet-stream" });
          if (error) { console.error(error); falharam.push(arq.name); } else caminhos.push(path);
        }
        // 2) salva o pedido (o tipo vai sempre em português para o painel)
        btn.textContent = t("enviandoPedido");
        const { error } = await window.sb.from("custom_requests").insert({
          kind: d.tipo, description: d.ideia.slice(0, 3000), size: d.tamanho || null, colors: d.cor || null,
          quantity: Math.max(1, parseInt(d.quantidade, 10) || 1), deadline: d.prazo || null,
          name: d.nome, phone: d.whats, email: d.email || null,
          files: arquivos.join(", ").slice(0, 500) || null, ref_paths: caminhos
        });
        if (error) console.error(error);
        if (falharam.length) toast(t("falharam", falharam.join(", ")));
        if (C.whatsapp) window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`, "_blank");
        sucessoPers(texto, !error);
      })();
    }
  });

  // ---------- Volta do Stripe ----------
  function pagamentoAprovado(numero) {
    let info = {};
    try { info = JSON.parse(localStorage.getItem("fd3d_ultimo_pedido")) || {}; localStorage.removeItem("fd3d_ultimo_pedido"); } catch (e) {}
    carrinho = []; salvar();
    const nome = String(info.nome || cliente.nome || "").split(" ")[0];
    app.innerHTML = `
    <section class="secao sucesso">
      <div class="ok">✓</div>
      <h1 class="titulo-secao">${t("pagoT", esc(numero))}</h1>
      <p class="sub" style="margin:0 auto 24px">${t("pagoP", esc(nome))}</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a href="#loja" class="btn btn-sec">${t("voltarLoja")}</a>
      </div>
    </section>
    ${blocoInstagram()}`;
    window.scrollTo(0, 0);
  }

  const rotaAtual = () => location.hash.slice(1) || "inicio";
  window.addEventListener("hashchange", () => { render(); registrar("pageview", "/" + rotaAtual()); });
  aplicarTextosFixos();
  atualizarContador();
  const volta = new URLSearchParams(location.search);
  const statusPag = volta.get("pagamento"), numPag = (volta.get("pedido") || "").replace(/\D/g, "");
  if (statusPag) history.replaceState(null, "", location.pathname + (statusPag === "ok" ? "#obrigado" : "#carrinho"));
  if (statusPag === "ok") pagamentoAprovado(numPag);
  else { render(); if (statusPag === "cancelado") toast(t("pagCancelado")); }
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
