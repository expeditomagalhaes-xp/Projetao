// =====================================================================
// Pegue e Monte · app mobile-first em JavaScript puro
// Cobre RF01–RF15 e aplica RN01–RN07 (as regras também são checadas no servidor)
// =====================================================================
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const tela = $("#tela");

const STATUS = {
  RESERVADA: "Reservada", RETIRADA: "Retirada", DEVOLVIDA: "Devolvida",
  DEVOLVIDA_COM_OCORRENCIA: "Com ocorrência",
};
const MOMENTO = { ATENDIMENTO: "Atendimento", RETIRADA: "Retirada", DEVOLUCAO: "Devolução" };
const CONDICOES = "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.";

// ---------------- utilidades ----------------
async function api(caminho, opcoes = {}) {
  if (window.MODO_DEMO) {
    try { return await window.demoApi(caminho, opcoes); } catch (e) { throw new Error(e.message); }
  }
  const r = await fetch("/api" + caminho, {
    headers: { "Content-Type": "application/json" }, ...opcoes,
    body: opcoes.body ? JSON.stringify(opcoes.body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erro || "Falha na comunicação com o servidor.");
  return d;
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const paraData = s => new Date(String(s).replace(" ", "T"));
const pad = n => String(n).padStart(2, "0");
const sqlData = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hojeSql = () => sqlData(new Date());
const dataCurta = s => s ? paraData(s.length === 10 ? s + " 12:00" : s).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).replace(".", "") : "—";
const hora = s => s ? s.slice(11, 16) : "";
const dataHora = s => s ? `${dataCurta(s)} · ${hora(s)}` : "—";
const dinheiro = v => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const tag = st => `<span class="tag ${st}">${STATUS[st] || st}</span>`;
const soDigitos = t => String(t || "").replace(/\D/g, "");
const linkZap = (tel, texto = "") => `https://wa.me/55${soDigitos(tel)}${texto ? "?text=" + encodeURIComponent(texto) : ""}`;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function toast(msg, tipo = "") {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast " + tipo; t.hidden = false;
  clearTimeout(t._t); t._t = setTimeout(() => (t.hidden = true), 3800);
}
function barra({ titulo, sub = "", voltar = null, acao = "" }) {
  $("#titulo").textContent = titulo;
  $("#subtitulo").textContent = sub;
  document.title = titulo + " · Pegue e Monte";
  const v = $("#voltar");
  v.hidden = !voltar;
  v.onclick = () => (typeof voltar === "function" ? voltar() : (location.hash = voltar));
  $("#barraAcao").innerHTML = acao;
}
function rodape(html) {
  $(".rodape-acao")?.remove();
  if (!html) return;
  const d = document.createElement("div");
  d.className = "rodape-acao"; d.innerHTML = html;
  document.querySelector(".app").appendChild(d);
}
const carregando = () => (tela.innerHTML = '<div class="esqueleto"></div><div class="esqueleto"></div><div class="esqueleto"></div>');

// folha inferior
function abrirFolha(titulo, html, aoMontar) {
  $("#folhaTitulo").textContent = titulo;
  $("#folhaCorpo").innerHTML = html;
  $("#folha").hidden = false; $("#folhaFundo").hidden = false;
  aoMontar?.($("#folhaCorpo"));
  setTimeout(() => $("#folhaCorpo").querySelector("input, select, textarea")?.focus(), 60);
}
function fecharFolha() { $("#folha").hidden = true; $("#folhaFundo").hidden = true; }
$("#folhaFechar").onclick = fecharFolha;
$("#folhaFundo").onclick = fecharFolha;
document.addEventListener("keydown", e => { if (e.key === "Escape") fecharFolha(); });
function confirmar(titulo, texto, rotulo, aoConfirmar, perigo = false) {
  abrirFolha(titulo, `<p class="dica" style="margin-bottom:18px">${texto}</p>
    <div class="btns"><button class="btn sec" id="cNao">Cancelar</button><button class="btn ${perigo ? "perigo" : ""}" id="cSim">${rotulo}</button></div>`, c => {
    c.querySelector("#cNao").onclick = fecharFolha;
    c.querySelector("#cSim").onclick = async () => { fecharFolha(); await aoConfirmar(); };
  });
}
// controle −/+ ; devolve o html e liga os eventos depois com ligarPassos
const passoHtml = (id, valor, max, min = 0) =>
  `<div class="passo" data-passo="${id}" data-min="${min}" data-max="${max}"><button type="button" data-d="-1" aria-label="Diminuir" ${valor <= min ? "disabled" : ""}>−</button><output>${valor}</output><button type="button" data-d="1" aria-label="Aumentar" ${valor >= max ? "disabled" : ""}>+</button></div>`;
function ligarPassos(raiz, aoMudar) {
  raiz.querySelectorAll("[data-passo]").forEach(p => {
    p.querySelectorAll("button").forEach(b => (b.onclick = () => {
      const out = p.querySelector("output");
      const min = Number(p.dataset.min), max = Number(p.dataset.max);
      const v = Math.min(max, Math.max(min, Number(out.textContent) + Number(b.dataset.d)));
      out.textContent = v;
      p.querySelector('[data-d="-1"]').disabled = v <= min;
      p.querySelector('[data-d="1"]').disabled = v >= max;
      aoMudar(p.dataset.passo, v);
    }));
  });
}
async function atualizarContador() {
  try {
    const abertas = await api("/ocorrencias?situacao=abertas");
    const c = $("#contOc"); c.hidden = !abertas.length; c.textContent = abertas.length;
  } catch { /* contador é opcional */ }
}

// ---------------- rotas ----------------
const ROTAS = [
  [/^agenda$/, agenda, "agenda"], [/^reservas$/, reservas, "reservas"], [/^reserva-(\d+)$/, detalheReserva, "reservas"],
  [/^retirada-(\d+)$/, retirada, null], [/^devolucao-(\d+)$/, devolucao, null],
  [/^nova$/, nova, "nova"], [/^ocorrencias$/, ocorrencias, "ocorrencias"],
  [/^mais$/, cadastros, "mais"], [/^clientes$/, clientes, "mais"], [/^cliente-(\d+)$/, detalheCliente, "mais"],
  [/^pecas$/, pecas, "mais"], [/^kits$/, kits, "mais"], [/^disponibilidade$/, disponibilidade, "mais"],
];
async function navegar() {
  const h = location.hash.slice(1) || "agenda";
  fecharFolha(); rodape("");
  for (const [re, fn, aba] of ROTAS) {
    const m = h.match(re);
    if (!m) continue;
    document.body.classList.toggle("sem-abas", aba === null);
    $$(".abas a").forEach(a => a.classList.toggle("ativa", a.dataset.aba === aba));
    window.scrollTo(0, 0);
    carregando();
    try { await fn(m[1] ? Number(m[1]) : undefined); }
    catch (e) { tela.innerHTML = `<div class="vazio"><b>Não foi possível carregar.</b><br>${esc(e.message)}</div>`; }
    tela.focus({ preventScroll: true });
    return;
  }
  location.hash = "agenda";
}
window.addEventListener("hashchange", navegar);

// =====================================================================
// AGENDA: o que a família precisa fazer, por dia
// =====================================================================
async function agenda() {
  barra({ titulo: "Agenda", sub: new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) });
  const [todas, abertas] = await Promise.all([api("/reservas"), api("/ocorrencias?situacao=abertas")]);
  const agora = new Date();
  const eventos = [
    ...todas.filter(r => r.status === "RESERVADA").map(r => ({ r, quando: r.data_hora_retirada, tipo: "retirada" })),
    ...todas.filter(r => r.status === "RETIRADA").map(r => ({ r, quando: r.data_hora_devolucao, tipo: "devolucao" })),
  ].sort((a, b) => a.quando.localeCompare(b.quando));
  const conta = st => todas.filter(r => r.status === st).length;

  const porDia = {};
  eventos.forEach(e => { (porDia[e.quando.slice(0, 10)] ??= []).push(e); });
  const amanha = sqlData(new Date(agora.getTime() + 864e5));
  const rotuloDia = d => d < hojeSql() ? "Atrasadas" : d === hojeSql() ? "Hoje" : d === amanha ? "Amanhã" : dataCurta(d);

  tela.innerHTML = `
    <div class="resumo">
      <a href="#reservas" data-filtro="RESERVADA"><b>${conta("RESERVADA")}</b><span>a retirar</span></a>
      <a href="#reservas" data-filtro="RETIRADA"><b>${conta("RETIRADA")}</b><span>em festa</span></a>
      <a href="#ocorrencias" class="${abertas.length ? "alerta" : ""}"><b>${abertas.length}</b><span>ocorrências</span></a>
    </div>
    ${eventos.length ? Object.entries(porDia).map(([dia, evs]) => `
      <p class="dia">${rotuloDia(dia)}</p>
      <div class="lista">${evs.map(({ r, quando, tipo }) => `
        <a class="cartao evento toque ${paraData(quando) < agora ? "atrasado" : ""}" href="#${tipo === "retirada" ? "retirada" : "devolucao"}-${r.id_reserva}">
          <div class="hora">${hora(quando)}<small>${tipo === "retirada" ? "Retira" : "Devolve"}</small></div>
          <div><h3>${esc(r.cliente)}</h3><p>${esc(r.kits || "Peças avulsas")}${r.kits && r.avulsas ? " + avulsas" : ""} · nº ${r.id_reserva}</p></div>
          <span class="tag ${tipo === "retirada" ? "RESERVADA" : "RETIRADA"}">${tipo === "retirada" ? "Retirada" : "Devolução"}</span>
        </a>`).join("")}</div>`).join("")
    : '<div class="vazio" style="margin-top:16px">Nenhuma retirada ou devolução pendente.<br><a class="link" href="#nova">Fazer uma reserva</a></div>'}`;
  tela.querySelectorAll("[data-filtro]").forEach(a => a.addEventListener("click", () => (estadoReservas.status = a.dataset.filtro)));
  atualizarContador();
}

// =====================================================================
// RESERVAS (RF07): busca por cliente, status e período da festa
// =====================================================================
const estadoReservas = { status: "", busca: "", inicio: "", fim: "" };
async function reservas() {
  barra({ titulo: "Reservas", acao: '<button class="barra-acao" id="bFiltro">Período</button>' });
  const todas = await api("/reservas");
  tela.innerHTML = `
    <div class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      <input id="q" type="search" placeholder="Buscar cliente ou nº da reserva" value="${esc(estadoReservas.busca)}" aria-label="Buscar reserva"></div>
    <div class="chips" role="group" aria-label="Filtrar por status">
      ${[["", "Todas"], ...Object.entries(STATUS)].map(([k, v]) => `<button class="chip" data-st="${k}" aria-pressed="${estadoReservas.status === k}">${v}</button>`).join("")}
    </div>
    <p class="dica" id="periodoAtivo" style="margin-bottom:10px"></p>
    <div class="lista" id="lista"></div>`;
  const desenhar = () => {
    const q = estadoReservas.busca.trim().toLowerCase();
    const rows = todas.filter(r => (!estadoReservas.status || r.status === estadoReservas.status)
      && (!q || r.cliente.toLowerCase().includes(q) || String(r.id_reserva) === q)
      && (!estadoReservas.inicio || r.data_festa >= estadoReservas.inicio)
      && (!estadoReservas.fim || r.data_festa <= estadoReservas.fim));
    $("#periodoAtivo").innerHTML = estadoReservas.inicio || estadoReservas.fim
      ? `Festas de ${estadoReservas.inicio ? dataCurta(estadoReservas.inicio) : "…"} até ${estadoReservas.fim ? dataCurta(estadoReservas.fim) : "…"} · <button class="link" id="limpaP">limpar</button>` : "";
    $("#limpaP") && ($("#limpaP").onclick = () => { estadoReservas.inicio = estadoReservas.fim = ""; desenhar(); });
    $("#lista").innerHTML = rows.length ? rows.map(cartaoReserva).join("") : '<div class="vazio">Nenhuma reserva encontrada.</div>';
  };
  $("#q").oninput = e => { estadoReservas.busca = e.target.value; desenhar(); };
  tela.querySelectorAll("[data-st]").forEach(b => (b.onclick = () => {
    estadoReservas.status = b.dataset.st;
    tela.querySelectorAll("[data-st]").forEach(x => x.setAttribute("aria-pressed", x === b));
    desenhar();
  }));
  $("#bFiltro").onclick = () => abrirFolha("Período da festa", `
    <div class="campo"><label for="pi">De</label><input id="pi" type="date" value="${estadoReservas.inicio}"></div>
    <div class="campo"><label for="pf">Até</label><input id="pf" type="date" value="${estadoReservas.fim}"></div>
    <button class="btn" id="aplicar">Aplicar</button>`, c => {
    c.querySelector("#aplicar").onclick = () => { estadoReservas.inicio = c.querySelector("#pi").value; estadoReservas.fim = c.querySelector("#pf").value; fecharFolha(); desenhar(); };
  });
  desenhar();
}
const cartaoReserva = r => `
  <a class="cartao reserva-card toque" href="#reserva-${r.id_reserva}">
    <div class="linha1"><h3>${esc(r.cliente)}</h3>${tag(r.status)}</div>
    <p class="meta">Festa ${dataCurta(r.data_festa)} · retira ${dataHora(r.data_hora_retirada)}</p>
    <p class="meta"><span class="num">nº ${r.id_reserva}</span> · ${esc(r.kits || "Peças avulsas")}${r.kits && r.avulsas ? " + avulsas" : ""}${r.total_pecas ? " · " + plural(Number(r.total_pecas), "peça", "peças") : ""}</p>
  </a>`;

// =====================================================================
// DETALHE DA RESERVA (RF06, RF08, RF09, RN03)
// =====================================================================
function textoLista(r, itens) {
  const grupos = {};
  itens.forEach(i => (grupos[i.origem] ??= []).push(i));
  return `Pegue e Monte · Reserva nº ${r.id_reserva}\nCliente: ${r.cliente}\nRetirada: ${dataHora(r.data_hora_retirada)}\nDevolução: ${dataHora(r.data_hora_devolucao)}\n\n` +
    Object.entries(grupos).map(([g, its]) => `${g}:\n` + its.map(i => `- ${i.quantidade}x ${i.descricao}`).join("\n")).join("\n\n");
}
async function detalheReserva(id) {
  const d = await api("/reservas/" + id);
  const r = d.reserva;
  barra({ titulo: `Reserva nº ${r.id_reserva}`, sub: r.cliente, voltar: "reservas" });
  const etapa = { RESERVADA: 1, RETIRADA: 2, DEVOLVIDA: 3, DEVOLVIDA_COM_OCORRENCIA: 3 }[r.status];
  const grupos = {};
  d.itens.forEach(i => (grupos[i.origem] ??= []).push(i));
  const total = d.itens.reduce((s, i) => s + i.quantidade, 0);
  const momentoPadrao = r.status === "RESERVADA" ? "ATENDIMENTO" : r.status === "RETIRADA" ? "RETIRADA" : "DEVOLUCAO";

  tela.innerHTML = `
    <div class="cartao">
      <div class="linha1" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">${tag(r.status)}<span class="dica">pedido em ${dataCurta(r.data_pedido)}</span></div>
      <div class="trilha">
        <div class="feito">Reservada</div>
        <div class="${etapa >= 2 ? "feito" : ""}">Retirada</div>
        <div class="${r.status === "DEVOLVIDA_COM_OCORRENCIA" ? "problema" : etapa >= 3 ? "feito" : ""}">${r.status === "DEVOLVIDA_COM_OCORRENCIA" ? "Com ocorrência" : "Devolvida"}</div>
      </div>
    </div>

    <div class="secao"><div class="cartao">
      <dl class="info">
        <dt>Cliente</dt><dd>${esc(r.cliente)}</dd>
        <dt>Telefone</dt><dd>${esc(r.telefone)}</dd>
        <dt>Festa</dt><dd>${dataCurta(r.data_festa)}</dd>
        <dt>Retirada</dt><dd>${dataHora(r.data_hora_retirada)}</dd>
        <dt>Devolução</dt><dd>${dataHora(r.data_hora_devolucao)}</dd>
      </dl>
      <div class="contato">
        <a class="btn sec peq" style="flex:1" href="${linkZap(r.telefone, `Olá, ${r.cliente.split(" ")[0]}! Aqui é da Pegue e Monte, sobre a sua reserva nº ${r.id_reserva}.`)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn sec peq" style="flex:1" href="tel:+55${soDigitos(r.telefone)}">Ligar</a>
      </div>
    </div></div>

    <div class="secao">
      <div class="secao-topo"><h2>Lista de reserva · ${plural(total, "peça", "peças")}</h2><button class="link" id="compartilhar">Enviar lista</button></div>
      <div class="cartao">${Object.entries(grupos).map(([g, its]) => `
        <p class="grupo-titulo">${esc(g)}</p>
        ${its.map(i => `<div class="item"><div><h4>${esc(i.descricao)}</h4></div><b>${i.quantidade}×</b></div>`).join("")}`).join("")}
      </div>
    </div>

    ${d.contrato ? `<div class="secao"><div class="secao-topo"><h2>Contrato de locação</h2></div>
      <div class="cartao"><p class="dica" style="margin-bottom:6px">Firmado em ${dataHora(d.contrato.data_hora_assinatura)}</p><p>${esc(d.contrato.condicoes)}</p></div></div>` : ""}

    ${d.ocorrencias.length ? `<div class="secao"><div class="secao-topo"><h2>Ocorrências</h2><a href="#ocorrencias">ver todas</a></div>
      <div class="cartao">${d.ocorrencias.map(o => `<div class="item"><div><h4>${o.quantidade}× ${esc(o.descricao)}</h4>
        <p>${o.tipo === "QUEBRADA" ? "Quebrada" : "Faltando"} · ${dinheiro(o.valor_informado)}</p></div>
        ${o.resolvida ? `<span class="tag ok">Resolvida</span>` : `<span class="tag erro">Em aberto</span>`}</div>`).join("")}</div></div>` : ""}

    <div class="secao"><div class="secao-topo"><h2>Observações</h2></div>
      <div class="cartao">
        ${d.observacoes.length ? d.observacoes.map(o => `<div class="nota"><p class="quando"><span class="tag neutra">${MOMENTO[o.momento]}</span>${dataHora(o.data_hora)}</p><p>${esc(o.texto)}</p></div>`).join("")
          : '<p class="dica">Nenhuma observação ainda.</p>'}
        <button class="btn sec peq" id="novaObs" style="margin-top:12px;width:100%">Adicionar observação</button>
      </div>
    </div>`;

  if (r.status === "RESERVADA") rodape(`<a class="btn laranja" href="#retirada-${r.id_reserva}">Conferir saída e retirar</a>`);
  if (r.status === "RETIRADA") rodape(`<a class="btn laranja" href="#devolucao-${r.id_reserva}">Conferir devolução</a>`);

  $("#compartilhar").onclick = () => {
    const texto = textoLista(r, d.itens);
    abrirFolha("Enviar lista de reserva", `<p class="dica" style="margin-bottom:12px">Use para separar as peças, conferir a saída e a devolução.</p>
      <div class="cartao" style="white-space:pre-wrap;font-size:.85rem;margin-bottom:14px">${esc(texto)}</div>
      <div class="btns"><button class="btn sec" id="copiar">Copiar</button><a class="btn" href="${linkZap(r.telefone, texto)}" target="_blank" rel="noopener">WhatsApp</a></div>`, c => {
      c.querySelector("#copiar").onclick = async () => {
        try { await navigator.clipboard.writeText(texto); toast("Lista copiada.", "ok"); } catch { toast("Não foi possível copiar neste navegador.", "erro"); }
      };
    });
  };
  $("#novaObs").onclick = () => abrirFolha("Nova observação", `
    <div class="campo"><span class="rotulo">Momento</span><div class="seg" role="group">${Object.entries(MOMENTO).map(([k, v]) =>
      `<button type="button" data-m="${k}" aria-pressed="${k === momentoPadrao}">${v}</button>`).join("")}</div></div>
    <div class="campo"><label for="txtObs">Observação</label><textarea id="txtObs" maxlength="500" placeholder="Ex.: cliente pediu para retirar às 15h"></textarea></div>
    <button class="btn" id="salvarObs">Salvar</button>`, c => {
    let momento = momentoPadrao;
    c.querySelectorAll("[data-m]").forEach(b => (b.onclick = () => { momento = b.dataset.m; c.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b)); }));
    c.querySelector("#salvarObs").onclick = async () => {
      const texto = c.querySelector("#txtObs").value.trim();
      if (!texto) return toast("Escreva a observação.", "erro");
      try { await api(`/reservas/${id}/observacoes`, { method: "POST", body: { momento, texto } }); fecharFolha(); toast("Observação salva.", "ok"); detalheReserva(id); }
      catch (e) { toast(e.message, "erro"); }
    };
  });
}

// junta a mesma peça vinda de kits diferentes, para a conferência
function porPeca(itens) {
  const m = {};
  itens.forEach(i => { m[i.id_peca] ??= { id_peca: i.id_peca, descricao: i.descricao, quantidade: 0 }; m[i.id_peca].quantidade += i.quantidade; });
  return Object.values(m).sort((a, b) => a.descricao.localeCompare(b.descricao));
}

// =====================================================================
// RETIRADA: conferência de saída + contrato (RF08, RF09, RF10, RN04)
// =====================================================================
async function retirada(id) {
  const d = await api("/reservas/" + id);
  const r = d.reserva;
  barra({ titulo: "Conferir saída", sub: `Reserva nº ${id} · ${r.cliente}`, voltar: "reserva-" + id });
  if (r.status !== "RESERVADA") {
    tela.innerHTML = `<div class="vazio">Esta reserva está como <b>${STATUS[r.status]}</b> e não pode ser retirada.<br><a class="link" href="#reserva-${id}">Ver reserva</a></div>`;
    return;
  }
  const pecasLista = porPeca(d.itens);
  tela.innerHTML = `
    <div class="cartao">
      <p class="rotulo">Confira cada peça que está saindo</p>
      <div class="progresso"><span id="barraProg" style="width:0%"></span></div>
      <p class="dica" id="txtProg"></p>
    </div>
    <div class="secao"><div class="secao-topo"><h2>Lista de reserva</h2><button class="link" id="todas">Marcar todas</button></div>
      <div class="cartao">${pecasLista.map(p => `
        <label class="confere"><input type="checkbox" data-peca="${p.id_peca}"><span>${esc(p.descricao)}</span><span class="qtd">${p.quantidade}×</span></label>`).join("")}
      </div></div>
    <div class="secao"><div class="secao-topo"><h2>Contrato de locação</h2></div>
      <div class="cartao">
        <div class="campo"><label for="cond">Condições para peças quebradas ou faltando</label><textarea id="cond">${CONDICOES}</textarea></div>
        <label class="marcar"><input type="checkbox" id="assinado"><span>O cliente leu e firmou o contrato. Sem contrato, o material não sai.</span></label>
        <div class="campo" style="margin:14px 0 0"><label for="obsR">Observação da retirada (opcional)</label><input id="obsR" placeholder="Ex.: saída conferida com o cliente"></div>
      </div></div>`;
  rodape(`<p class="resumo-acao" id="motivo"></p><button class="btn laranja" id="confirmar" disabled>Registrar retirada</button>`);
  const caixas = [...tela.querySelectorAll("[data-peca]")];
  const atualizar = () => {
    const ok = caixas.filter(c => c.checked).length;
    $("#barraProg").style.width = (100 * ok / caixas.length) + "%";
    $("#txtProg").textContent = `${ok} de ${caixas.length} peças conferidas`;
    const assinado = $("#assinado").checked, cond = $("#cond").value.trim();
    $("#motivo").textContent = ok < caixas.length ? "Confira todas as peças da lista" : !cond ? "Preencha as condições do contrato" : !assinado ? "Falta o contrato firmado (RN04)" : "Tudo certo para a retirada";
    $("#confirmar").disabled = !(ok === caixas.length && assinado && cond);
  };
  caixas.forEach(c => (c.onchange = atualizar));
  $("#assinado").onchange = atualizar; $("#cond").oninput = atualizar;
  $("#todas").onclick = () => { caixas.forEach(c => (c.checked = true)); atualizar(); };
  $("#confirmar").onclick = async () => {
    try {
      await api(`/reservas/${id}/retirada`, { method: "POST", body: { condicoes: $("#cond").value.trim(), observacao: $("#obsR").value.trim() } });
      toast("Contrato firmado. Reserva retirada.", "ok"); location.hash = "reserva-" + id;
    } catch (e) { toast(e.message, "erro"); }
  };
  atualizar();
}

// =====================================================================
// DEVOLUÇÃO: conferência peça a peça + ocorrências (RF11, RF12, RN05)
// =====================================================================
async function devolucao(id) {
  const d = await api("/reservas/" + id);
  const r = d.reserva;
  barra({ titulo: "Conferir devolução", sub: `Reserva nº ${id} · ${r.cliente}`, voltar: "reserva-" + id });
  if (r.status !== "RETIRADA") {
    tela.innerHTML = `<div class="vazio">Esta reserva está como <b>${STATUS[r.status]}</b>; só reservas retiradas podem ser devolvidas.<br><a class="link" href="#reserva-${id}">Ver reserva</a></div>`;
    return;
  }
  const lista = porPeca(d.itens);
  const estado = Object.fromEntries(lista.map(p => [p.id_peca, { problema: false, quebradas: 0, faltando: 0, vQ: "", vF: "" }]));
  tela.innerHTML = `
    <p class="dica" style="margin-bottom:12px">Para cada peça, marque se voltou inteira. Se não, informe quantas voltaram quebradas ou faltando e o valor passado ao cliente.</p>
    <div class="cartao" id="pecasDev">${lista.map(p => `
      <div class="devolve" data-peca="${p.id_peca}">
        <div class="topo"><div><b>${esc(p.descricao)}</b><p class="dica">saíram ${p.quantidade}</p></div>
          <div class="seg"><button type="button" data-ok aria-pressed="true">Inteira</button><button type="button" class="ruim" data-ruim aria-pressed="false">Problema</button></div></div>
        <div class="problema" hidden>
          <div class="lin"><span>Quebradas</span>${passoHtml(p.id_peca + "-q", 0, p.quantidade)}</div>
          <div class="lin"><span>Valor das quebradas</span><input inputmode="decimal" placeholder="R$ 0,00" data-v="q"></div>
          <div class="lin"><span>Faltando</span>${passoHtml(p.id_peca + "-f", 0, p.quantidade)}</div>
          <div class="lin"><span>Valor das que faltaram</span><input inputmode="decimal" placeholder="R$ 0,00" data-v="f"></div>
        </div>
      </div>`).join("")}
    </div>
    <div class="campo" style="margin-top:14px"><label for="obsD">Observação da devolução (opcional)</label><input id="obsD" placeholder="Ex.: cliente avisado dos valores na hora"></div>`;
  rodape(`<p class="resumo-acao" id="resumoDev"></p><button class="btn laranja" id="confirmar">Registrar devolução</button>`);

  const num = v => Number(String(v).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3})/g, "").replace(",", "."));
  const max = id_p => lista.find(p => p.id_peca == id_p).quantidade;
  const atualizar = () => {
    const ocs = [];
    let falta = "";
    for (const p of lista) {
      const e = estado[p.id_peca];
      if (!e.problema) continue;
      if (e.quebradas + e.faltando > p.quantidade) falta = `${p.descricao}: quebradas + faltando passa do que saiu`;
      if (e.quebradas) { if (!(num(e.vQ) >= 0) || e.vQ === "") falta ||= `Informe o valor das quebradas de ${p.descricao}`; ocs.push({ id_peca: p.id_peca, tipo: "QUEBRADA", quantidade: e.quebradas, valor: num(e.vQ) }); }
      if (e.faltando) { if (!(num(e.vF) >= 0) || e.vF === "") falta ||= `Informe o valor das que faltaram de ${p.descricao}`; ocs.push({ id_peca: p.id_peca, tipo: "FALTANDO", quantidade: e.faltando, valor: num(e.vF) }); }
      if (!e.quebradas && !e.faltando) falta ||= `Indique quantas peças de ${p.descricao} tiveram problema`;
    }
    const totalV = ocs.reduce((s, o) => s + (o.valor || 0), 0);
    $("#resumoDev").textContent = falta || (ocs.length ? `${plural(ocs.length, "ocorrência", "ocorrências")} · ${dinheiro(totalV)} · ficará Com ocorrência` : "Tudo voltou inteiro · ficará Devolvida");
    $("#confirmar").disabled = !!falta;
    return ocs;
  };
  tela.querySelectorAll(".devolve").forEach(bl => {
    const idp = bl.dataset.peca, e = estado[idp], box = bl.querySelector(".problema");
    bl.querySelector("[data-ok]").onclick = () => { e.problema = false; box.hidden = true; bl.querySelector("[data-ok]").setAttribute("aria-pressed", true); bl.querySelector("[data-ruim]").setAttribute("aria-pressed", false); atualizar(); };
    bl.querySelector("[data-ruim]").onclick = () => { e.problema = true; box.hidden = false; bl.querySelector("[data-ok]").setAttribute("aria-pressed", false); bl.querySelector("[data-ruim]").setAttribute("aria-pressed", true); atualizar(); };
    bl.querySelector('[data-v="q"]').oninput = ev => { e.vQ = ev.target.value; atualizar(); };
    bl.querySelector('[data-v="f"]').oninput = ev => { e.vF = ev.target.value; atualizar(); };
  });
  ligarPassos(tela, (chave, v) => { const [idp, t] = chave.split("-"); estado[idp][t === "q" ? "quebradas" : "faltando"] = v; atualizar(); });
  $("#confirmar").onclick = () => {
    const ocs = atualizar();
    const fazer = async () => {
      try {
        const resp = await api(`/reservas/${id}/devolucao`, { method: "POST", body: { ocorrencias: ocs, observacao: $("#obsD").value.trim() } });
        toast(resp.status === "DEVOLVIDA" ? "Devolução registrada. Peças liberadas." : "Devolução registrada com ocorrência.", "ok");
        location.hash = "reserva-" + id;
      } catch (err) { toast(err.message, "erro"); }
    };
    if (ocs.length) confirmar("Registrar ocorrências?", `${plural(ocs.length, "ocorrência", "ocorrências")} no total de <b>${dinheiro(ocs.reduce((s, o) => s + o.valor, 0))}</b>. As peças ficam fora das reservas até o conserto ou a reposição.`, "Registrar", fazer);
    else fazer();
  };
  void max;
  atualizar();
}

// =====================================================================
// NOVA RESERVA em 4 etapas (RF04, RF05, RN01, RN02, RN07)
// =====================================================================
let rascunho = null;
const novoRascunho = () => ({ etapa: 1, festa: "", retData: "", retHora: "15:00", devData: "", devHora: "17:00", kits: [], pecas: {}, id_cliente: null, observacao: "", disp: null });
async function nova() {
  rascunho ??= novoRascunho();
  const etapas = [null, etapaPeriodo, etapaItens, etapaCliente, etapaRevisao];
  const nomes = ["", "Período", "Kits e peças", "Cliente", "Revisão"];
  barra({ titulo: "Nova reserva", sub: `Etapa ${rascunho.etapa} de 4 · ${nomes[rascunho.etapa]}`,
    voltar: rascunho.etapa > 1 ? () => { rascunho.etapa--; nova(); } : null,
    acao: rascunho.etapa > 1 || rascunho.festa ? '<button class="barra-acao" id="recomecar">Limpar</button>' : "" });
  $("#recomecar") && ($("#recomecar").onclick = () => confirmar("Limpar reserva?", "Os dados preenchidos serão descartados.", "Limpar", () => { rascunho = novoRascunho(); nova(); }));
  rodape("");
  const topo = `<div class="etapas">${[1, 2, 3, 4].map(i => `<span class="${i <= rascunho.etapa ? "feita" : ""}"></span>`).join("")}</div>`;
  await etapas[rascunho.etapa](topo);
  window.scrollTo(0, 0);
}
const retirada_ = () => `${rascunho.retData} ${rascunho.retHora}:00`;
const devolucao_ = () => `${rascunho.devData} ${rascunho.devHora}:00`;

async function etapaPeriodo(topo) {
  tela.innerHTML = `${topo}
    <div class="cartao">
      <div class="campo"><label for="festa">Data da festa</label><input id="festa" type="date" value="${rascunho.festa}" min="${hojeSql()}"></div>
      <p class="rotulo" style="margin-bottom:6px">Retirada</p>
      <div class="dupla"><div class="campo"><input id="retData" type="date" aria-label="Data da retirada" value="${rascunho.retData}"></div><div class="campo"><input id="retHora" type="time" aria-label="Hora da retirada" value="${rascunho.retHora}"></div></div>
      <p class="rotulo" style="margin-bottom:6px">Devolução</p>
      <div class="dupla"><div class="campo"><input id="devData" type="date" aria-label="Data da devolução" value="${rascunho.devData}"></div><div class="campo"><input id="devHora" type="time" aria-label="Hora da devolução" value="${rascunho.devHora}"></div></div>
      <p class="erro-campo" id="erroP"></p>
      <p class="dica">Ao escolher a festa, sugerimos retirar na véspera e devolver no dia seguinte. A disponibilidade é calculada para esse período.</p>
    </div>`;
  rodape('<button class="btn" id="seguir">Ver o que está livre</button>');
  const campos = ["festa", "retData", "retHora", "devData", "devHora"];
  const validar = () => {
    campos.forEach(c => (rascunho[c] = $("#" + c).value));
    let msg = "";
    if (!rascunho.festa || !rascunho.retData || !rascunho.devData || !rascunho.retHora || !rascunho.devHora) msg = "Preencha a festa, a retirada e a devolução.";
    else if (devolucao_() <= retirada_()) msg = "A devolução precisa ser depois da retirada.";
    else if (rascunho.festa < rascunho.retData || rascunho.festa > rascunho.devData) msg = "A festa precisa estar entre a retirada e a devolução.";
    $("#erroP").textContent = msg && rascunho.festa ? msg : "";
    $("#seguir").disabled = !!msg;
    return !msg;
  };
  $("#festa").onchange = e => {
    const f = new Date(e.target.value + "T12:00");
    if (!isNaN(f)) {
      $("#retData").value = sqlData(new Date(f.getTime() - 864e5));
      $("#devData").value = sqlData(new Date(f.getTime() + 864e5));
    }
    validar();
  };
  campos.slice(1).forEach(c => ($("#" + c).oninput = validar));
  $("#seguir").onclick = () => { if (validar()) { rascunho.etapa = 2; rascunho.disp = null; nova(); } };
  validar();
}

async function etapaItens(topo) {
  const [disp, kitsLista] = await Promise.all([
    api(`/disponibilidade?inicio=${encodeURIComponent(retirada_())}&fim=${encodeURIComponent(devolucao_())}`), api("/kits")]);
  rascunho.disp = disp;
  const livre = Object.fromEntries(disp.pecas.map(p => [p.id_peca, p]));
  const dispKit = Object.fromEntries(disp.kits.map(k => [k.id_kit, k]));
  rascunho.kits = rascunho.kits.filter(k => dispKit[k]?.disponivel);
  const precisa = () => {
    const n = {};
    rascunho.kits.forEach(id => kitsLista.find(k => k.id_kit === id).pecas.forEach(p => (n[p.id_peca] = (n[p.id_peca] || 0) + p.quantidade)));
    Object.entries(rascunho.pecas).forEach(([id, q]) => (n[id] = (n[id] || 0) + q));
    return n;
  };
  const doKit = idp => rascunho.kits.reduce((s, id) => s + (kitsLista.find(k => k.id_kit === id).pecas.find(p => p.id_peca == idp)?.quantidade || 0), 0);
  let filtro = "";

  tela.innerHTML = `${topo}
    <p class="dica" style="margin-bottom:12px">Livre de <b>${dataHora(retirada_())}</b> a <b>${dataHora(devolucao_())}</b>.</p>
    <div class="secao"><div class="secao-topo"><h2>Kits</h2></div><div class="lista" id="kitsOp"></div></div>
    <div class="secao"><div class="secao-topo"><h2>Peças avulsas</h2></div>
      <div class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="qPeca" type="search" placeholder="Buscar peça" aria-label="Buscar peça"></div>
      <div class="cartao" id="pecasOp"></div></div>`;
  rodape('<p class="resumo-acao" id="resumoItens"></p><button class="btn" id="seguir">Escolher cliente</button>');

  const desenharKits = () => {
    $("#kitsOp").innerHTML = kitsLista.map(k => {
      const dk = dispKit[k.id_kit], marcado = rascunho.kits.includes(k.id_kit);
      return `<div class="cartao kit-opcao" role="checkbox" tabindex="0" data-kit="${k.id_kit}" aria-checked="${marcado}" aria-disabled="${!dk.disponivel}">
        <span class="marcador"></span>
        <div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><h3>${esc(k.nome)}</h3>
          ${dk.disponivel ? '<span class="tag ok">Livre</span>' : '<span class="tag erro">Indisponível</span>'}</div>
          <p>${dk.disponivel ? esc(k.pecas.map(p => `${p.quantidade}× ${p.descricao}`).join(", ")) : "Falta: " + esc(dk.faltam.join("; "))}</p></div></div>`;
    }).join("");
    $("#kitsOp").querySelectorAll("[data-kit]").forEach(c => {
      const alternar = () => {
        if (c.getAttribute("aria-disabled") === "true") return toast("Esse kit não está livre no período. Ofereça outro kit, peça ou data.", "erro");
        const id = Number(c.dataset.kit);
        rascunho.kits = rascunho.kits.includes(id) ? rascunho.kits.filter(x => x !== id) : [...rascunho.kits, id];
        // ajusta avulsas que passariam do saldo
        Object.keys(rascunho.pecas).forEach(idp => { const lim = livre[idp].livre - doKit(idp); if (rascunho.pecas[idp] > lim) rascunho.pecas[idp] = Math.max(0, lim); if (!rascunho.pecas[idp]) delete rascunho.pecas[idp]; });
        desenharKits(); desenharPecas(); resumo();
      };
      c.onclick = alternar;
      c.onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); alternar(); } };
    });
  };
  const desenharPecas = () => {
    const f = filtro.toLowerCase();
    const lista = disp.pecas.filter(p => !f || p.descricao.toLowerCase().includes(f));
    $("#pecasOp").innerHTML = lista.length ? lista.map(p => {
      const sobra = Math.max(0, p.livre - doKit(p.id_peca));
      const q = rascunho.pecas[p.id_peca] || 0;
      return `<div class="item"><div><h4>${esc(p.descricao)}</h4><p>${sobra > 0 ? `${sobra} livre${sobra > 1 ? "s" : ""}` : "sem saldo no período"}${doKit(p.id_peca) ? ` · ${doKit(p.id_peca)} no kit` : ""}</p></div>
        ${passoHtml(p.id_peca, q, Math.max(q, sobra))}</div>`;
    }).join("") : '<p class="dica">Nenhuma peça encontrada.</p>';
    ligarPassos($("#pecasOp"), (idp, v) => { if (v) rascunho.pecas[idp] = v; else delete rascunho.pecas[idp]; resumo(); });
  };
  const resumo = () => {
    const n = precisa();
    const totalP = Object.values(n).reduce((s, v) => s + v, 0);
    const excede = Object.entries(n).filter(([id, q]) => livre[id].livre < q);
    const nAv = Object.keys(rascunho.pecas).length;
    $("#resumoItens").textContent = excede.length ? "Passou do saldo: " + excede.map(([id]) => livre[id].descricao).join(", ")
      : totalP ? `${plural(rascunho.kits.length, "kit", "kits")} · ${plural(nAv, "peça avulsa", "peças avulsas")} · ${totalP} peças no total` : "Escolha ao menos um kit ou uma peça";
    $("#seguir").disabled = !totalP || excede.length > 0;
  };
  $("#qPeca").oninput = e => { filtro = e.target.value; desenharPecas(); };
  $("#seguir").onclick = () => { rascunho.etapa = 3; nova(); };
  desenharKits(); desenharPecas(); resumo();
}

async function etapaCliente(topo) {
  const lista = await api("/clientes");
  let filtro = "";
  tela.innerHTML = `${topo}
    <div class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="qCli" type="search" placeholder="Nome ou telefone" aria-label="Buscar cliente"></div>
    <button class="btn sec" id="novoCli" style="margin-bottom:12px">+ Cadastrar cliente novo</button>
    <div class="lista" id="clis"></div>`;
  rodape('<p class="resumo-acao" id="cliSel"></p><button class="btn" id="seguir">Revisar reserva</button>');
  const desenhar = () => {
    const f = filtro.toLowerCase(), fd = soDigitos(filtro);
    const rows = lista.filter(c => !f || c.nome.toLowerCase().includes(f) || (fd && soDigitos(c.telefone).includes(fd)));
    $("#clis").innerHTML = rows.length ? rows.map(c => `
      <div class="cartao kit-opcao" role="radio" tabindex="0" data-cli="${c.id_cliente}" aria-checked="${rascunho.id_cliente === c.id_cliente}">
        <span class="marcador" style="border-radius:50%"></span>
        <div><h3>${esc(c.nome)}</h3><p>${esc(c.telefone)} · ${plural(c.reservas, "reserva", "reservas")}</p></div></div>`).join("")
      : '<div class="vazio">Nenhum cliente encontrado. Cadastre um cliente novo.</div>';
    $("#clis").querySelectorAll("[data-cli]").forEach(el => {
      const sel = () => { rascunho.id_cliente = Number(el.dataset.cli); desenhar(); };
      el.onclick = sel; el.onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); sel(); } };
    });
    const c = lista.find(x => x.id_cliente === rascunho.id_cliente);
    $("#cliSel").textContent = c ? `Cliente: ${c.nome}` : "Selecione o cliente";
    $("#seguir").disabled = !c;
  };
  $("#qCli").oninput = e => { filtro = e.target.value; desenhar(); };
  $("#novoCli").onclick = () => formCliente(null, async novo => {
    lista.push({ ...novo, reservas: 0 }); lista.sort((a, b) => a.nome.localeCompare(b.nome));
    rascunho.id_cliente = novo.id_cliente; desenhar();
  });
  $("#seguir").onclick = () => { rascunho.etapa = 4; nova(); };
  desenhar();
}

async function etapaRevisao(topo) {
  const [kitsLista, clientesLista] = await Promise.all([api("/kits"), api("/clientes")]);
  const c = clientesLista.find(x => x.id_cliente === rascunho.id_cliente);
  const nomes = Object.fromEntries(rascunho.disp.pecas.map(p => [p.id_peca, p.descricao]));
  const linhas = [];
  rascunho.kits.forEach(id => { const k = kitsLista.find(x => x.id_kit === id); k.pecas.forEach(p => linhas.push([k.nome, p.descricao, p.quantidade])); });
  Object.entries(rascunho.pecas).forEach(([id, q]) => linhas.push(["Avulsa", nomes[id], q]));
  const grupos = {};
  linhas.forEach(([g, d, q]) => (grupos[g] ??= []).push([d, q]));
  tela.innerHTML = `${topo}
    <div class="cartao"><dl class="info">
      <dt>Cliente</dt><dd>${esc(c.nome)}</dd><dt>Telefone</dt><dd>${esc(c.telefone)}</dd>
      <dt>Festa</dt><dd>${dataCurta(rascunho.festa)}</dd><dt>Retirada</dt><dd>${dataHora(retirada_())}</dd><dt>Devolução</dt><dd>${dataHora(devolucao_())}</dd>
    </dl></div>
    <div class="secao"><div class="secao-topo"><h2>Lista de reserva</h2><button class="link" id="editarItens">Alterar</button></div>
      <div class="cartao">${Object.entries(grupos).map(([g, its]) => `<p class="grupo-titulo">${esc(g)}</p>${its.map(([d, q]) => `<div class="item"><h4>${esc(d)}</h4><b>${q}×</b></div>`).join("")}`).join("")}</div>
      <p class="dica" style="margin-top:8px">A lista fica gravada peça a peça; se o kit mudar depois, esta reserva não muda.</p></div>
    <div class="secao"><div class="campo"><label for="obsN">Observação do atendimento (opcional)</label><input id="obsN" value="${esc(rascunho.observacao)}" placeholder="Ex.: pedido pelo Instagram"></div></div>`;
  rodape('<button class="btn laranja" id="registrar">Registrar reserva</button>');
  $("#editarItens").onclick = () => { rascunho.etapa = 2; nova(); };
  $("#obsN").oninput = e => (rascunho.observacao = e.target.value);
  $("#registrar").onclick = async () => {
    $("#registrar").disabled = true;
    try {
      const r = await api("/reservas", { method: "POST", body: {
        id_cliente: rascunho.id_cliente, data_festa: rascunho.festa, retirada: retirada_(), devolucao: devolucao_(),
        kits: rascunho.kits, pecas: Object.entries(rascunho.pecas).map(([id_peca, quantidade]) => ({ id_peca: Number(id_peca), quantidade })),
        observacao: rascunho.observacao.trim() } });
      rascunho = null;
      toast(`Reserva nº ${r.id_reserva} registrada.`, "ok");
      location.hash = "reserva-" + r.id_reserva;
    } catch (e) {
      $("#registrar").disabled = false;
      toast(e.message, "erro");
      if (/indispon/i.test(e.message)) { rascunho.etapa = 2; nova(); }
    }
  };
}

// =====================================================================
// OCORRÊNCIAS (RF13, RF14, RF15, RN06)
// =====================================================================
const estadoOc = { situacao: "abertas", busca: "" };
async function ocorrencias() {
  barra({ titulo: "Ocorrências", sub: "Peças quebradas ou faltando" });
  const todas = await api("/ocorrencias");
  tela.innerHTML = `
    <div class="chips" role="group" aria-label="Situação">
      ${[["abertas", "Em aberto"], ["resolvidas", "Resolvidas"], ["", "Todas"]].map(([k, v]) => `<button class="chip" data-s="${k}" aria-pressed="${estadoOc.situacao === k}">${v}</button>`).join("")}
    </div>
    <div class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="qOc" type="search" placeholder="Cliente ou peça" value="${esc(estadoOc.busca)}" aria-label="Buscar ocorrência"></div>
    <p class="dica" id="totOc" style="margin-bottom:10px"></p>
    <div class="lista" id="listaOc"></div>`;
  const desenhar = () => {
    const f = estadoOc.busca.toLowerCase();
    const rows = todas.filter(o => (estadoOc.situacao === "abertas" ? !o.resolvida : estadoOc.situacao === "resolvidas" ? o.resolvida : true)
      && (!f || o.cliente.toLowerCase().includes(f) || o.descricao.toLowerCase().includes(f)));
    $("#totOc").textContent = rows.length ? `${plural(rows.length, "ocorrência", "ocorrências")} · ${dinheiro(rows.reduce((s, o) => s + Number(o.valor_informado), 0))} informados` : "";
    $("#listaOc").innerHTML = rows.length ? rows.map(o => `
      <div class="cartao">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
          <div><h3 style="font-size:1rem">${o.quantidade}× ${esc(o.descricao)}</h3>
          <p class="dica">${esc(o.cliente)} · <a class="link" href="#reserva-${o.id_reserva}">reserva nº ${o.id_reserva}</a></p></div>
          <span class="tag ${o.tipo === "QUEBRADA" ? "aviso" : "erro"}">${o.tipo === "QUEBRADA" ? "Quebrada" : "Faltando"}</span>
        </div>
        <p class="dica" style="margin-top:6px">${dinheiro(o.valor_informado)} · registrada ${dataCurta(o.data_registro)}${o.resolvida ? ` · resolvida ${dataCurta(o.data_resolucao)}` : ""}</p>
        ${o.resolvida ? "" : `<div class="btns" style="margin-top:12px">
          ${o.tipo === "QUEBRADA" ? `<button class="btn peq" data-res="${o.id_ocorrencia}" data-forma="CONSERTADA">Peça consertada</button>` : ""}
          <button class="btn sec peq" data-res="${o.id_ocorrencia}" data-forma="REPOSTA">Peça reposta</button></div>`}
      </div>`).join("") : `<div class="vazio">${estadoOc.situacao === "abertas" ? "Nenhuma ocorrência em aberto. Todas as peças estão disponíveis." : "Nenhuma ocorrência encontrada."}</div>`;
    $("#listaOc").querySelectorAll("[data-res]").forEach(b => (b.onclick = () => {
      const o = todas.find(x => x.id_ocorrencia == b.dataset.res);
      const cons = b.dataset.forma === "CONSERTADA";
      confirmar(cons ? "Peça consertada?" : "Peça reposta?",
        `${o.quantidade}× ${esc(o.descricao)} volta a ficar disponível para novas reservas e a ocorrência é encerrada.`, "Confirmar", async () => {
          try { await api(`/ocorrencias/${o.id_ocorrencia}/resolver`, { method: "POST", body: { forma: b.dataset.forma } });
            toast("Ocorrência encerrada. Peça disponível.", "ok"); ocorrencias(); atualizarContador(); }
          catch (e) { toast(e.message, "erro"); }
        });
    }));
  };
  tela.querySelectorAll("[data-s]").forEach(b => (b.onclick = () => { estadoOc.situacao = b.dataset.s; tela.querySelectorAll("[data-s]").forEach(x => x.setAttribute("aria-pressed", x === b)); desenhar(); }));
  $("#qOc").oninput = e => { estadoOc.busca = e.target.value; desenhar(); };
  desenhar();
}

// =====================================================================
// CADASTROS
// =====================================================================
async function cadastros() {
  barra({ titulo: "Cadastros" });
  const [cl, pc, kt] = await Promise.all([api("/clientes"), api("/pecas"), api("/kits")]);
  tela.innerHTML = `<div class="lista">
    <a class="cartao menu-item toque" href="#disponibilidade"><span class="ic">◷</span><div><h3>Disponibilidade</h3><p>O que está livre num período</p></div></a>
    <a class="cartao menu-item toque" href="#clientes"><span class="ic">☺</span><div><h3>Clientes</h3><p>${plural(cl.length, "cliente", "clientes")}</p></div></a>
    <a class="cartao menu-item toque" href="#pecas"><span class="ic">▦</span><div><h3>Peças</h3><p>${plural(pc.length, "peça", "peças")} · ${pc.reduce((s, p) => s + p.quantidade_estoque, 0)} unidades</p></div></a>
    <a class="cartao menu-item toque" href="#kits"><span class="ic">✦</span><div><h3>Kits</h3><p>${plural(kt.length, "kit", "kits")}</p></div></a>
  </div>
  ${window.MODO_DEMO ? `<div class="secao"><div class="cartao"><p class="dica" style="margin-bottom:10px">Modo demonstração: os dados ficam só neste aparelho.</p>
    <button class="btn sec" id="resetDemo">Restaurar dados de exemplo</button></div></div>` : ""}`;
  $("#resetDemo") && ($("#resetDemo").onclick = () => confirmar("Restaurar dados?", "Tudo o que você alterou será desfeito.", "Restaurar", () => { window.demoReset(); rascunho = null; toast("Dados de exemplo restaurados.", "ok"); navegar(); atualizarContador(); }, true));
}

// ---------- clientes (RF01) ----------
function formCliente(c, aoSalvar) {
  abrirFolha(c ? "Alterar cliente" : "Novo cliente", `
    <div class="campo"><label for="fNome">Nome</label><input id="fNome" autocomplete="name" value="${esc(c?.nome || "")}"></div>
    <div class="campo"><label for="fTel">Telefone (WhatsApp)</label><input id="fTel" type="tel" inputmode="tel" placeholder="(81) 99999-0000" value="${esc(c?.telefone || "")}"></div>
    <div class="campo"><label for="fInsta">Instagram (opcional)</label><input id="fInsta" placeholder="@perfil" value="${esc(c?.instagram || "")}"></div>
    <button class="btn" id="fSalvar">Salvar</button>`, cx => {
    const tel = cx.querySelector("#fTel");
    tel.oninput = () => {
      const d = soDigitos(tel.value).slice(0, 11);
      tel.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    };
    cx.querySelector("#fSalvar").onclick = async () => {
      const body = { nome: cx.querySelector("#fNome").value.trim(), telefone: tel.value.trim(), instagram: cx.querySelector("#fInsta").value.trim() };
      if (!body.nome || soDigitos(body.telefone).length < 10) return toast("Informe o nome e um telefone com DDD.", "erro");
      try {
        if (c) { await api("/clientes/" + c.id_cliente, { method: "PUT", body }); aoSalvar({ ...c, ...body }); }
        else { const r = await api("/clientes", { method: "POST", body }); aoSalvar({ id_cliente: r.id_cliente, ...body }); }
        fecharFolha(); toast("Cliente salvo.", "ok");
      } catch (e) { toast(e.message, "erro"); }
    };
  });
}
async function clientes() {
  barra({ titulo: "Clientes", voltar: "mais", acao: '<button class="barra-acao" id="novoC">+ Novo</button>' });
  const lista = await api("/clientes");
  tela.innerHTML = `<div class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="qC" type="search" placeholder="Nome ou telefone" aria-label="Buscar cliente"></div><div class="lista" id="lc"></div>`;
  const desenhar = (f = "") => {
    const fl = f.toLowerCase(), fd = soDigitos(f);
    const rows = lista.filter(c => !f || c.nome.toLowerCase().includes(fl) || (fd && soDigitos(c.telefone).includes(fd)));
    $("#lc").innerHTML = rows.length ? rows.map(c => `<a class="cartao reserva-card toque" href="#cliente-${c.id_cliente}">
      <div class="linha1"><h3>${esc(c.nome)}</h3><span class="tag neutra">${plural(c.reservas, "reserva", "reservas")}</span></div>
      <p class="meta">${esc(c.telefone)}${c.instagram ? " · " + esc(c.instagram) : ""}</p></a>`).join("") : '<div class="vazio">Nenhum cliente encontrado.</div>';
  };
  $("#qC").oninput = e => desenhar(e.target.value);
  $("#novoC").onclick = () => formCliente(null, () => clientes());
  desenhar();
}
async function detalheCliente(id) {
  const [lista, res, ocs] = await Promise.all([api("/clientes"), api("/reservas?id_cliente=" + id), api("/ocorrencias")]);
  const c = lista.find(x => x.id_cliente === id);
  if (!c) throw new Error("Cliente não encontrado.");
  const minhasOc = ocs.filter(o => res.some(r => r.id_reserva === o.id_reserva));
  barra({ titulo: c.nome, voltar: "clientes", acao: '<button class="barra-acao" id="editC">Alterar</button>' });
  tela.innerHTML = `
    <div class="cartao"><dl class="info"><dt>Telefone</dt><dd>${esc(c.telefone)}</dd><dt>Instagram</dt><dd>${esc(c.instagram || "—")}</dd>
      <dt>Reservas</dt><dd>${res.length}</dd><dt>Ocorrências</dt><dd>${minhasOc.length}${minhasOc.length ? " · " + dinheiro(minhasOc.reduce((s, o) => s + Number(o.valor_informado), 0)) : ""}</dd></dl>
      <div class="contato"><a class="btn sec peq" style="flex:1" href="${linkZap(c.telefone)}" target="_blank" rel="noopener">WhatsApp</a><a class="btn sec peq" style="flex:1" href="tel:+55${soDigitos(c.telefone)}">Ligar</a></div></div>
    <div class="secao"><div class="secao-topo"><h2>Reservas</h2></div><div class="lista">${res.length ? res.map(cartaoReserva).join("") : '<div class="vazio">Nenhuma reserva ainda.</div>'}</div></div>`;
  rodape('<button class="btn laranja" id="reservarC">Nova reserva para este cliente</button>');
  $("#reservarC").onclick = () => { rascunho = novoRascunho(); rascunho.id_cliente = id; location.hash = "nova"; };
  $("#editC").onclick = () => formCliente(c, () => detalheCliente(id));
}

// ---------- peças (RF02) ----------
async function pecas() {
  barra({ titulo: "Peças", voltar: "mais", acao: '<button class="barra-acao" id="novaP">+ Nova</button>' });
  const lista = await api("/pecas");
  tela.innerHTML = `<div class="busca"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="qP" type="search" placeholder="Buscar peça" aria-label="Buscar peça"></div><div class="cartao" id="lp"></div>`;
  const desenhar = (f = "") => {
    const rows = lista.filter(p => p.descricao.toLowerCase().includes(f.toLowerCase()));
    $("#lp").innerHTML = rows.length ? rows.map(p => `<div class="item toque" data-p="${p.id_peca}" role="button" tabindex="0">
      <div><h4>${esc(p.descricao)}</h4><p>${p.quantidade_estoque} em estoque${p.em_ocorrencia ? ` · <span style="color:var(--erro)">${p.em_ocorrencia} em ocorrência</span>` : ""}</p></div>
      <span class="link">Alterar</span></div>`).join("") : '<p class="dica">Nenhuma peça encontrada.</p>';
    $("#lp").querySelectorAll("[data-p]").forEach(el => (el.onclick = () => formPeca(lista.find(p => p.id_peca == el.dataset.p))));
  };
  const formPeca = p => {
    let estoque = p?.quantidade_estoque ?? 1;
    abrirFolha(p ? "Alterar peça" : "Nova peça", `
      <div class="campo"><label for="pDesc">Descrição</label><input id="pDesc" maxlength="150" value="${esc(p?.descricao || "")}" placeholder="Ex.: Bandeja espelhada"></div>
      <div class="campo"><span class="rotulo">Quantidade em estoque</span>${passoHtml("est", estoque, 999)}</div>
      ${p?.em_ocorrencia ? `<p class="dica" style="margin-bottom:14px">${p.em_ocorrencia} unidade(s) presas em ocorrência não contam como livres até o conserto ou a reposição.</p>` : ""}
      <button class="btn" id="pSalvar">Salvar</button>`, cx => {
      ligarPassos(cx, (k, v) => (estoque = v));
      cx.querySelector("#pSalvar").onclick = async () => {
        const body = { descricao: cx.querySelector("#pDesc").value.trim(), quantidade_estoque: estoque };
        if (!body.descricao) return toast("Informe a descrição.", "erro");
        try { await api(p ? "/pecas/" + p.id_peca : "/pecas", { method: p ? "PUT" : "POST", body }); fecharFolha(); toast("Peça salva.", "ok"); pecas(); }
        catch (e) { toast(e.message, "erro"); }
      };
    });
  };
  $("#qP").oninput = e => desenhar(e.target.value);
  $("#novaP").onclick = () => formPeca(null);
  desenhar();
}

// ---------- kits (RF03, RN02) ----------
async function kits() {
  barra({ titulo: "Kits", voltar: "mais", acao: '<button class="barra-acao" id="novoK">+ Novo</button>' });
  const [lista, ps] = await Promise.all([api("/kits"), api("/pecas")]);
  tela.innerHTML = `<p class="dica" style="margin-bottom:12px">Alterar um kit não muda as reservas já feitas: cada reserva guarda a sua própria lista.</p>
    <div class="lista">${lista.map(k => `<div class="cartao toque" data-k="${k.id_kit}" role="button" tabindex="0">
      <div style="display:flex;justify-content:space-between;align-items:center"><h3 style="font-size:1rem">${esc(k.nome)}</h3><span class="link">Alterar</span></div>
      <p class="dica" style="margin-top:4px">${esc(k.pecas.map(p => `${p.quantidade}× ${p.descricao}`).join(" · "))}</p></div>`).join("")}</div>`;
  const formKit = k => {
    let comp = k ? k.pecas.map(p => ({ id_peca: p.id_peca, quantidade: p.quantidade })) : [];
    abrirFolha(k ? "Alterar kit" : "Novo kit", `
      <div class="campo"><label for="kNome">Nome do kit</label><input id="kNome" maxlength="80" value="${esc(k?.nome || "")}" placeholder="Ex.: Kit Circo"></div>
      <p class="rotulo">Peças do kit</p><div id="kComp"></div>
      <div class="dupla" style="margin-top:10px"><div class="campo" style="margin:0"><select id="kAdd" aria-label="Peça para adicionar"><option value="">Adicionar peça…</option>
        ${ps.map(p => `<option value="${p.id_peca}">${esc(p.descricao)}</option>`).join("")}</select></div>
        <button class="btn sec" id="kAddBtn" type="button">Adicionar</button></div>
      <button class="btn" id="kSalvar" style="margin-top:16px">Salvar kit</button>`, cx => {
      const desenhar = () => {
        cx.querySelector("#kComp").innerHTML = comp.length ? comp.map(c => `<div class="item"><div><h4>${esc(ps.find(p => p.id_peca === c.id_peca).descricao)}</h4></div>
          <div style="display:flex;gap:6px;align-items:center">${passoHtml(c.id_peca, c.quantidade, 99, 0)}</div></div>`).join("")
          : '<p class="dica">Nenhuma peça ainda.</p>';
        ligarPassos(cx.querySelector("#kComp"), (idp, v) => {
          if (v === 0) comp = comp.filter(c => c.id_peca != idp); else comp.find(c => c.id_peca == idp).quantidade = v;
          if (v === 0) desenhar();
        });
      };
      cx.querySelector("#kAddBtn").onclick = () => {
        const id = Number(cx.querySelector("#kAdd").value);
        if (!id) return;
        const ja = comp.find(c => c.id_peca === id);
        if (ja) ja.quantidade++; else comp.push({ id_peca: id, quantidade: 1 });
        cx.querySelector("#kAdd").value = ""; desenhar();
      };
      cx.querySelector("#kSalvar").onclick = async () => {
        const nome = cx.querySelector("#kNome").value.trim();
        if (!nome || !comp.length) return toast("Informe o nome e ao menos uma peça.", "erro");
        try { await api(k ? "/kits/" + k.id_kit : "/kits", { method: k ? "PUT" : "POST", body: { nome, pecas: comp } }); fecharFolha(); toast("Kit salvo.", "ok"); kits(); }
        catch (e) { toast(e.message, "erro"); }
      };
      desenhar();
    });
  };
  tela.querySelectorAll("[data-k]").forEach(el => (el.onclick = () => formKit(lista.find(k => k.id_kit == el.dataset.k))));
  $("#novoK").onclick = () => formKit(null);
}

// ---------- disponibilidade (RF04, RN01) ----------
async function disponibilidade() {
  barra({ titulo: "Disponibilidade", voltar: "mais" });
  const am = new Date(Date.now() + 864e5), dep = new Date(Date.now() + 3 * 864e5);
  tela.innerHTML = `<div class="cartao">
      <p class="rotulo" style="margin-bottom:6px">Retirada</p>
      <div class="dupla"><div class="campo"><input id="dI" type="date" value="${sqlData(am)}" aria-label="Data da retirada"></div><div class="campo"><input id="hI" type="time" value="15:00" aria-label="Hora da retirada"></div></div>
      <p class="rotulo" style="margin-bottom:6px">Devolução</p>
      <div class="dupla"><div class="campo"><input id="dF" type="date" value="${sqlData(dep)}" aria-label="Data da devolução"></div><div class="campo"><input id="hF" type="time" value="17:00" aria-label="Hora da devolução"></div></div>
      <button class="btn" id="consultar">Consultar</button></div>
    <div id="resDisp"></div>`;
  $("#consultar").onclick = async () => {
    const ini = `${$("#dI").value} ${$("#hI").value}:00`, fim = `${$("#dF").value} ${$("#hF").value}:00`;
    if (fim <= ini) return toast("A devolução precisa ser depois da retirada.", "erro");
    const d = await api(`/disponibilidade?inicio=${encodeURIComponent(ini)}&fim=${encodeURIComponent(fim)}`);
    $("#resDisp").innerHTML = `
      <div class="secao"><div class="secao-topo"><h2>Kits</h2></div><div class="lista">${d.kits.map(k => `<div class="cartao">
        <div style="display:flex;justify-content:space-between;gap:8px"><h3 style="font-size:1rem">${esc(k.nome)}</h3>${k.disponivel ? '<span class="tag ok">Pode oferecer</span>' : '<span class="tag erro">Indisponível</span>'}</div>
        ${k.disponivel ? "" : `<p class="dica" style="margin-top:4px">Falta: ${esc(k.faltam.join("; "))}</p>`}</div>`).join("")}</div></div>
      <div class="secao"><div class="secao-topo"><h2>Peças</h2></div>
        <p class="legenda"><span><i style="background:var(--ok)"></i>livre</span><span><i style="background:#8fa7d8"></i>reservada no período</span><span><i style="background:var(--erro)"></i>em ocorrência</span></p>
        <div class="cartao" style="margin-top:8px">${d.pecas.map(p => `<div class="item" style="grid-template-columns:1fr">
          <div style="display:flex;justify-content:space-between"><h4>${esc(p.descricao)}</h4><b style="color:${p.livre <= 0 ? "var(--erro)" : p.livre === 1 ? "var(--aviso)" : "var(--ok)"}">${Math.max(0, p.livre)} de ${p.estoque}</b></div>
          <div class="medidor"><i class="m-livre" style="width:${100 * Math.max(0, p.livre) / Math.max(1, p.estoque)}%"></i><i class="m-res" style="width:${100 * p.reservada / Math.max(1, p.estoque)}%"></i><i class="m-oc" style="width:${100 * p.em_ocorrencia / Math.max(1, p.estoque)}%"></i></div></div>`).join("")}</div></div>`;
  };
  $("#consultar").click();
}

// ---------------- início ----------------
navegar();
atualizarContador();
