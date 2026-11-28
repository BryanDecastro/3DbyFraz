// Painel administrativo — FD Custom 3D
// Quem protege os dados são as políticas RLS do Supabase: mesmo que alguém
// burle esta tela, o banco recusa leitura/escrita de quem não está em public.admins.
(async function () {
  const sb = window.sb;
  const BUCKET = window.CONFIG.supabase.bucket;
  const MAX_MB = 10, MAX_IMGS = 10;
  const TIPOS = ["image/jpeg", "image/png", "image/webp"];
  const CATEGORIAS_PADRAO = ["Figuras", "Acessórios", "Decoração", "Colecionáveis", "Copos & Canecas", "Casa & Cozinha"];
  const $ = (id) => document.getElementById(id);
  const pagina = $("pagina");
  const brl = (v) => Number(v || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dataHora = (d) => new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const whats = (tel) => { let n = String(tel || "").replace(/\D/g, ""); if (n.length <= 11) n = "55" + n; return `https://wa.me/${n}`; };

  // ---------- Ícones ----------
  const I = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    cubo: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
    carrinho: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20.5" r="1.3"/><circle cx="17" cy="20.5" r="1.3"/>',
    engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    sino: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    busca: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>',
    lixo: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    imagem: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    imagemMais: '<rect x="2" y="5" width="16" height="13" rx="2"/><circle cx="7" cy="9.5" r="1.4"/><path d="m18 14-4-4-9 8"/><path d="M5 3h14a2 2 0 0 1 2 2v8"/><circle cx="19" cy="18" r="4" fill="currentColor" stroke="none" opacity=".35"/><path d="M19 16v4M17 18h4"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    nuvem: '<path d="M16 16l-4-4-4 4M12 12v9"/><path d="M20.4 18.4A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3"/>',
    etiqueta: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    pessoas: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    olho: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    dinheiro: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    grafico: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/>',
    seta: '<path d="m9 18 6-6-6-6"/>',
    casa: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    folha: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/>',
    estrela: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    controle: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6l-.7 6.3A3 3 0 0 0 5 18c1 0 1.9-.5 2.4-1.3L9 14h6l1.6 2.7c.5.8 1.4 1.3 2.4 1.3a3 3 0 0 0 3-3.1l-.7-6.3A4 4 0 0 0 17.3 5z"/>',
    caneca: '<path d="M4 5h12v11a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M16 8h2a3 3 0 0 1 0 6h-2"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z"/>',
    pincel: '<path d="m14.6 3.4 6 6L10 20H4v-6z"/><path d="m12 6 6 6"/>'
  };
  const ic = (n, s = 22, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || I.cubo}</svg>`;
  const icCat = (c) => { const t = String(c).toLowerCase();
    return t.includes("figur") ? "cubo" : t.includes("acess") ? "controle" : t.includes("decor") || t.includes("vaso") ? "folha"
      : t.includes("colec") ? "estrela" : t.includes("copo") || t.includes("caneca") ? "caneca" : "etiqueta"; };

  let tt;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("mostra"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("mostra"), 2800); }
  const irLogin = () => location.replace("/admin/login/");

  // Aviso de confirmação ("Tem certeza?") — devolve true/false
  function confirmar({ titulo, texto, botao = "Confirmar" }) {
    return new Promise((resolve) => {
      const d = document.createElement("dialog");
      d.className = "confirmar";
      d.innerHTML = `
        <div class="conf-ico">${ic("lixo", 28)}</div>
        <h3>${esc(titulo)}</h3>
        <p>${esc(texto)}</p>
        <div class="conf-acoes">
          <button type="button" class="btn btn-escuro" data-r="0">Não, voltar</button>
          <button type="button" class="btn btn-perigo-forte" data-r="1">${esc(botao)}</button>
        </div>`;
      document.body.appendChild(d);
      const fim = (v) => { d.close(); d.remove(); resolve(v); };
      d.addEventListener("click", (e) => {
        const b = e.target.closest("[data-r]");
        if (b) fim(b.dataset.r === "1"); else if (e.target === d) fim(false); // clique fora fecha
      });
      d.addEventListener("cancel", (e) => { e.preventDefault(); fim(false); }); // tecla Esc
      d.showModal();
      d.querySelector('[data-r="0"]').focus(); // foco no "voltar" para evitar exclusão sem querer
    });
  }

  // ---------- Acesso ----------
  if (!sb) { $("carregando").textContent = "Supabase não configurado em js/config.js."; return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return irLogin();
  const { data: ehAdmin, error: errAdm } = await sb.rpc("is_admin");
  if (errAdm || ehAdmin !== true) { await sb.auth.signOut(); return irLogin(); }
  sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") irLogin(); });

  const email = session.user.email || "";
  $("user-nome").textContent = email.split("@")[0];
  $("avatar").textContent = (email[0] || "A").toUpperCase();
  $("carregando").hidden = true;
  $("layout").hidden = false;
  $("sino").innerHTML = ic("sino");

  $("btn-user").onclick = (e) => { e.stopPropagation(); const m = $("menu-user"); m.hidden = !m.hidden; $("btn-user").setAttribute("aria-expanded", String(!m.hidden)); };
  document.addEventListener("click", () => { $("menu-user").hidden = true; });
  $("sair").onclick = async () => { await sb.auth.signOut(); irLogin(); };

  // ---------- Estado ----------
  let produtos = null;
  let contadores = { pendentes: 0, novos: 0 };

  async function carregarProdutos() {
    const { data, error } = await sb.from("products")
      .select("*, product_images(id, path, position)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    produtos = data.map((p) => ({ ...p, product_images: (p.product_images || []).sort((a, b) => a.position - b.position) }));
    return produtos;
  }

  async function atualizarContadores() {
    const [a, b] = await Promise.all([
      sb.from("orders").select("id", { count: "exact", head: true }).eq("status", "pendente"),
      sb.from("custom_requests").select("id", { count: "exact", head: true }).eq("status", "novo")
    ]);
    contadores = { pendentes: a.count || 0, novos: b.count || 0 };
    desenharNav();
  }

  // ---------- Navegação ----------
  const MENU = [
    { r: "dashboard", n: "Dashboard", i: "grid" },
    { r: "produtos", n: "Produtos", i: "cubo" },
    { r: "pedidos", n: "Pedidos", i: "carrinho" },
    { r: "configuracoes", n: "Configurações", i: "engrenagem" }
  ];
  const rota = () => (location.hash.slice(1) || "dashboard").split("/");
  function desenharNav() {
    const atual = rota()[0];
    const total = contadores.pendentes + contadores.novos;
    $("nav").innerHTML = MENU.map((m) => `<a href="#${m.r}" class="${atual === m.r ? "ativo" : ""}">${ic(m.i, 24)}<span>${m.n}</span>${m.r === "pedidos" && total ? `<span class="badge">${total}</span>` : ""}</a>`).join("");
    $("sino").innerHTML = ic("sino") + (total ? `<span class="badge">${total}</span>` : "");
    $("sino").title = total ? `${contadores.pendentes} pedido(s) pendente(s), ${contadores.novos} personalizado(s) novo(s)` : "Nenhum pedido novo";
  }
  function cabecalho(icone, titulo, sub) {
    $("cab-ico").innerHTML = ic(icone, 46, 1.6);
    $("cab-titulo").textContent = titulo;
    $("cab-sub").textContent = sub;
    document.title = `${titulo} — Painel FD Custom 3D`;
  }
  const carregandoHTML = '<div class="painel vazio">Carregando…</div>';
  const erroHTML = (e) => `<div class="painel vazio"><b>Não foi possível carregar</b>${esc(e.message || e)}</div>`;

  async function render() {
    desenharNav();
    const [r, sub] = rota();
    window.scrollTo(0, 0);
    try {
      if (r === "produtos" && sub) return await paginaEditor(sub === "novo" ? null : sub);
      if (r === "produtos") return await paginaProdutos();
      if (r === "pedidos") return await paginaPedidos();
      if (r === "configuracoes") return paginaConfig();
      return await paginaDashboard();
    } catch (e) { console.error(e); pagina.innerHTML = erroHTML(e); }
  }
  window.addEventListener("hashchange", render);

  // =====================================================================
  //  DASHBOARD
  // =====================================================================
  let dias = 7;
  async function paginaDashboard() {
    cabecalho("grid", "Dashboard", "Visitas, vendas e pedidos da FD Custom 3D.");
    pagina.innerHTML = carregandoHTML;
    const [{ data: d, error }, recentes] = await Promise.all([
      sb.rpc("admin_dashboard", { p_days: dias }),
      sb.from("orders").select("id, number, customer_name, total, status, created_at").order("created_at", { ascending: false }).limit(5)
    ]);
    if (error) throw error;
    const maxV = Math.max(1, ...d.por_dia.map((x) => x.visitas));
    const ranking = (lista, fmt) => lista.length ? `<ul class="ranking">${lista.map((x, i) => `
      <li><span class="pos">${i + 1}</span><span>${esc(x.nome)}</span><span class="num">${fmt(x)}</span>
      <span class="bar"><i style="width:${Math.round((x.qtd / lista[0].qtd) * 100)}%"></i></span></li>`).join("")}</ul>`
      : '<div class="vazio">Ainda sem dados neste período.</div>';
    const rotDia = (s) => { const [, m, dd] = s.split("-"); return `${dd}/${m}`; };

    pagina.innerHTML = `
      <div class="barra">
        <div class="seg" id="seg-dias">${[7, 14, 30].map((n) => `<button data-dias="${n}" class="${n === dias ? "ativo" : ""}">${n} dias</button>`).join("")}</div>
      </div>
      <div class="stats">
        ${stat("pessoas", "Pessoas que visitaram", d.pessoas)}
        ${stat("olho", "Páginas vistas", d.visitas)}
        ${stat("carrinho", "Pedidos", d.pedidos, d.pendentes ? `${d.pendentes} pendente(s)` : "", "#pedidos")}
        ${stat("dinheiro", "Faturamento", brl(d.faturamento), "pedidos pagos")}
        ${stat("etiqueta", "Produtos vendidos", d.vendidos, "unidades")}
      </div>
      <div class="grid-dash">
        <section class="painel">
          <div class="titulo-bloco"><span class="ico">${ic("grafico", 28)}</span><div><h2>Visitas por dia</h2><p>Quantas vezes a loja foi aberta.</p></div></div>
          <div class="grafico">${d.por_dia.map((x) => `
            <div class="col" title="${rotDia(x.dia)}: ${x.visitas} visita(s), ${x.pessoas} pessoa(s)">
              <div class="barra-g" style="height:${Math.round((x.visitas / maxV) * 85)}%">${x.visitas ? `<span>${x.visitas}</span>` : ""}</div>
              <span class="dia">${rotDia(x.dia)}</span>
            </div>`).join("")}</div>
        </section>
        <section class="painel">
          <div class="titulo-bloco"><span class="ico">${ic("estrela", 28)}</span><div><h2>Mais vendidos</h2><p>Pedidos pagos no período.</p></div></div>
          ${ranking(d.mais_vendidos, (x) => `${x.qtd} un · ${brl(x.receita)}`)}
        </section>
      </div>
      <div class="grid-dash">
        <section class="painel">
          <div class="titulo-bloco"><span class="ico">${ic("carrinho", 28)}</span><div><h2>Pedidos recentes</h2><p>Últimos pedidos feitos na loja.</p></div>
            <a href="#pedidos" class="btn btn-escuro acao">Ver todos ${ic("seta", 18)}</a></div>
          ${recentes.data && recentes.data.length ? `<div class="tabela-wrap"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Status</th><th>Data</th></tr></thead><tbody>
            ${recentes.data.map((o) => `<tr><td><b>#${o.number}</b></td><td>${esc(o.customer_name)}</td><td class="preco">${brl(o.total)}</td><td><span class="st-${o.status}">● ${rotStatus(o.status)}</span></td><td>${dataHora(o.created_at)}</td></tr>`).join("")}
          </tbody></table></div>` : '<div class="vazio">Nenhum pedido ainda.</div>'}
        </section>
        <section class="painel">
          <div class="titulo-bloco"><span class="ico">${ic("cubo", 28)}</span><div><h2>Mais colocados no carrinho</h2><p>Interesse dos visitantes.</p></div></div>
          ${ranking(d.mais_no_carrinho, (x) => `${x.qtd}×`)}
        </section>
      </div>`;
    $("seg-dias").onclick = (e) => { const b = e.target.closest("button"); if (b) { dias = +b.dataset.dias; paginaDashboard().catch((er) => { pagina.innerHTML = erroHTML(er); }); } };
  }
  function stat(icone, rotulo, valor, extra, link) {
    const tag = link ? "a" : "div";
    return `<${tag} class="stat" ${link ? `href="${link}"` : ""}><span class="bola">${ic(icone, 28)}</span><div><small>${rotulo}</small><strong>${esc(valor)}${extra ? `<em>${esc(extra)}</em>` : ""}</strong></div>${link ? `<span style="margin-left:auto;color:var(--txt2)">${ic("seta", 20)}</span>` : ""}</${tag}>`;
  }

  // =====================================================================
  //  PRODUTOS
  // =====================================================================
  let filtroStatus = "todos", busca = "";
  async function paginaProdutos() {
    cabecalho("cubo", "Painel da Loja", "Gerencie seus produtos, pedidos e configurações da FD Custom 3D.");
    pagina.innerHTML = carregandoHTML;
    const desde = new Date(Date.now() - 7 * 864e5).toISOString();
    const [, rec] = await Promise.all([
      carregarProdutos(),
      sb.from("orders").select("id", { count: "exact", head: true }).gte("created_at", desde)
    ]);
    const ativos = produtos.filter((p) => p.active).length;
    pagina.innerHTML = `
      <div class="stats">
        ${stat("cubo", "Total de produtos", produtos.length)}
        ${stat("etiqueta", "Produtos ativos", ativos)}
        ${stat("carrinho", "Pedidos recentes", rec.count || 0, "(últimos 7 dias)", "#pedidos")}
      </div>
      <section class="painel">
        <div class="titulo-bloco">
          <span class="ico">${ic("cubo", 40, 1.6)}</span>
          <div><h2>Meus produtos</h2><p>Cadastre, edite e gerencie os produtos da sua loja.</p></div>
          <a href="#produtos/novo" class="btn btn-azul acao">${ic("mais", 20, 2.4)} Adicionar produto</a>
        </div>
        <div class="barra">
          <label class="busca">${ic("busca", 20)}<input id="busca" type="search" placeholder="Buscar produtos..." value="${esc(busca)}" aria-label="Buscar produtos"></label>
          <div class="seg" id="seg-status">
            <button data-st="todos">Todos (${produtos.length})</button>
            <button data-st="ativos">Ativos (${ativos})</button>
            <button data-st="inativos">Inativos (${produtos.length - ativos})</button>
          </div>
        </div>
        <div id="tabela"></div>
      </section>`;
    desenharTabela();
    $("busca").oninput = (e) => { busca = e.target.value; desenharTabela(); };
    $("seg-status").onclick = (e) => { const b = e.target.closest("button"); if (b) { filtroStatus = b.dataset.st; desenharTabela(); } };
    $("tabela").onclick = cliqueTabela;
  }

  function desenharTabela() {
    document.querySelectorAll("#seg-status button").forEach((b) => b.classList.toggle("ativo", b.dataset.st === filtroStatus));
    const q = busca.trim().toLowerCase();
    const lista = produtos.filter((p) =>
      (filtroStatus === "todos" || (filtroStatus === "ativos") === p.active) &&
      (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)));
    if (!lista.length) {
      $("tabela").innerHTML = `<div class="vazio"><b>${produtos.length ? "Nada encontrado" : "Nenhum produto ainda"}</b>${produtos.length ? "Tente outra busca ou filtro." : 'Clique em "Adicionar produto" para cadastrar o primeiro.'}</div>`;
      return;
    }
    $("tabela").innerHTML = `<div class="tabela-wrap"><table>
      <thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Status</th><th style="text-align:center">Ações</th></tr></thead>
      <tbody>${lista.map((p) => {
        const capa = p.product_images[0];
        return `<tr>
          <td><div class="prod"><div class="th">${capa ? `<img src="${esc(window.urlImagem(capa.path))}" alt="" loading="lazy">` : ic("imagem", 24)}</div>
            <div><b>${esc(p.name)}</b><small>${esc(p.description || "—")}</small></div></div></td>
          <td><span class="chip">${ic(icCat(p.category), 18)} ${esc(p.category)}</span></td>
          <td class="preco">${brl(p.price)}</td>
          <td>${p.stock === 0 ? '<span style="color:var(--verm)">0</span>' : p.stock}</td>
          <td><button class="status ${p.active ? "on" : "off"}" data-ativo="${p.id}" title="Clique para ${p.active ? "desativar" : "ativar"}">${p.active ? "Ativo" : "Inativo"}</button></td>
          <td><div class="acoes" style="justify-content:center">
            <a class="icone-btn" href="#produtos/${p.id}" title="Editar" aria-label="Editar ${esc(p.name)}">${ic("editar")}</a>
            <button class="icone-btn perigo" data-excluir="${p.id}" title="Excluir" aria-label="Excluir ${esc(p.name)}">${ic("lixo")}</button>
          </div></td></tr>`;
      }).join("")}</tbody></table></div>`;
  }

  async function cliqueTabela(e) {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.ativo) {
      const p = produtos.find((x) => x.id === b.dataset.ativo);
      b.disabled = true;
      const { error } = await sb.from("products").update({ active: !p.active }).eq("id", p.id);
      b.disabled = false;
      if (error) return toast("Erro: " + error.message);
      p.active = !p.active;
      toast(p.active ? "Produto ativado — já aparece na loja" : "Produto desativado — saiu da loja");
      paginaProdutos();
    } else if (b.dataset.excluir) {
      const p = produtos.find((x) => x.id === b.dataset.excluir);
      if (!(await confirmar({ titulo: `Excluir "${p.name}"?`, texto: "Tem certeza? O produto e todas as fotos dele serão apagados e isso não pode ser desfeito. Dica: para só tirar da loja, clique em \"Ativo\" para desativar.", botao: "Sim, excluir" }))) return;
      b.disabled = true;
      const caminhos = p.product_images.map((i) => i.path);
      const { error } = await sb.from("products").delete().eq("id", p.id);
      if (error) { b.disabled = false; return toast("Erro: " + error.message); }
      if (caminhos.length) await sb.storage.from(BUCKET).remove(caminhos);
      toast("Produto excluído");
      paginaProdutos();
    }
  }

  // =====================================================================
  //  ADICIONAR / EDITAR PRODUTO
  // =====================================================================
  let ed = null; // { id, imgs: [...], removidas: [...] }

  async function paginaEditor(id) {
    if (!produtos) await carregarProdutos();
    const p = id ? produtos.find((x) => x.id === id) : null;
    if (id && !p) { pagina.innerHTML = '<div class="painel vazio"><b>Produto não encontrado</b><a href="#produtos" style="color:var(--azul2)">Voltar aos produtos</a></div>'; return; }
    cabecalho("cubo", p ? "Editar produto" : "Adicionar produto", p ? "Altere as informações do produto." : "Cadastre um novo produto na sua loja.");
    if (ed) ed.imgs.filter((i) => i.tipo === "nova").forEach((i) => URL.revokeObjectURL(i.url));
    ed = { id: p ? p.id : null, removidas: [], imgs: p ? p.product_images.map((i) => ({ tipo: "existente", id: i.id, path: i.path, url: window.urlImagem(i.path) })) : [] };

    const cats = [...new Set([...CATEGORIAS_PADRAO, ...produtos.map((x) => x.category)])].sort((a, b) => a.localeCompare(b, "pt-BR"));
    pagina.innerHTML = `
      <section class="painel">
        <nav class="migalha" aria-label="Caminho">
          <a href="#dashboard" aria-label="Início">${ic("casa", 20)}</a>${ic("seta", 16)}
          <a href="#produtos">Produtos</a><span>/</span>
          <span class="atual">${p ? "Editar produto" : "Adicionar produto"}</span>
        </nav>
        <form class="form-prod" id="form-prod" novalidate>
          <div class="caixa-imgs">
            <div class="topo-img">${ic("imagem", 28)}<h3>Imagens do produto</h3><span id="cont-imgs">0/${MAX_IMGS} imagens</span></div>
            <div class="drop" id="drop" tabindex="0" role="button" aria-label="Adicionar imagens">
              <span class="ico-drop">${ic("imagemMais", 92, 1.3)}</span>
              <b>Arraste imagens aqui ou clique para selecionar</b>
              <small>PNG, JPG ou WEBP • Máx. ${MAX_MB} MB por imagem</small>
            </div>
            <div class="slots" id="slots"></div>
          </div>
          <div class="campos">
            <div class="campo"><label for="p-nome">Nome do produto <i>*</i></label><input id="p-nome" required maxlength="120" placeholder="Ex.: Dragão Articulado" value="${esc(p ? p.name : "")}"></div>
            <div class="campo"><label for="p-desc">Descrição <i>*</i></label><textarea id="p-desc" required maxlength="2000" placeholder="Descreva o produto, material, tamanho, uso, etc.">${esc(p ? p.description : "")}</textarea></div>
            <div class="duas">
              <div class="campo"><label for="p-preco">Preço <i>*</i></label><div class="com-prefixo"><span>$</span><input id="p-preco" type="number" min="0" step="0.01" required inputmode="decimal" placeholder="0.00" value="${p ? Number(p.price).toFixed(2) : ""}"></div></div>
              <div class="campo"><label for="p-estoque">Estoque <i>*</i></label><input id="p-estoque" type="number" min="0" step="1" required value="${p ? p.stock : 0}"></div>
            </div>
            <div class="campo"><label for="p-cat">Categoria <i>*</i></label>
              <select id="p-cat" required>
                <option value="">Selecione uma categoria</option>
                ${cats.map((c) => `<option ${p && p.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
                <option value="__nova__">+ Nova categoria…</option>
              </select>
              <input id="p-cat-nova" maxlength="60" placeholder="Nome da nova categoria" hidden>
            </div>
            <div class="campo"><label for="p-cores">Cores disponíveis <small>(opcional, separe por vírgula)</small></label><input id="p-cores" placeholder="Preto, Branco, Azul" value="${esc(p ? (p.colors || []).join(", ") : "")}"></div>
            <label class="chave"><input type="checkbox" id="p-ativo" ${!p || p.active ? "checked" : ""}><span class="trilho"></span><span><b>Disponível para venda</b><small>O produto ficará visível na sua loja.</small></span></label>
            <p class="erro" id="erro-form" role="alert"></p>
            <div class="form-acoes">
              <a href="#produtos" class="btn btn-escuro">Cancelar</a>
              <button type="submit" class="btn btn-azul" id="salvar">${ic("nuvem", 20)} ${p ? "Salvar alterações" : "Publicar produto"}</button>
            </div>
          </div>
        </form>
      </section>`;

    desenharSlots();
    const drop = $("drop"), entrada = $("arquivos");
    drop.onclick = () => entrada.click();
    drop.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); entrada.click(); } };
    ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("sobre"); }));
    ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("sobre"); }));
    drop.addEventListener("drop", (e) => adicionarArquivos(e.dataTransfer.files));
    entrada.onchange = () => { adicionarArquivos(entrada.files); entrada.value = ""; };
    $("slots").onclick = cliqueSlots;
    $("p-cat").onchange = (e) => { const nova = e.target.value === "__nova__"; $("p-cat-nova").hidden = !nova; if (nova) $("p-cat-nova").focus(); };
    $("form-prod").onsubmit = salvarProduto;
  }

  function adicionarArquivos(lista) {
    const recusadas = [];
    for (const f of lista) {
      if (ed.imgs.length >= MAX_IMGS) { recusadas.push(`${f.name} (limite de ${MAX_IMGS})`); continue; }
      if (!TIPOS.includes(f.type)) { recusadas.push(`${f.name} (formato)`); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { recusadas.push(`${f.name} (> ${MAX_MB} MB)`); continue; }
      ed.imgs.push({ tipo: "nova", file: f, url: URL.createObjectURL(f) });
    }
    if (recusadas.length) toast("Não adicionadas: " + recusadas.join(", "));
    desenharSlots();
  }

  function desenharSlots() {
    $("cont-imgs").textContent = `${ed.imgs.length}/${MAX_IMGS} imagens`;
    const cheios = ed.imgs.map((im, i) => `
      <div class="slot">
        <img src="${esc(im.url)}" alt="Imagem ${i + 1}">
        ${i === 0 ? '<span class="capa">Capa</span>' : ""}
        <div class="ctrl">
          <button type="button" data-mover="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Mover para a esquerda">‹</button>
          <button type="button" data-tirar="${i}" aria-label="Remover imagem">×</button>
          <button type="button" data-mover="${i}" data-dir="1" ${i === ed.imgs.length - 1 ? "disabled" : ""} aria-label="Mover para a direita">›</button>
        </div>
      </div>`);
    const add = ed.imgs.length < MAX_IMGS ? [`<button type="button" class="slot add" data-add="1">${ic("mais", 26, 1.6)}<span>Adicionar<br>mais</span></button>`] : [];
    const vazios = Array(Math.max(0, 6 - cheios.length - add.length)).fill('<div class="slot" aria-hidden="true"></div>');
    $("slots").innerHTML = [...add, ...cheios, ...vazios].join("");
  }

  function cliqueSlots(e) {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.add) return $("arquivos").click();
    if (b.dataset.tirar) {
      const [im] = ed.imgs.splice(+b.dataset.tirar, 1);
      if (im.tipo === "existente") ed.removidas.push(im); else URL.revokeObjectURL(im.url);
    } else if (b.dataset.mover) {
      const i = +b.dataset.mover, j = i + +b.dataset.dir;
      [ed.imgs[i], ed.imgs[j]] = [ed.imgs[j], ed.imgs[i]];
    }
    desenharSlots();
  }

  async function salvarProduto(e) {
    e.preventDefault();
    const erro = $("erro-form"), btn = $("salvar"), textoBtn = btn.innerHTML;
    let categoria = $("p-cat").value;
    if (categoria === "__nova__") categoria = $("p-cat-nova").value.trim();
    const dados = {
      name: $("p-nome").value.trim(),
      description: $("p-desc").value.trim(),
      price: Math.round(parseFloat($("p-preco").value) * 100) / 100,
      stock: parseInt($("p-estoque").value, 10),
      category: categoria,
      colors: $("p-cores").value.split(",").map((c) => c.trim()).filter(Boolean),
      active: $("p-ativo").checked
    };
    const faltando = [];
    if (!dados.name) faltando.push("nome");
    if (!dados.description) faltando.push("descrição");
    if (isNaN(dados.price) || dados.price < 0) faltando.push("preço");
    if (isNaN(dados.stock) || dados.stock < 0) faltando.push("estoque");
    if (!dados.category) faltando.push("categoria");
    if (faltando.length) { erro.textContent = "Preencha: " + faltando.join(", ") + "."; return; }

    erro.textContent = ""; btn.disabled = true; btn.textContent = "Salvando…";
    try {
      let id = ed.id;
      if (id) {
        const { error } = await sb.from("products").update(dados).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await sb.from("products").insert(dados).select("id").single();
        if (error) throw error;
        id = ed.id = data.id; // se algo falhar depois, nova tentativa edita em vez de duplicar
      }
      if (ed.removidas.length) {
        const { error } = await sb.from("product_images").delete().in("id", ed.removidas.map((r) => r.id));
        if (error) throw error;
        await sb.storage.from(BUCKET).remove(ed.removidas.map((r) => r.path));
        ed.removidas = [];
      }
      for (let i = 0; i < ed.imgs.length; i++) {
        const im = ed.imgs[i];
        if (im.tipo === "nova") {
          btn.textContent = `Enviando imagem ${i + 1}/${ed.imgs.length}…`;
          const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[im.file.type] || "jpg";
          const path = `${id}/${crypto.randomUUID()}.${ext}`;
          const up = await sb.storage.from(BUCKET).upload(path, im.file, { contentType: im.file.type, cacheControl: "31536000" });
          if (up.error) throw up.error;
          const { data, error } = await sb.from("product_images").insert({ product_id: id, path, position: i }).select("id").single();
          if (error) { await sb.storage.from(BUCKET).remove([path]); throw error; }
          URL.revokeObjectURL(im.url);
          ed.imgs[i] = { tipo: "existente", id: data.id, path, url: window.urlImagem(path) };
        } else {
          const { error } = await sb.from("product_images").update({ position: i }).eq("id", im.id);
          if (error) throw error;
        }
      }
      toast(dados.active ? "Produto publicado ✓ — já está na loja" : "Produto salvo ✓ (inativo)");
      produtos = null;
      location.hash = "#produtos";
    } catch (err) {
      console.error(err);
      erro.textContent = "Não foi possível salvar: " + (err.message || err);
      btn.disabled = false; btn.innerHTML = textoBtn;
    }
  }

  // =====================================================================
  //  PEDIDOS
  // =====================================================================
  const ST_LOJA = { pendente: "Pendente", pago: "Pago", enviado: "Enviado", entregue: "Entregue", cancelado: "Cancelado" };
  const ST_PERS = { novo: "Novo", em_contato: "Em contato", orcado: "Orçado", fechado: "Fechado", cancelado: "Cancelado" };
  const rotStatus = (s) => ST_LOJA[s] || ST_PERS[s] || s;
  let abaPedidos = "loja", filtroPed = "todos", abertos = new Set();
  let pedidos = [], pers = [];

  async function paginaPedidos() {
    cabecalho("carrinho", "Pedidos", "Pedidos da loja e pedidos personalizados.");
    pagina.innerHTML = carregandoHTML;
    const [a, b] = await Promise.all([
      sb.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(300),
      sb.from("custom_requests").select("*").order("created_at", { ascending: false }).limit(300)
    ]);
    if (a.error) throw a.error;
    if (b.error) throw b.error;
    pedidos = a.data; pers = b.data;
    desenharPedidos();
    atualizarContadores();
  }

  function desenharPedidos() {
    const loja = abaPedidos === "loja";
    const ST = loja ? ST_LOJA : ST_PERS;
    const fonte = loja ? pedidos : pers;
    const lista = filtroPed === "todos" ? fonte : fonte.filter((x) => x.status === filtroPed);
    const pendLoja = pedidos.filter((x) => x.status === "pendente").length;
    const novosPers = pers.filter((x) => x.status === "novo").length;
    pagina.innerHTML = `
      <section class="painel">
        <div class="barra">
          <div class="seg" id="seg-aba">
            <button data-aba="loja" class="${loja ? "ativo" : ""}">Loja (${pedidos.length})${pendLoja ? ` · ${pendLoja} pendente(s)` : ""}</button>
            <button data-aba="pers" class="${!loja ? "ativo" : ""}">Personalizados (${pers.length})${novosPers ? ` · ${novosPers} novo(s)` : ""}</button>
          </div>
          <select class="seg-sel" id="filtro-ped" aria-label="Filtrar por status">
            <option value="todos">Todos os status</option>
            ${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${filtroPed === k ? "selected" : ""}>${v}</option>`).join("")}
          </select>
        </div>
        ${!lista.length ? `<div class="vazio"><b>Nenhum pedido aqui</b>${loja ? "Quando alguém finalizar uma compra na loja, aparece aqui." : "Quando alguém enviar o formulário de pedido personalizado, aparece aqui."}</div>` : `
        <div class="tabela-wrap"><table>
          <thead><tr>${loja ? "<th>Pedido</th><th>Cliente</th><th>Itens</th><th>Total</th><th>Status</th><th>Data</th><th></th>" : "<th>Data</th><th>Cliente</th><th>Tipo</th><th>Qtd</th><th>Status</th><th></th>"}</tr></thead>
          <tbody>${lista.map((x) => loja ? linhaPedido(x) : linhaPers(x)).join("")}</tbody>
        </table></div>`}
      </section>`;
    $("seg-aba").onclick = (e) => { const b = e.target.closest("button"); if (b) { abaPedidos = b.dataset.aba; filtroPed = "todos"; desenharPedidos(); } };
    $("filtro-ped").onchange = (e) => { filtroPed = e.target.value; desenharPedidos(); };
    pagina.querySelector("tbody")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-apagar]");
      if (del) return apagarPedido(del.dataset.tipo, del.dataset.apagar, del);
      const b = e.target.closest("[data-abrir]"); if (!b) return;
      abertos.has(b.dataset.abrir) ? abertos.delete(b.dataset.abrir) : abertos.add(b.dataset.abrir);
      desenharPedidos();
    });
    pagina.querySelector("tbody")?.addEventListener("change", mudarStatus);
    carregarReferencias();
  }

  const seletorStatus = (tipo, x, ST) => `<select class="pedido-st st-${x.status}" data-tipo="${tipo}" data-id="${x.id}" aria-label="Status">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${x.status === k ? "selected" : ""}>${v}</option>`).join("")}</select>`;
  const btnAbrir = (id) => `<button class="icone-btn" data-abrir="${id}" aria-label="Ver detalhes" title="Ver detalhes" style="transform:rotate(${abertos.has(id) ? 90 : 0}deg)">${ic("seta", 20)}</button>`;
  const acoesPedido = (tipo, id) => `<div class="acoes" style="justify-content:flex-end">${btnAbrir(id)}<button class="icone-btn perigo" data-apagar="${id}" data-tipo="${tipo}" aria-label="Excluir pedido" title="Excluir pedido">${ic("lixo", 20)}</button></div>`;

  // ---------- Arquivos de referência (bucket privado → links temporários) ----------
  const urlsRef = new Map(); // path -> url assinada (vale 1h)
  const ehImagem = (p) => /\.(jpe?g|png|webp|gif)$/i.test(p);
  async function carregarReferencias() {
    const caixas = [...pagina.querySelectorAll("[data-refs]")];
    if (!caixas.length) return;
    const faltam = [...new Set(caixas.flatMap((c) => pers.find((r) => r.id === c.dataset.refs)?.ref_paths || []))].filter((p) => !urlsRef.has(p));
    if (faltam.length) {
      const { data, error } = await sb.storage.from("custom-refs").createSignedUrls(faltam, 3600);
      if (error) console.error(error);
      (data || []).forEach((x) => { if (x.signedUrl) urlsRef.set(x.path, x.signedUrl); });
    }
    caixas.forEach((c) => {
      const r = pers.find((x) => x.id === c.dataset.refs);
      const paths = r?.ref_paths || [];
      if (!paths.length) {
        c.innerHTML = r?.files ? `<p style="color:var(--txt2)">${esc(r.files)}<br><small>Arquivo não foi enviado junto (pedido feito antes desta função). Peça ao cliente pelo WhatsApp.</small></p>` : '<p style="color:var(--txt2)">Nenhum arquivo enviado.</p>';
        return;
      }
      c.innerHTML = `<div class="refs">${paths.map((p, i) => {
        const url = urlsRef.get(p);
        if (!url) return `<span class="ref-arq">Arquivo ${i + 1} indisponível</span>`;
        return ehImagem(p)
          ? `<a href="${esc(url)}" target="_blank" rel="noopener" class="ref-img" title="Abrir imagem em tamanho real"><img src="${esc(url)}" alt="Referência ${i + 1}"></a>`
          : `<a href="${esc(url)}" target="_blank" rel="noopener" class="ref-arq" download>${ic("cubo", 18)} Baixar arquivo .${esc(p.split(".").pop())}</a>`;
      }).join("")}</div>`;
    });
  }

  // ---------- Excluir pedido ----------
  async function apagarPedido(tipo, id, btn) {
    const loja = tipo === "loja";
    const item = (loja ? pedidos : pers).find((x) => x.id === id);
    if (!item) return;
    const pago = loja && ["pago", "enviado", "entregue"].includes(item.status);
    const ok = await confirmar({
      titulo: loja ? `Excluir o pedido #${item.number}?` : "Excluir este pedido personalizado?",
      texto: `Tem certeza que quer apagar o pedido de ${item.customer_name || item.name}? Essa ação não pode ser desfeita.`
        + (pago ? " Como ele está marcado como pago, o estoque dos produtos será devolvido." : "")
        + (!loja && item.ref_paths?.length ? " Os arquivos de referência também serão apagados." : ""),
      botao: "Sim, excluir"
    });
    if (!ok) return;
    btn.disabled = true;
    try {
      if (pago) { // devolve o estoque antes de apagar
        const { error } = await sb.from("orders").update({ status: "cancelado" }).eq("id", id);
        if (error) throw error;
        produtos = null;
      }
      const { error } = await sb.from(loja ? "orders" : "custom_requests").delete().eq("id", id);
      if (error) throw error;
      if (!loja && item.ref_paths?.length) await sb.storage.from("custom-refs").remove(item.ref_paths);
      if (loja) pedidos = pedidos.filter((x) => x.id !== id); else pers = pers.filter((x) => x.id !== id);
      abertos.delete(id);
      toast("Pedido excluído");
      desenharPedidos();
      atualizarContadores();
    } catch (err) {
      btn.disabled = false;
      toast("Erro: " + (err.message || err));
    }
  }

  function linhaPedido(o) {
    const itens = o.order_items || [];
    const a = o.address || {};
    return `<tr>
      <td><b>#${o.number}</b></td>
      <td>${esc(o.customer_name)}</td>
      <td>${itens.reduce((s, i) => s + i.quantity, 0)} item(ns)</td>
      <td class="preco">${brl(o.total)}</td>
      <td>${seletorStatus("loja", o, ST_LOJA)}</td>
      <td>${dataHora(o.created_at)}</td>
      <td>${acoesPedido("loja", o.id)}</td></tr>
      ${abertos.has(o.id) ? `<tr class="detalhe"><td colspan="7"><div class="detalhe-box">
        <div><h4>Itens</h4>${itens.map((i) => `<p>${i.quantity}× ${esc(i.product_name)}${i.color ? ` (${esc(i.color)})` : ""} — ${brl(i.unit_price * i.quantity)}</p>`).join("")}
          <p style="color:var(--txt2);margin-top:6px">Subtotal ${brl(o.subtotal)} · Frete ${Number(o.shipping) ? brl(o.shipping) : "grátis"}</p></div>
        <div><h4>Contato</h4><p>${esc(o.customer_email)}</p><p><a class="link-whats" href="${whats(o.customer_phone)}" target="_blank" rel="noopener">${ic("chat", 16)} ${esc(o.customer_phone)}</a></p></div>
        <div><h4>Entrega</h4><p>${esc(a.endereco)}\n${esc(a.cidade)}/${esc(a.uf)} · CEP ${esc(a.cep)}</p></div>
      </div></td></tr>` : ""}`;
  }

  function linhaPers(r) {
    return `<tr>
      <td>${dataHora(r.created_at)}</td>
      <td>${esc(r.name)}</td>
      <td>${esc(r.kind)}</td>
      <td>${r.quantity}</td>
      <td>${seletorStatus("pers", r, ST_PERS)}</td>
      <td>${acoesPedido("pers", r.id)}</td></tr>
      ${abertos.has(r.id) ? `<tr class="detalhe"><td colspan="6"><div class="detalhe-box">
        <div style="grid-column:span 2"><h4>Ideia do cliente</h4><p>${esc(r.description)}</p></div>
        <div><h4>Detalhes</h4><p>Tamanho: ${esc(r.size || "—")}\nCores: ${esc(r.colors || "—")}\nPrazo: ${r.deadline ? new Date(r.deadline + "T12:00").toLocaleDateString("pt-BR") : "—"}</p></div>
        <div><h4>Contato</h4><p><a class="link-whats" href="${whats(r.phone)}" target="_blank" rel="noopener">${ic("chat", 16)} ${esc(r.phone)}</a></p><p>${esc(r.email || "")}</p></div>
        <div style="grid-column:1 / -1"><h4>Referências do cliente</h4><div data-refs="${r.id}"><p style="color:var(--txt2)">Carregando arquivos…</p></div></div>
      </div></td></tr>` : ""}`;
  }

  async function mudarStatus(e) {
    const s = e.target; if (!s.dataset.tipo) return;
    const loja = s.dataset.tipo === "loja";
    const lista = loja ? pedidos : pers;
    const item = lista.find((x) => x.id === s.dataset.id);
    const antes = item.status;
    if (loja && s.value === "cancelado" && !(await confirmar({ titulo: `Cancelar o pedido #${item.number}?`, texto: "O pedido continua na lista como cancelado. Se ele estava pago, o estoque volta para os produtos.", botao: "Sim, cancelar" }))) { s.value = antes; return; }
    s.disabled = true;
    const { error } = await sb.from(loja ? "orders" : "custom_requests").update({ status: s.value }).eq("id", item.id);
    s.disabled = false;
    if (error) { s.value = antes; return toast("Erro: " + error.message); }
    item.status = s.value;
    const pagos = ["pago", "enviado", "entregue"];
    if (loja && pagos.includes(s.value) !== pagos.includes(antes)) {
      toast(pagos.includes(s.value) ? "Status atualizado — estoque baixado" : "Status atualizado — estoque devolvido");
      produtos = null;
    } else toast("Status atualizado");
    desenharPedidos();
    atualizarContadores();
  }

  // =====================================================================
  //  CONFIGURAÇÕES
  // =====================================================================
  function paginaConfig() {
    cabecalho("engrenagem", "Configurações", "Sua conta e informações da loja.");
    pagina.innerHTML = `
      <div class="grid-dash">
        <section class="painel">
          <div class="titulo-bloco"><span class="ico">${ic("pessoas", 28)}</span><div><h2>Sua conta</h2><p>${esc(email)}</p></div></div>
          <form id="form-senha" class="campos" style="max-width:460px">
            <div class="campo"><label for="s1">Nova senha</label><input id="s1" type="password" minlength="8" required autocomplete="new-password"></div>
            <div class="campo"><label for="s2">Confirmar nova senha</label><input id="s2" type="password" minlength="8" required autocomplete="new-password"></div>
            <p class="erro" id="erro-senha" role="alert"></p>
            <div><button class="btn btn-azul" type="submit">Alterar senha</button></div>
          </form>
        </section>
        <section class="painel">
          <div class="titulo-bloco"><span class="ico">${ic("cubo", 28)}</span><div><h2>Loja</h2><p>Informações gerais</p></div></div>
          <div class="campos">
            <p>Endereço da loja: <a href="/" target="_blank" rel="noopener" style="color:var(--azul2)">${esc(location.origin)}</a></p>
            <p style="color:var(--txt2)">WhatsApp, valor do frete e Instagram ficam no arquivo <code>js/config.js</code>. O frete também está na função <code>create_order</code> do Supabase — mude nos dois lugares.</p>
            <p style="color:var(--txt2)">Para dar acesso ao painel a outra pessoa, crie o usuário no Supabase (Authentication → Users) e adicione na tabela <code>admins</code>.</p>
          </div>
        </section>
      </div>`;
    $("form-senha").onsubmit = async (e) => {
      e.preventDefault();
      const s1 = $("s1").value, s2 = $("s2").value, erro = $("erro-senha");
      if (s1.length < 8) { erro.textContent = "A senha precisa ter pelo menos 8 caracteres."; return; }
      if (s1 !== s2) { erro.textContent = "As senhas não são iguais."; return; }
      erro.textContent = "";
      const { error } = await sb.auth.updateUser({ password: s1 });
      if (error) { erro.textContent = "Erro: " + error.message; return; }
      e.target.reset();
      toast("Senha alterada ✓");
    };
  }

  // ---------- Início ----------
  render();
  atualizarContadores();
})();
