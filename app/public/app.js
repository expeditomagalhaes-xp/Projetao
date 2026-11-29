// =====================================================================
// Pegue e Monte · app mobile-first e responsivo em JavaScript puro
// Cobre RF01–RF15 e aplica RN01–RN07 em paridade com o servidor Node puro
// =====================================================================
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const tela = $("#tela");

const STATUS = {
  RESERVADA: "Reservada",
  RETIRADA: "Retirada",
  DEVOLVIDA: "Devolvida",
  DEVOLVIDA_COM_OCORRENCIA: "Com ocorrência",
};
const MOMENTO = { ATENDIMENTO: "Atendimento", RETIRADA: "Retirada", DEVOLUCAO: "Devolução" };
// RF14 / RF15: como a ocorrência foi encerrada
const FORMA_RESOLUCAO = { CONSERTADA: "consertada", REPOSTA: "reposta" };
const textoResolucao = o => `${FORMA_RESOLUCAO[o.forma_resolucao] || "resolvida"} em ${dataCurta(o.data_resolucao)}`;
const CONDICOES = "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.";

const ICONES = {
  lupa: '<svg class="ic-lupa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  zap: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12.5 7.5L4 20l1-3.5A8.5 8.5 0 1 1 20 11.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  tel: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6.6 4h3l1.4 4.2-2 1.6a13 13 0 0 0 5.2 5.2l1.6-2L20 14.4v3A2.6 2.6 0 0 1 17.2 20 15.2 15.2 0 0 1 4 6.8 2.6 2.6 0 0 1 6.6 4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  alerta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l9 16h-18z"/><path d="M12 10v4.2M12 16.9v.3"/></svg>',
  agenda: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.8l3.2 1.9"/></svg>',
  clientes: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5a7 7 0 0 1 14 0"/></svg>',
  pecas: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/></svg>',
  kits: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>',
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.8-5"/></svg>',
};

// ---------------- utilidades ----------------
async function api(caminho, opcoes = {}) {
  if (window.MODO_DEMO) {
    try { return await window.demoApi(caminho, opcoes); } catch (e) { throw new Error(e.message); }
  }
  const r = await fetch("/api" + caminho, {
    headers: { "Content-Type": "application/json" },
    ...opcoes,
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
const vazioHtml = (icone, titulo, sub = "", cta = "") => `
  <div class="vazio">
    <span class="vazio-ic">${icone}</span>
    <strong>${titulo}</strong>
    ${sub ? `<p class="dica">${sub}</p>` : ""}
    ${cta}
  </div>`;

function buscaHtml(id, placeholder, valor = "", aria = "Buscar") {
  return `<div class="busca">${ICONES.lupa}<input id="${id}" type="search" placeholder="${esc(placeholder)}" value="${esc(valor)}" aria-label="${esc(aria)}"><button type="button" class="busca-limpar" data-limpar="${id}" aria-label="Limpar busca" ${valor ? "" : "hidden"}>✕</button></div>`;
}
function ligarBusca(id, aoMudar) {
  const inp = $("#" + id);
  const btn = document.querySelector(`[data-limpar="${id}"]`);
  if (!inp) return;
  const sync = () => { if (btn) btn.hidden = !inp.value; aoMudar(inp.value); };
  inp.oninput = sync;
  if (btn) btn.onclick = () => { inp.value = ""; sync(); inp.focus(); };
}

async function copiarTexto(texto) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* fallback abaixo */ }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = texto;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function toast(msg, tipo = "") {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast " + tipo;
  t.hidden = false;
  clearTimeout(t._t);
  t._t = setTimeout(() => (t.hidden = true), 3800);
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
  d.className = "rodape-acao";
  d.innerHTML = `<div class="rodape-acao-interno">${html}</div>`;
  document.querySelector(".app").appendChild(d);
}

function carregando(comKpis = false) {
  tela.innerHTML = `<div class="esqueleto-wrap">
    ${comKpis ? '<div class="esqueleto-kpis"><div class="esqueleto"></div><div class="esqueleto"></div><div class="esqueleto"></div></div>' : ""}
    <div class="esqueleto alto"></div><div class="esqueleto"></div><div class="esqueleto"></div>
  </div>`;
}

// ---------------- modo demonstração (banner + status sidebar) ----------------
function atualizarStatusAmbiente() {
  const banner = $("#bannerDemo");
  const statusEl = $("#sidebarStatus");
  if (banner) banner.hidden = !window.MODO_DEMO;
  if (statusEl) {
    statusEl.innerHTML = window.MODO_DEMO
      ? `<span class="status-ponto demo">Modo demonstração</span><span>Dados de exemplo salvos só neste navegador.</span><button type="button" class="link" id="sidebarReset" style="padding:2px 0;min-height:auto">Restaurar exemplo</button>`
      : `<span class="status-ponto">Banco MySQL ativo</span><span>Operação em tempo real (Node.js puro).</span>`;
    const btn = $("#sidebarReset");
    if (btn) btn.onclick = confirmarResetDemo;
  }
}

function confirmarResetDemo() {
  confirmar("Restaurar dados de exemplo?", "Todas as alterações feitas no modo demonstração serão desfeitas.", "Restaurar", () => {
    window.demoReset();
    rascunho = null;
    toast("Dados de exemplo restaurados.", "ok");
    navegar();
    atualizarContador();
  }, true);
}
$("#bannerReset") && ($("#bannerReset").onclick = confirmarResetDemo);

// ---------------- bottom sheet / modal ----------------
function abrirFolha(titulo, html, aoMontar) {
  $("#folhaTitulo").textContent = titulo;
  $("#folhaCorpo").innerHTML = html;
  $("#folha").hidden = false;
  $("#folhaFundo").hidden = false;
  document.body.style.overflow = "hidden";
  aoMontar?.($("#folhaCorpo"));
  setTimeout(() => $("#folhaCorpo").querySelector("input, select, textarea")?.focus(), 60);
}
function fecharFolha() {
  $("#folha").hidden = true;
  $("#folhaFundo").hidden = true;
  document.body.style.overflow = "";
}
$("#folhaFechar").onclick = fecharFolha;
$("#folhaFundo").onclick = fecharFolha;
document.addEventListener("keydown", e => { if (e.key === "Escape") fecharFolha(); });

function confirmar(titulo, texto, rotulo, aoConfirmar, perigo = false) {
  abrirFolha(titulo, `<p class="dica" style="margin-bottom:18px">${texto}</p>
    <div class="btns"><button class="btn sec" type="button" id="cNao">Cancelar</button><button class="btn ${perigo ? "perigo" : ""}" type="button" id="cSim">${rotulo}</button></div>`, c => {
    c.querySelector("#cNao").onclick = fecharFolha;
    c.querySelector("#cSim").onclick = async () => { fecharFolha(); await aoConfirmar(); };
  });
}

// controle −/+ acessível (>= 44px)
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
    for (const id of ["#contOc", "#contOcDesk"]) {
      const c = $(id);
      if (!c) continue;
      c.hidden = !abertas.length;
      c.textContent = abertas.length;
    }
  } catch { /* contador é opcional */ }
}

// ---------------- roteamento ----------------
// [regex, handler, abaAtiva, telaEstreita]
const ROTAS = [
  [/^agenda$/, agenda, "agenda", false],
  [/^reservas$/, reservas, "reservas", false],
  [/^reserva-(\d+)$/, detalheReserva, "reservas", false],
  [/^retirada-(\d+)$/, retirada, null, true],
  [/^devolucao-(\d+)$/, devolucao, null, true],
  [/^nova$/, nova, "nova", true],
  [/^ocorrencias$/, ocorrencias, "ocorrencias", false],
  [/^mais$/, cadastros, "mais", false],
  [/^clientes$/, clientes, "mais", false],
  [/^cliente-(\d+)$/, detalheCliente, "mais", false],
  [/^pecas$/, pecas, "mais", false],
  [/^kits$/, kits, "mais", false],
  [/^disponibilidade$/, disponibilidade, "disponibilidade", false],
];

async function navegar() {
  const h = location.hash.slice(1) || "agenda";
  fecharFolha();
  rodape("");
  for (const [re, fn, aba, estreita] of ROTAS) {
    const m = h.match(re);
    if (!m) continue;
    document.body.classList.toggle("sem-abas", aba === null);
    document.body.classList.toggle("tela-estreita", Boolean(estreita));
    const abaMobile = aba === "disponibilidade" ? "mais" : aba;
    $$(".abas a").forEach(a => a.classList.toggle("ativa", a.dataset.aba === abaMobile));
    $$(".sidebar a[data-aba]").forEach(a => a.classList.toggle("ativa", a.dataset.aba === aba));
    window.scrollTo(0, 0);
    carregando(aba === "agenda");
    try {
      await fn(m[1] ? Number(m[1]) : undefined);
    } catch (e) {
      tela.innerHTML = vazioHtml(
        ICONES.alerta,
        "Não foi possível carregar os dados",
        esc(e.message),
        '<button type="button" class="btn sec peq" id="tentarNovamente">Tentar novamente</button>'
      );
      $("#tentarNovamente") && ($("#tentarNovamente").onclick = navegar);
    }
    tela.focus({ preventScroll: true });
    return;
  }
  location.hash = "agenda";
}
window.addEventListener("hashchange", navegar);

$("#atualizar").onclick = async () => {
  const btn = $("#atualizar");
  btn.classList.add("girando");
  await navegar();
  atualizarContador();
  setTimeout(() => btn.classList.remove("girando"), 250);
};

// =====================================================================
// AGENDA: resumo operacional + retiradas e devoluções por dia
// =====================================================================
const estadoAgenda = { filtro: "todos" };
async function agenda() {
  const hojeExtenso = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  barra({ titulo: "Agenda", sub: hojeExtenso.charAt(0).toUpperCase() + hojeExtenso.slice(1) });
  const [resumo, todas] = await Promise.all([api("/resumo"), api("/reservas")]);
  const agora = new Date();
  const statusMap = Object.fromEntries((resumo.status || []).map(s => [s.status, Number(s.qtd)]));
  const qtdReservadas = statusMap.RESERVADA || 0;
  const qtdRetiradas = statusMap.RETIRADA || 0;
  const qtdAbertas = Number(resumo.ocorrenciasAbertas || 0);

  const todosEventos = [
    ...todas.filter(r => r.status === "RESERVADA").map(r => ({ r, quando: r.data_hora_retirada, tipo: "retirada" })),
    ...todas.filter(r => r.status === "RETIRADA").map(r => ({ r, quando: r.data_hora_devolucao, tipo: "devolucao" })),
  ].sort((a, b) => a.quando.localeCompare(b.quando));

  const atrasados = todosEventos.filter(e => paraData(e.quando) < agora).length;

  tela.innerHTML = `
    <div class="resumo">
      <a href="#reservas" class="kpi-retirar" data-filtro="RESERVADA"><b>${qtdReservadas}</b><span>A retirar</span></a>
      <a href="#reservas" class="kpi-festa" data-filtro="RETIRADA"><b>${qtdRetiradas}</b><span>Em festa</span></a>
      <a href="#ocorrencias" class="${qtdAbertas ? "alerta" : ""}"><b>${qtdAbertas}</b><span>Ocorrências</span></a>
    </div>
    ${atrasados ? `<div class="aviso-atraso">${ICONES.alerta}<span>${plural(atrasados, "pendência em atraso", "pendências em atraso")} — toque para conferir</span></div>` : ""}
    <div class="chips" style="margin-top:14px" role="group" aria-label="Filtrar agenda">
      ${[
        ["todos", "Tudo", todosEventos.length],
        ["retirada", "Retiradas", todosEventos.filter(e => e.tipo === "retirada").length],
        ["devolucao", "Devoluções", todosEventos.filter(e => e.tipo === "devolucao").length],
      ].map(([k, rotulo, qtd]) => `<button type="button" class="chip" data-ag="${k}" aria-pressed="${estadoAgenda.filtro === k}">${rotulo}<span class="chip-qtd">${qtd}</span></button>`).join("")}
    </div>
    <div id="listaAgenda"></div>`;

  const desenhar = () => {
    const eventos = todosEventos.filter(e => estadoAgenda.filtro === "todos" || e.tipo === estadoAgenda.filtro);
    if (!eventos.length) {
      $("#listaAgenda").innerHTML = vazioHtml(
        ICONES.agenda,
        "Nenhuma retirada ou devolução pendente",
        "Quando novas reservas forem registradas, os horários aparecerão organizados por dia.",
        '<a class="btn laranja peq" href="#nova">+ Nova reserva</a>'
      );
      return;
    }
    const porDia = {};
    eventos.forEach(e => {
      const chave = paraData(e.quando) < agora ? "0000-atrasadas" : e.quando.slice(0, 10);
      (porDia[chave] ??= []).push(e);
    });
    const amanha = sqlData(new Date(agora.getTime() + 864e5));
    const rotuloDia = d => d === "0000-atrasadas" ? "Em atraso" : d === hojeSql() ? "Hoje" : d === amanha ? "Amanhã" : dataCurta(d);

    $("#listaAgenda").innerHTML = Object.entries(porDia).map(([dia, evs]) => `
      <p class="dia ${dia === "0000-atrasadas" ? "atrasado-titulo" : ""}">${rotuloDia(dia)} · ${evs.length}</p>
      <div class="lista grade-2">${evs.map(({ r, quando, tipo }) => {
        const atrasado = paraData(quando) < agora;
        const msgZap = tipo === "retirada"
          ? `Olá, ${r.cliente.split(" ")[0]}! Lembrando da retirada da sua reserva nº ${r.id_reserva} (${dataHora(r.data_hora_retirada)}).`
          : `Olá, ${r.cliente.split(" ")[0]}! Sobre a devolução da reserva nº ${r.id_reserva} (${dataHora(r.data_hora_devolucao)}).`;
        return `<div class="evento-wrap ${atrasado ? "atrasado" : ""}">
          <a class="evento" href="#${tipo === "retirada" ? "retirada" : "devolucao"}-${r.id_reserva}">
            <div class="hora">${hora(quando)}<small>${atrasado ? dataCurta(quando) : (tipo === "retirada" ? "Retira" : "Devolve")}</small></div>
            <div style="min-width:0">
              <h3>${esc(r.cliente)}</h3>
              <p>${esc(r.kits || "Peças avulsas")}${r.kits && r.avulsas ? " + avulsas" : ""} · nº ${r.id_reserva}</p>
            </div>
            <span class="tag ${atrasado ? "erro" : (tipo === "retirada" ? "RESERVADA" : "RETIRADA")}">${tipo === "retirada" ? "Retirada" : "Devolução"}</span>
          </a>
          <a class="evento-zap" href="${linkZap(r.telefone, msgZap)}" target="_blank" rel="noopener" aria-label="Falar com ${esc(r.cliente)} no WhatsApp" title="WhatsApp">${ICONES.zap}</a>
        </div>`;
      }).join("")}</div>`).join("");
  };

  tela.querySelectorAll("[data-filtro]").forEach(a => a.addEventListener("click", () => (estadoReservas.status = a.dataset.filtro)));
  tela.querySelectorAll("[data-ag]").forEach(b => (b.onclick = () => {
    estadoAgenda.filtro = b.dataset.ag;
    tela.querySelectorAll("[data-ag]").forEach(x => x.setAttribute("aria-pressed", x === b));
    desenhar();
  }));
  desenhar();
  atualizarContador();
}

// =====================================================================
// RESERVAS (RF07): busca por cliente/nº, status com contagens e período
// =====================================================================
const estadoReservas = { status: "", busca: "", inicio: "", fim: "" };

const cartaoReserva = r => `
  <a class="cartao reserva-card toque" href="#reserva-${r.id_reserva}">
    <div class="linha1"><h3>${esc(r.cliente)}</h3>${tag(r.status)}</div>
    <p class="meta">Festa ${dataCurta(r.data_festa)} · retira ${dataHora(r.data_hora_retirada)}</p>
    <p class="meta"><span class="num">nº ${r.id_reserva}</span> · ${esc(r.kits || "Peças avulsas")}${r.kits && r.avulsas ? " + avulsas" : ""}${r.total_pecas ? " · " + plural(Number(r.total_pecas), "peça", "peças") : ""}</p>
  </a>`;

async function reservas() {
  barra({ titulo: "Reservas", acao: '<button type="button" class="barra-acao" id="bFiltro">Período</button>' });
  const todas = await api("/reservas");
  const contagens = { "": todas.length };
  Object.keys(STATUS).forEach(k => (contagens[k] = todas.filter(r => r.status === k).length));

  tela.innerHTML = `
    ${buscaHtml("q", "Buscar por cliente ou nº da reserva", estadoReservas.busca, "Buscar reserva")}
    <div class="chips" role="group" aria-label="Filtrar por status">
      ${[["", "Todas"], ...Object.entries(STATUS)].map(([k, v]) =>
        `<button type="button" class="chip" data-st="${k}" aria-pressed="${estadoReservas.status === k}">${v}<span class="chip-qtd">${contagens[k] || 0}</span></button>`
      ).join("")}
    </div>
    <p class="dica" id="periodoAtivo" style="margin-bottom:10px"></p>
    <div class="lista grade-2" id="lista"></div>`;

  const desenhar = () => {
    const q = estadoReservas.busca.trim().toLowerCase();
    const rows = todas.filter(r =>
      (!estadoReservas.status || r.status === estadoReservas.status) &&
      (!q || r.cliente.toLowerCase().includes(q) || String(r.id_reserva) === q) &&
      (!estadoReservas.inicio || r.data_festa >= estadoReservas.inicio) &&
      (!estadoReservas.fim || r.data_festa <= estadoReservas.fim)
    );
    $("#periodoAtivo").innerHTML = estadoReservas.inicio || estadoReservas.fim
      ? `Festas de <strong>${estadoReservas.inicio ? dataCurta(estadoReservas.inicio) : "…"}</strong> até <strong>${estadoReservas.fim ? dataCurta(estadoReservas.fim) : "…"}</strong> · <button type="button" class="link" id="limpaP" style="padding:0;min-height:auto">limpar filtro</button>`
      : `${plural(rows.length, "reserva encontrada", "reservas encontradas")}`;
    $("#limpaP") && ($("#limpaP").onclick = () => { estadoReservas.inicio = estadoReservas.fim = ""; desenhar(); });
    $("#lista").innerHTML = rows.length
      ? rows.map(cartaoReserva).join("")
      : `<div style="grid-column:1/-1">${vazioHtml(ICONES.agenda, "Nenhuma reserva encontrada", "Tente limpar a busca ou escolher outro status.")}</div>`;
  };

  ligarBusca("q", val => { estadoReservas.busca = val; desenhar(); });
  tela.querySelectorAll("[data-st]").forEach(b => (b.onclick = () => {
    estadoReservas.status = b.dataset.st;
    tela.querySelectorAll("[data-st]").forEach(x => x.setAttribute("aria-pressed", x === b));
    desenhar();
  }));
  $("#bFiltro").onclick = () => {
    const agora = new Date();
    const mais7 = sqlData(new Date(agora.getTime() + 7 * 864e5));
    const mais30 = sqlData(new Date(agora.getTime() + 30 * 864e5));
    const fimMes = sqlData(new Date(agora.getFullYear(), agora.getMonth() + 1, 0));
    abrirFolha("Filtrar por data da festa", `
      <div class="atalhos-row">
        <button type="button" class="atalho-pill" data-atalho="7">Próximos 7 dias</button>
        <button type="button" class="atalho-pill" data-atalho="mes">Este mês</button>
        <button type="button" class="atalho-pill" data-atalho="30">Próximos 30 dias</button>
      </div>
      <div class="campo"><label for="pi">De</label><input id="pi" type="date" value="${estadoReservas.inicio}"></div>
      <div class="campo"><label for="pf">Até</label><input id="pf" type="date" value="${estadoReservas.fim}"></div>
      <div class="btns">
        <button type="button" class="btn sec" id="limparModal">Limpar</button>
        <button type="button" class="btn" id="aplicar">Aplicar</button>
      </div>`, c => {
      c.querySelectorAll("[data-atalho]").forEach(btn => (btn.onclick = () => {
        c.querySelector("#pi").value = hojeSql();
        c.querySelector("#pf").value = btn.dataset.atalho === "7" ? mais7 : btn.dataset.atalho === "mes" ? fimMes : mais30;
      }));
      c.querySelector("#limparModal").onclick = () => { estadoReservas.inicio = estadoReservas.fim = ""; fecharFolha(); desenhar(); };
      c.querySelector("#aplicar").onclick = () => {
        estadoReservas.inicio = c.querySelector("#pi").value;
        estadoReservas.fim = c.querySelector("#pf").value;
        fecharFolha();
        desenhar();
      };
    });
  };
  desenhar();
}

// =====================================================================
// DETALHE DA RESERVA (RF06, RF08, RF09, RN03, RN07)
// =====================================================================
function textoLista(r, itens) {
  const grupos = {};
  itens.forEach(i => (grupos[i.origem] ??= []).push(i));
  return `Pegue e Monte · Reserva nº ${r.id_reserva}\nCliente: ${r.cliente}\nFesta: ${dataCurta(r.data_festa)}\nRetirada: ${dataHora(r.data_hora_retirada)}\nDevolução: ${dataHora(r.data_hora_devolucao)}\n\n` +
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
  // RF06/RN03: retirada e devolução só podem ser anotadas depois que aconteceram
  const momentoPermitido = m => m === "ATENDIMENTO"
    || (m === "RETIRADA" && r.status !== "RESERVADA")
    || (m === "DEVOLUCAO" && r.status.startsWith("DEVOLVIDA"));

  tela.innerHTML = `
    <div class="detalhe-grid">
      <div class="detalhe-col">
        <div class="cartao">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px">
            ${tag(r.status)}
            <span class="dica">Pedido em ${dataCurta(r.data_pedido)}</span>
          </div>
          <div class="trilha">
            <div class="feito">Reservada</div>
            <div class="${etapa >= 2 ? "feito" : ""}">Retirada</div>
            <div class="${r.status === "DEVOLVIDA_COM_OCORRENCIA" ? "problema" : etapa >= 3 ? "feito" : ""}">${r.status === "DEVOLVIDA_COM_OCORRENCIA" ? "Com ocorrência" : "Devolvida"}</div>
          </div>
        </div>

        <div class="cartao">
          <dl class="info">
            <dt>Número</dt><dd>nº ${r.id_reserva}</dd>
            <dt>Cliente</dt><dd><a class="link" style="padding:0;min-height:auto" href="#cliente-${r.id_cliente}">${esc(r.cliente)}</a></dd>
            <dt>Telefone</dt><dd>${esc(r.telefone)}</dd>
            <dt>Festa</dt><dd>${dataCurta(r.data_festa)}</dd>
            <dt>Retirada</dt><dd>${dataHora(r.data_hora_retirada)}</dd>
            <dt>Devolução</dt><dd>${dataHora(r.data_hora_devolucao)}</dd>
          </dl>
          <div class="contato">
            <a class="btn zap peq" style="flex:1" href="${linkZap(r.telefone, `Olá, ${r.cliente.split(" ")[0]}! Aqui é da Pegue e Monte, sobre a sua reserva nº ${r.id_reserva}.`)}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
            <a class="btn sec peq" style="flex:1" href="tel:+55${soDigitos(r.telefone)}">${ICONES.tel}<span>Ligar</span></a>
          </div>
        </div>

        ${d.contrato ? `<div class="secao" style="margin-top:0">
          <div class="secao-topo"><h2>Contrato de locação</h2></div>
          <div class="cartao">
            <p class="dica" style="margin-bottom:6px">Firmado em ${dataHora(d.contrato.data_hora_assinatura)}</p>
            <p>${esc(d.contrato.condicoes)}</p>
          </div>
        </div>` : ""}

        <div class="secao bloco-obs" style="margin-top:0">
          <div class="secao-topo"><h2>Observações</h2></div>
          <div class="cartao">
            ${d.observacoes.length ? d.observacoes.map(o => `
              <div class="nota">
                <p class="quando"><span class="tag neutra">${MOMENTO[o.momento]}</span>${dataHora(o.data_hora)}</p>
                <p>${esc(o.texto)}</p>
              </div>`).join("") : '<p class="dica">Nenhuma observação registrada ainda.</p>'}
            <button type="button" class="btn sec peq" id="novaObs" style="margin-top:12px;width:100%">+ Adicionar observação</button>
          </div>
        </div>
      </div>

      <div class="detalhe-col">
        <div class="secao" style="margin-top:0">
          <div class="secao-topo">
            <h2>Lista de reserva · ${plural(total, "peça", "peças")}</h2>
            <button type="button" class="link" id="compartilhar">Enviar lista</button>
          </div>
          <div class="cartao">
            ${Object.entries(grupos).map(([g, its]) => `
              <p class="grupo-titulo">${esc(g)}</p>
              ${its.map(i => `<div class="item"><div><h4>${esc(i.descricao)}</h4></div><b>${i.quantidade}×</b></div>`).join("")}`).join("")}
          </div>
        </div>

        ${d.ocorrencias.length ? `<div class="secao" style="margin-top:0">
          <div class="secao-topo"><h2>Ocorrências</h2><a href="#ocorrencias">gerenciar</a></div>
          <div class="cartao">${d.ocorrencias.map(o => `
            <div class="item">
              <div>
                <h4>${o.quantidade}× ${esc(o.descricao)}</h4>
                <p>${o.tipo === "QUEBRADA" ? "Quebrada" : "Faltando"} · ${dinheiro(o.valor_informado)}${o.resolvida && o.data_resolucao ? ` · ${textoResolucao(o)}` : ""}</p>
              </div>
              ${o.resolvida ? '<span class="tag ok">Resolvida</span>' : '<span class="tag erro">Em aberto</span>'}
            </div>`).join("")}</div>
        </div>` : ""}
      </div>
    </div>`;

  if (r.status === "RESERVADA") rodape(`<a class="btn laranja" href="#retirada-${r.id_reserva}">Conferir saída e retirar</a>`);
  if (r.status === "RETIRADA") rodape(`<a class="btn laranja" href="#devolucao-${r.id_reserva}">Conferir devolução</a>`);

  $("#compartilhar").onclick = () => {
    const texto = textoLista(r, d.itens);
    abrirFolha("Enviar lista de reserva", `
      <p class="dica" style="margin-bottom:12px">Use esta lista para separar o material, enviar ao cliente e conferir saída e devolução.</p>
      <div class="previa-lista">${esc(texto)}</div>
      <div class="btns">
        <button type="button" class="btn sec" id="copiar">Copiar lista</button>
        <a class="btn zap" href="${linkZap(r.telefone, texto)}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
      </div>`, c => {
      c.querySelector("#copiar").onclick = async () => {
        const ok = await copiarTexto(texto);
        toast(ok ? "Lista copiada para a área de transferência." : "Não foi possível copiar automaticamente.", ok ? "ok" : "erro");
      };
    });
  };

  $("#novaObs").onclick = () => abrirFolha("Nova observação", `
    <div class="campo">
      <span class="rotulo">Momento</span>
      <div class="seg" role="group">${Object.entries(MOMENTO).map(([k, v]) =>
        `<button type="button" data-m="${k}" aria-pressed="${k === momentoPadrao}"${momentoPermitido(k) ? "" : " disabled"}>${v}</button>`).join("")}</div>
    </div>
    <div class="campo">
      <label for="txtObs">Observação</label>
      <textarea id="txtObs" maxlength="500" placeholder="Ex.: cliente pediu para retirar às 15h"></textarea>
      <div class="campo-rodape"><span>Salvo no histórico da reserva</span><span id="obsCont">0/500</span></div>
    </div>
    <button type="button" class="btn" id="salvarObs">Salvar observação</button>`, c => {
    let momento = momentoPadrao;
    const txt = c.querySelector("#txtObs");
    txt.oninput = () => (c.querySelector("#obsCont").textContent = `${txt.value.length}/500`);
    c.querySelectorAll("[data-m]").forEach(b => (b.onclick = () => {
      momento = b.dataset.m;
      c.querySelectorAll("[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b));
    }));
    c.querySelector("#salvarObs").onclick = async () => {
      const texto = txt.value.trim();
      if (!texto) return toast("Escreva a observação.", "erro");
      try {
        await api(`/reservas/${id}/observacoes`, { method: "POST", body: { momento, texto } });
        fecharFolha();
        toast("Observação salva.", "ok");
        detalheReserva(id);
      } catch (e) { toast(e.message, "erro"); }
    };
  });
}

// Consolida a mesma peça vinda de kits diferentes para conferência
function porPeca(itens) {
  const m = {};
  itens.forEach(i => {
    m[i.id_peca] ??= { id_peca: i.id_peca, descricao: i.descricao, quantidade: 0 };
    m[i.id_peca].quantidade += i.quantidade;
  });
  return Object.values(m).sort((a, b) => a.descricao.localeCompare(b.descricao));
}

// =====================================================================
// RETIRADA: conferência peça a peça + contrato obrigatório (RF09, RF10, RN04)
// =====================================================================
async function retirada(id) {
  const d = await api("/reservas/" + id);
  const r = d.reserva;
  barra({ titulo: "Conferir saída", sub: `Reserva nº ${id} · ${r.cliente}`, voltar: "reserva-" + id });
  if (r.status !== "RESERVADA") {
    tela.innerHTML = vazioHtml(ICONES.alerta, `Reserva ${STATUS[r.status].toLowerCase()}`, "Esta reserva não está aguardando retirada.", `<a class="btn sec peq" href="#reserva-${id}">Ver reserva</a>`);
    return;
  }
  const pecasLista = porPeca(d.itens);
  tela.innerHTML = `
    <div class="cartao">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <p class="rotulo">Confira cada peça que está saindo</p>
        <strong id="txtProg" style="font-size:.86rem;color:var(--verde)"></strong>
      </div>
      <div class="progresso"><span id="barraProg" style="width:0%"></span></div>
      <p class="dica">Marque todas as peças da lista antes de liberar o material.</p>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Lista de saída · ${plural(pecasLista.length, "item", "itens")}</h2><button type="button" class="link" id="todas">Marcar todas</button></div>
      <div class="cartao">${pecasLista.map(p => `
        <label class="confere"><input type="checkbox" data-peca="${p.id_peca}"><span>${esc(p.descricao)}</span><span class="qtd">${p.quantidade}×</span></label>`).join("")}
      </div>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Contrato de locação</h2></div>
      <div class="cartao">
        <div class="campo"><label for="cond">Condições para peças quebradas ou faltando</label><textarea id="cond">${CONDICOES}</textarea></div>
        <label class="marcar"><input type="checkbox" id="assinado"><span>O cliente leu e firmou o contrato. Sem contrato assinado, o material não sai.</span></label>
        <div class="campo" style="margin:14px 0 0"><label for="obsR">Observação da retirada (opcional)</label><input id="obsR" maxlength="500" placeholder="Ex.: saída conferida junto com o cliente"></div>
      </div>
    </div>`;

  rodape(`<p class="resumo-acao" id="motivo"></p><button type="button" class="btn laranja" id="confirmar" disabled>Registrar retirada</button>`);
  const caixas = [...tela.querySelectorAll("[data-peca]")];

  const atualizar = () => {
    let ok = 0;
    caixas.forEach(c => {
      c.closest(".confere").classList.toggle("conferida", c.checked);
      if (c.checked) ok++;
    });
    $("#barraProg").style.width = `${(100 * ok) / Math.max(1, caixas.length)}%`;
    $("#txtProg").textContent = `${ok} de ${caixas.length}`;
    const assinado = $("#assinado").checked;
    const cond = $("#cond").value.trim();
    $("#motivo").textContent = ok < caixas.length
      ? `Faltam conferir ${plural(caixas.length - ok, "item", "itens")} da lista`
      : !cond ? "Preencha as condições do contrato"
      : !assinado ? "Confirme que o cliente firmou o contrato"
      : "Tudo conferido — pronto para registrar a retirada";
    $("#confirmar").disabled = !(ok === caixas.length && assinado && cond);
  };

  caixas.forEach(c => (c.onchange = atualizar));
  $("#assinado").onchange = atualizar;
  $("#cond").oninput = atualizar;
  $("#todas").onclick = () => { caixas.forEach(c => (c.checked = true)); atualizar(); };
  $("#confirmar").onclick = async () => {
    const btn = $("#confirmar");
    btn.disabled = true;
    try {
      await api(`/reservas/${id}/retirada`, {
        method: "POST",
        body: { condicoes: $("#cond").value.trim(), observacao: $("#obsR").value.trim() },
      });
      toast("Contrato firmado e retirada registrada.", "ok");
      location.hash = "reserva-" + id;
    } catch (e) {
      btn.disabled = false;
      toast(e.message, "erro");
    }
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
    tela.innerHTML = vazioHtml(ICONES.alerta, `Reserva ${STATUS[r.status].toLowerCase()}`, "Só reservas que já foram retiradas podem ser devolvidas.", `<a class="btn sec peq" href="#reserva-${id}">Ver reserva</a>`);
    return;
  }
  const lista = porPeca(d.itens);
  const estado = Object.fromEntries(lista.map(p => [p.id_peca, { problema: false, quebradas: 0, faltando: 0, vQ: "", vF: "" }]));

  tela.innerHTML = `
    <p class="dica" style="margin-bottom:12px">Para cada peça, confirme se voltou inteira. Se houve dano ou falta, toque em <strong>Problema</strong> e informe a quantidade e o valor passado ao cliente.</p>
    <div class="cartao" id="pecasDev">${lista.map(p => `
      <div class="devolve" data-peca="${p.id_peca}">
        <div class="topo">
          <div><b>${esc(p.descricao)}</b><p class="dica">Saíram ${p.quantidade}× na retirada</p></div>
          <div class="seg" role="group" aria-label="Situação de ${esc(p.descricao)}">
            <button type="button" data-ok aria-pressed="true">Inteira</button>
            <button type="button" class="ruim" data-ruim aria-pressed="false">Problema</button>
          </div>
        </div>
        <div class="problema" hidden>
          <div class="lin"><span>Quebradas</span>${passoHtml(p.id_peca + "-q", 0, p.quantidade)}</div>
          <div class="lin"><span>Valor das quebradas (R$)</span><input inputmode="decimal" placeholder="0,00" data-v="q"></div>
          <div class="lin"><span>Faltando</span>${passoHtml(p.id_peca + "-f", 0, p.quantidade)}</div>
          <div class="lin"><span>Valor das que faltaram (R$)</span><input inputmode="decimal" placeholder="0,00" data-v="f"></div>
        </div>
      </div>`).join("")}
    </div>
    <div class="campo" style="margin-top:14px"><label for="obsD">Observação da devolução (opcional)</label><input id="obsD" maxlength="500" placeholder="Ex.: cliente avisado dos valores na entrega"></div>`;

  rodape(`<p class="resumo-acao" id="resumoDev"></p><button type="button" class="btn laranja" id="confirmar">Registrar devolução</button>`);

  const num = v => {
    const limpo = String(v ?? "").trim().replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3})/g, "").replace(",", ".");
    return limpo === "" ? NaN : Number(limpo);
  };

  // Mantém quebradas + faltando <= quantidade retirada em tempo real
  const sincronizarLimites = (idp, totalSaiu) => {
    const e = estado[idp];
    const pQ = tela.querySelector(`[data-passo="${idp}-q"]`);
    const pF = tela.querySelector(`[data-passo="${idp}-f"]`);
    if (pQ) {
      const maxQ = Math.max(0, totalSaiu - e.faltando);
      pQ.dataset.max = maxQ;
      pQ.querySelector('[data-d="1"]').disabled = e.quebradas >= maxQ;
    }
    if (pF) {
      const maxF = Math.max(0, totalSaiu - e.quebradas);
      pF.dataset.max = maxF;
      pF.querySelector('[data-d="1"]').disabled = e.faltando >= maxF;
    }
  };

  const atualizar = () => {
    const ocs = [];
    let falta = "";
    for (const p of lista) {
      const e = estado[p.id_peca];
      sincronizarLimites(p.id_peca, p.quantidade);
      if (!e.problema) continue;
      if (e.quebradas + e.faltando > p.quantidade) falta = `${p.descricao}: total com problema passa do que saiu`;
      if (e.quebradas) {
        const vq = num(e.vQ);
        if (!Number.isFinite(vq) || vq < 0) falta ||= `Informe o valor das quebradas de ${p.descricao}`;
        ocs.push({ id_peca: p.id_peca, tipo: "QUEBRADA", quantidade: e.quebradas, valor: vq });
      }
      if (e.faltando) {
        const vf = num(e.vF);
        if (!Number.isFinite(vf) || vf < 0) falta ||= `Informe o valor das que faltaram de ${p.descricao}`;
        ocs.push({ id_peca: p.id_peca, tipo: "FALTANDO", quantidade: e.faltando, valor: vf });
      }
      if (!e.quebradas && !e.faltando) falta ||= `Informe quantas unidades de ${p.descricao} tiveram problema`;
    }
    const totalV = ocs.reduce((s, o) => s + (Number.isFinite(o.valor) ? o.valor : 0), 0);
    $("#resumoDev").textContent = falta || (ocs.length
      ? `${plural(ocs.length, "ocorrência", "ocorrências")} · ${dinheiro(totalV)} · status: Com ocorrência`
      : "Tudo voltou inteiro · status: Devolvida");
    $("#confirmar").disabled = !!falta;
    return ocs;
  };

  tela.querySelectorAll(".devolve").forEach(bl => {
    const idp = Number(bl.dataset.peca), e = estado[idp], box = bl.querySelector(".problema");
    bl.querySelector("[data-ok]").onclick = () => {
      e.problema = false;
      box.hidden = true;
      bl.querySelector("[data-ok]").setAttribute("aria-pressed", true);
      bl.querySelector("[data-ruim]").setAttribute("aria-pressed", false);
      atualizar();
    };
    bl.querySelector("[data-ruim]").onclick = () => {
      e.problema = true;
      box.hidden = false;
      bl.querySelector("[data-ok]").setAttribute("aria-pressed", false);
      bl.querySelector("[data-ruim]").setAttribute("aria-pressed", true);
      atualizar();
    };
    bl.querySelector('[data-v="q"]').oninput = ev => { e.vQ = ev.target.value; atualizar(); };
    bl.querySelector('[data-v="f"]').oninput = ev => { e.vF = ev.target.value; atualizar(); };
  });

  ligarPassos(tela, (chave, v) => {
    const [idp, t] = chave.split("-");
    estado[Number(idp)][t === "q" ? "quebradas" : "faltando"] = v;
    atualizar();
  });

  $("#confirmar").onclick = () => {
    const ocs = atualizar();
    const fazer = async () => {
      const btn = $("#confirmar");
      btn.disabled = true;
      try {
        const resp = await api(`/reservas/${id}/devolucao`, {
          method: "POST",
          body: { ocorrencias: ocs, observacao: $("#obsD").value.trim() },
        });
        toast(resp.status === "DEVOLVIDA" ? "Devolução registrada. Peças liberadas." : "Devolução registrada com ocorrência.", "ok");
        atualizarContador();
        location.hash = "reserva-" + id;
      } catch (err) {
        btn.disabled = false;
        toast(err.message, "erro");
      }
    };
    if (ocs.length) {
      confirmar(
        "Registrar ocorrências?",
        `${plural(ocs.length, "ocorrência", "ocorrências")} somando <strong>${dinheiro(ocs.reduce((s, o) => s + o.valor, 0))}</strong>. As peças afetadas ficam indisponíveis para novas reservas até o conserto ou a reposição.`,
        "Confirmar devolução",
        fazer
      );
    } else {
      fazer();
    }
  };
  atualizar();
}

// =====================================================================
// NOVA RESERVA em 4 etapas (RF04, RF05, RN01, RN02, RN07)
// =====================================================================
let rascunho = null;
const novoRascunho = () => ({
  etapa: 1,
  festa: "",
  retData: "",
  retHora: "15:00",
  devData: "",
  devHora: "17:00",
  kits: [],
  pecas: {},
  id_cliente: null,
  observacao: "",
  disp: null,
});

const retirada_ = () => `${rascunho.retData} ${rascunho.retHora}:00`;
const devolucao_ = () => `${rascunho.devData} ${rascunho.devHora}:00`;

function wizardTopoHtml(etapaAtual) {
  const nomes = ["Período", "Kits e peças", "Cliente", "Revisão"];
  return `<div class="etapas-wizard" aria-label="Etapas da nova reserva">${nomes.map((nome, idx) => {
    const n = idx + 1;
    const feita = n < etapaAtual;
    const atual = n === etapaAtual;
    return `<button type="button" class="etapa-item ${feita ? "feita clicavel" : atual ? "atual" : ""}" ${feita ? `data-ir-etapa="${n}"` : "disabled"}>
      <span class="etapa-barra"></span>
      <span class="etapa-nome">${n}. ${nome}</span>
    </button>`;
  }).join("")}</div>`;
}

async function nova() {
  rascunho ??= novoRascunho();
  const etapas = [null, etapaPeriodo, etapaItens, etapaCliente, etapaRevisao];
  const nomes = ["", "Período", "Kits e peças", "Cliente", "Revisão"];
  barra({
    titulo: "Nova reserva",
    sub: `Passo ${rascunho.etapa} de 4 · ${nomes[rascunho.etapa]}`,
    voltar: rascunho.etapa > 1 ? () => { rascunho.etapa--; nova(); } : null,
    acao: rascunho.etapa > 1 || rascunho.festa ? '<button type="button" class="barra-acao" id="recomecar">Limpar</button>' : "",
  });
  $("#recomecar") && ($("#recomecar").onclick = () => confirmar("Limpar reserva?", "Os dados preenchidos neste rascunho serão descartados.", "Limpar", () => { rascunho = novoRascunho(); nova(); }));
  rodape("");
  const topo = wizardTopoHtml(rascunho.etapa);
  await etapas[rascunho.etapa](topo);
  tela.querySelectorAll("[data-ir-etapa]").forEach(b => (b.onclick = () => {
    rascunho.etapa = Number(b.dataset.irEtapa);
    nova();
  }));
  window.scrollTo(0, 0);
}

function proximoFimDeSemana() {
  const d = new Date();
  const diff = (6 - d.getDay() + 7) % 7 || 7; // próximo sábado
  return sqlData(new Date(d.getTime() + diff * 864e5));
}

async function etapaPeriodo(topo) {
  const proxSab = proximoFimDeSemana();
  const sabSeguinte = sqlData(new Date(new Date(proxSab + "T12:00").getTime() + 7 * 864e5));

  tela.innerHTML = `${topo}
    <div class="cartao">
      <div class="atalhos-row">
        <button type="button" class="atalho-pill" data-festa-rapida="${proxSab}">Próximo sábado (${dataCurta(proxSab)})</button>
        <button type="button" class="atalho-pill" data-festa-rapida="${sabSeguinte}">Sábado seguinte (${dataCurta(sabSeguinte)})</button>
      </div>
      <div class="campo"><label for="festa">Data da festa</label><input id="festa" type="date" value="${rascunho.festa}" min="${hojeSql()}"></div>
      <p class="rotulo" style="margin-bottom:6px">Retirada do material</p>
      <div class="dupla">
        <div class="campo"><input id="retData" type="date" aria-label="Data da retirada" value="${rascunho.retData}"></div>
        <div class="campo"><input id="retHora" type="time" aria-label="Hora da retirada" value="${rascunho.retHora}"></div>
      </div>
      <p class="rotulo" style="margin-bottom:6px">Devolução do material</p>
      <div class="dupla">
        <div class="campo"><input id="devData" type="date" aria-label="Data da devolução" value="${rascunho.devData}"></div>
        <div class="campo"><input id="devHora" type="time" aria-label="Hora da devolução" value="${rascunho.devHora}"></div>
      </div>
      <p class="erro-campo" id="erroP"></p>
      <p class="dica">Ao escolher a data da festa, sugerimos automaticamente retirar na véspera (15h) e devolver no dia seguinte (17h). Você pode ajustar como preferir.</p>
    </div>`;

  rodape('<button type="button" class="btn" id="seguir">Ver kits e peças livres</button>');
  const campos = ["festa", "retData", "retHora", "devData", "devHora"];

  const validar = () => {
    campos.forEach(c => (rascunho[c] = $("#" + c).value));
    let msg = "";
    if (!rascunho.festa || !rascunho.retData || !rascunho.devData || !rascunho.retHora || !rascunho.devHora) {
      msg = "Preencha a data da festa, a retirada e a devolução.";
    } else if (rascunho.festa < hojeSql()) {
      msg = "A data da festa não pode ser anterior a hoje.";
    } else if (rascunho.retData < hojeSql()) {
      msg = "A retirada não pode ser marcada para um dia que já passou.";
    } else if (devolucao_() <= retirada_()) {
      msg = "A devolução precisa ser depois da retirada.";
    } else if (rascunho.festa < rascunho.retData || rascunho.festa > rascunho.devData) {
      msg = "A data da festa precisa estar entre a retirada e a devolução.";
    }
    $("#erroP").textContent = msg && rascunho.festa ? msg : "";
    $("#seguir").disabled = !!msg;
    return !msg;
  };

  const aplicarFesta = valor => {
    $("#festa").value = valor;
    const f = new Date(valor + "T12:00");
    if (!isNaN(f)) {
      const vespera = sqlData(new Date(f.getTime() - 864e5));
      // Festa hoje: a véspera já passou, então a retirada sugerida fica para hoje
      $("#retData").value = vespera < hojeSql() ? hojeSql() : vespera;
      $("#devData").value = sqlData(new Date(f.getTime() + 864e5));
    }
    validar();
  };

  tela.querySelectorAll("[data-festa-rapida]").forEach(b => (b.onclick = () => aplicarFesta(b.dataset.festaRapida)));
  $("#festa").onchange = e => aplicarFesta(e.target.value);
  campos.slice(1).forEach(c => ($("#" + c).oninput = validar));
  $("#seguir").onclick = () => {
    if (validar()) {
      rascunho.etapa = 2;
      rascunho.disp = null;
      nova();
    }
  };
  validar();
}

async function etapaItens(topo) {
  const [disp, kitsLista] = await Promise.all([
    api(`/disponibilidade?inicio=${encodeURIComponent(retirada_())}&fim=${encodeURIComponent(devolucao_())}`),
    api("/kits"),
  ]);
  rascunho.disp = disp;
  const livre = Object.fromEntries(disp.pecas.map(p => [p.id_peca, p]));
  const dispKit = Object.fromEntries(disp.kits.map(k => [k.id_kit, k]));
  rascunho.kits = rascunho.kits.filter(k => dispKit[k]?.disponivel);

  const precisa = () => {
    const n = {};
    rascunho.kits.forEach(id => {
      const k = kitsLista.find(x => x.id_kit === id);
      k?.pecas.forEach(p => (n[p.id_peca] = (n[p.id_peca] || 0) + p.quantidade));
    });
    Object.entries(rascunho.pecas).forEach(([id, q]) => (n[id] = (n[id] || 0) + q));
    return n;
  };

  const doKit = idp => rascunho.kits.reduce((s, id) => {
    const k = kitsLista.find(x => x.id_kit === id);
    return s + (k?.pecas.find(p => p.id_peca == idp)?.quantidade || 0);
  }, 0);

  let filtro = "";
  let soLivres = false;

  tela.innerHTML = `${topo}
    <p class="dica" style="margin-bottom:14px">Disponibilidade em tempo real de <strong>${dataHora(retirada_())}</strong> até <strong>${dataHora(devolucao_())}</strong>.</p>
    <div class="secao">
      <div class="secao-topo"><h2>Kits prontos</h2></div>
      <div class="lista" id="kitsOp"></div>
    </div>
    <div class="secao">
      <div class="secao-topo">
        <h2>Peças avulsas</h2>
        <button type="button" class="link" id="toggleLivres">Mostrar só livres</button>
      </div>
      ${buscaHtml("qPeca", "Buscar peça avulsa", "", "Buscar peça")}
      <div class="cartao" id="pecasOp"></div>
    </div>`;

  rodape('<p class="resumo-acao" id="resumoItens"></p><button type="button" class="btn" id="seguir">Escolher cliente</button>');

  const desenharKits = () => {
    const usadoPorOutros = idKit => {
      const u = {};
      rascunho.kits.filter(x => x !== idKit).forEach(id => {
        kitsLista.find(k => k.id_kit === id)?.pecas.forEach(p => (u[p.id_peca] = (u[p.id_peca] || 0) + p.quantidade));
      });
      return u;
    };

    $("#kitsOp").innerHTML = kitsLista.map(k => {
      const dk = dispKit[k.id_kit] || { disponivel: true, faltam: [] };
      const marcado = rascunho.kits.includes(k.id_kit);
      const outros = usadoPorOutros(k.id_kit);
      const faltamCombinado = dk.disponivel
        ? k.pecas.filter(p => (livre[p.id_peca]?.livre || 0) - (outros[p.id_peca] || 0) < p.quantidade)
            .map(p => `${p.descricao} (saldo restante ${Math.max(0, (livre[p.id_peca]?.livre || 0) - (outros[p.id_peca] || 0))})`)
        : dk.faltam;
      const podeSelecionar = marcado || (dk.disponivel && faltamCombinado.length === 0);

      return `<div class="cartao kit-opcao" role="checkbox" tabindex="0" data-kit="${k.id_kit}" aria-checked="${marcado}" aria-disabled="${!podeSelecionar}">
        <span class="marcador"></span>
        <div style="flex:1;min-width:0">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <h3>${esc(k.nome)}</h3>
            ${podeSelecionar ? '<span class="tag ok">Disponível</span>' : '<span class="tag erro">Indisponível</span>'}
          </div>
          ${podeSelecionar
            ? `<p>${esc(k.pecas.map(p => `${p.quantidade}× ${p.descricao}`).join(" · "))}</p>`
            : `<p class="motivo-falta">Falta: ${esc(faltamCombinado.join("; "))}</p>`}
        </div>
      </div>`;
    }).join("");

    $("#kitsOp").querySelectorAll("[data-kit]").forEach(c => {
      const alternar = () => {
        if (c.getAttribute("aria-disabled") === "true") {
          return toast("Esse kit não tem peças suficientes no período. Ofereça outro kit, avulsas ou outra data.", "erro");
        }
        const id = Number(c.dataset.kit);
        rascunho.kits = rascunho.kits.includes(id) ? rascunho.kits.filter(x => x !== id) : [...rascunho.kits, id];
        // Ajusta avulsas para não ultrapassar o saldo restante
        Object.keys(rascunho.pecas).forEach(idp => {
          const lim = Math.max(0, (livre[idp]?.livre || 0) - doKit(idp));
          if (rascunho.pecas[idp] > lim) rascunho.pecas[idp] = lim;
          if (!rascunho.pecas[idp]) delete rascunho.pecas[idp];
        });
        desenharKits();
        desenharPecas();
        resumo();
      };
      c.onclick = alternar;
      c.onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); alternar(); } };
    });
  };

  const desenharPecas = () => {
    const f = filtro.trim().toLowerCase();
    const lista = disp.pecas.filter(p => {
      const sobra = Math.max(0, p.livre - doKit(p.id_peca));
      const q = rascunho.pecas[p.id_peca] || 0;
      if (soLivres && sobra <= 0 && q === 0) return false;
      return !f || p.descricao.toLowerCase().includes(f);
    });
    $("#pecasOp").innerHTML = lista.length ? lista.map(p => {
      const noKit = doKit(p.id_peca);
      const sobra = Math.max(0, p.livre - noKit);
      const q = rascunho.pecas[p.id_peca] || 0;
      return `<div class="item">
        <div>
          <h4>${esc(p.descricao)}</h4>
          <p>${sobra > 0 ? `${sobra} ${sobra === 1 ? "livre" : "livres"}` : '<span style="color:var(--erro)">Sem saldo no período</span>'}${noKit ? ` · ${noKit}× no kit` : ""}${p.em_ocorrencia ? ` · ${p.em_ocorrencia} em ocorrência` : ""}</p>
        </div>
        ${passoHtml(p.id_peca, q, Math.max(q, sobra))}
      </div>`;
    }).join("") : '<p class="dica">Nenhuma peça encontrada com esse filtro.</p>';

    ligarPassos($("#pecasOp"), (idp, v) => {
      if (v) rascunho.pecas[idp] = v;
      else delete rascunho.pecas[idp];
      resumo();
    });
  };

  const resumo = () => {
    const n = precisa();
    const totalP = Object.values(n).reduce((s, v) => s + v, 0);
    const excede = Object.entries(n).filter(([id, q]) => (livre[id]?.livre || 0) < q);
    const nAv = Object.keys(rascunho.pecas).length;
    $("#resumoItens").textContent = excede.length
      ? "Saldo insuficiente para: " + excede.map(([id]) => livre[id].descricao).join(", ")
      : totalP
        ? `${plural(rascunho.kits.length, "kit", "kits")} · ${plural(nAv, "avulsa", "avulsas")} · ${plural(totalP, "peça", "peças")} no total`
        : "Escolha ao menos um kit ou uma peça avulsa";
    $("#seguir").disabled = !totalP || excede.length > 0;
  };

  ligarBusca("qPeca", val => { filtro = val; desenharPecas(); });
  $("#toggleLivres").onclick = () => {
    soLivres = !soLivres;
    $("#toggleLivres").textContent = soLivres ? "Mostrar todas" : "Mostrar só livres";
    desenharPecas();
  };
  $("#seguir").onclick = () => { rascunho.etapa = 3; nova(); };
  desenharKits();
  desenharPecas();
  resumo();
}

async function etapaCliente(topo) {
  const lista = await api("/clientes");
  let filtro = "";
  tela.innerHTML = `${topo}
    ${buscaHtml("qCli", "Buscar por nome ou telefone", "", "Buscar cliente")}
    <button type="button" class="btn sec" id="novoCli" style="margin-bottom:12px">+ Cadastrar novo cliente</button>
    <div class="lista" id="clis"></div>`;
  rodape('<p class="resumo-acao" id="cliSel"></p><button type="button" class="btn" id="seguir">Revisar reserva</button>');

  const desenhar = () => {
    const f = filtro.trim().toLowerCase(), fd = soDigitos(filtro);
    const rows = lista.filter(c => !f || c.nome.toLowerCase().includes(f) || (fd && soDigitos(c.telefone).includes(fd)));
    $("#clis").innerHTML = rows.length ? rows.map(c => `
      <div class="cartao kit-opcao" role="radio" tabindex="0" data-cli="${c.id_cliente}" aria-checked="${rascunho.id_cliente === c.id_cliente}">
        <span class="marcador" style="border-radius:50%"></span>
        <div>
          <h3>${esc(c.nome)}</h3>
          <p>${esc(c.telefone)}${c.instagram ? " · " + esc(c.instagram) : ""} · ${plural(c.reservas, "reserva", "reservas")}</p>
        </div>
      </div>`).join("") : vazioHtml(ICONES.clientes, "Nenhum cliente encontrado", "Toque no botão acima para cadastrar em segundos.");

    $("#clis").querySelectorAll("[data-cli]").forEach(el => {
      const sel = () => { rascunho.id_cliente = Number(el.dataset.cli); desenhar(); };
      el.onclick = sel;
      el.onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); sel(); } };
    });
    const c = lista.find(x => x.id_cliente === rascunho.id_cliente);
    $("#cliSel").textContent = c ? `Cliente selecionado: ${c.nome}` : "Toque em um cliente para continuar";
    $("#seguir").disabled = !c;
  };

  ligarBusca("qCli", val => { filtro = val; desenhar(); });
  $("#novoCli").onclick = () => formCliente(null, async novo => {
    lista.push({ ...novo, reservas: 0 });
    lista.sort((a, b) => a.nome.localeCompare(b.nome));
    rascunho.id_cliente = novo.id_cliente;
    desenhar();
  });
  $("#seguir").onclick = () => { rascunho.etapa = 4; nova(); };
  desenhar();
}

async function etapaRevisao(topo) {
  const [kitsLista, clientesLista] = await Promise.all([api("/kits"), api("/clientes")]);
  const c = clientesLista.find(x => x.id_cliente === rascunho.id_cliente);
  if (!c) { rascunho.etapa = 3; return nova(); }
  const nomes = Object.fromEntries((rascunho.disp?.pecas || []).map(p => [p.id_peca, p.descricao]));
  const linhas = [];
  rascunho.kits.forEach(id => {
    const k = kitsLista.find(x => x.id_kit === id);
    k?.pecas.forEach(p => linhas.push([k.nome, p.descricao, p.quantidade]));
  });
  Object.entries(rascunho.pecas).forEach(([id, q]) => linhas.push(["Avulsa", nomes[id] || `Peça #${id}`, q]));
  const totalPecas = linhas.reduce((s, [, , q]) => s + q, 0);
  const grupos = {};
  linhas.forEach(([g, d, q]) => (grupos[g] ??= []).push([d, q]));

  tela.innerHTML = `${topo}
    <div class="cartao">
      <dl class="info">
        <dt>Cliente</dt><dd>${esc(c.nome)}</dd>
        <dt>WhatsApp</dt><dd>${esc(c.telefone)}</dd>
        <dt>Data da festa</dt><dd>${dataCurta(rascunho.festa)}</dd>
        <dt>Retirada</dt><dd>${dataHora(retirada_())}</dd>
        <dt>Devolução</dt><dd>${dataHora(devolucao_())}</dd>
      </dl>
    </div>
    <div class="secao">
      <div class="secao-topo">
        <h2>Lista da reserva · ${plural(totalPecas, "peça", "peças")}</h2>
        <button type="button" class="link" id="editarItens">Alterar itens</button>
      </div>
      <div class="cartao">${Object.entries(grupos).map(([g, its]) => `
        <p class="grupo-titulo">${esc(g)}</p>
        ${its.map(([d, q]) => `<div class="item"><h4>${esc(d)}</h4><b>${q}×</b></div>`).join("")}`).join("")}</div>
      <p class="dica" style="margin-top:8px">A lista fica salva peça por peça: mudanças futuras nos kits não alteram esta reserva.</p>
    </div>
    <div class="secao">
      <div class="campo">
        <label for="obsN">Observação do atendimento (opcional)</label>
        <input id="obsN" maxlength="500" value="${esc(rascunho.observacao)}" placeholder="Ex.: pedido pelo WhatsApp, retirar às 15h">
      </div>
    </div>`;

  rodape('<button type="button" class="btn laranja" id="registrar">Confirmar e registrar reserva</button>');
  $("#editarItens").onclick = () => { rascunho.etapa = 2; nova(); };
  $("#obsN").oninput = e => (rascunho.observacao = e.target.value);
  $("#registrar").onclick = async () => {
    const btn = $("#registrar");
    btn.disabled = true;
    btn.textContent = "Registrando...";
    try {
      const r = await api("/reservas", {
        method: "POST",
        body: {
          id_cliente: rascunho.id_cliente,
          data_festa: rascunho.festa,
          retirada: retirada_(),
          devolucao: devolucao_(),
          kits: rascunho.kits,
          pecas: Object.entries(rascunho.pecas).map(([id_peca, quantidade]) => ({ id_peca: Number(id_peca), quantidade })),
          observacao: rascunho.observacao.trim(),
        },
      });
      rascunho = null;
      toast(`Reserva nº ${r.id_reserva} registrada com sucesso!`, "ok");
      location.hash = "reserva-" + r.id_reserva;
    } catch (e) {
      btn.disabled = false;
      btn.textContent = "Confirmar e registrar reserva";
      toast(e.message, "erro");
      if (/indispon/i.test(e.message)) {
        rascunho.etapa = 2;
        nova();
      }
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
  const qtdAbertas = todas.filter(o => !o.resolvida).length;
  const qtdResolvidas = todas.filter(o => o.resolvida).length;

  tela.innerHTML = `
    <div class="chips" role="group" aria-label="Situação">
      ${[
        ["abertas", "Em aberto", qtdAbertas],
        ["resolvidas", "Resolvidas", qtdResolvidas],
        ["", "Todas", todas.length],
      ].map(([k, v, q]) => `<button type="button" class="chip" data-s="${k}" aria-pressed="${estadoOc.situacao === k}">${v}<span class="chip-qtd">${q}</span></button>`).join("")}
    </div>
    ${buscaHtml("qOc", "Buscar por cliente ou peça", estadoOc.busca, "Buscar ocorrência")}
    <p class="dica" id="totOc" style="margin-bottom:10px"></p>
    <div class="lista grade-2" id="listaOc"></div>`;

  const desenhar = () => {
    const f = estadoOc.busca.trim().toLowerCase();
    const rows = todas.filter(o =>
      (estadoOc.situacao === "abertas" ? !o.resolvida : estadoOc.situacao === "resolvidas" ? o.resolvida : true) &&
      (!f || o.cliente.toLowerCase().includes(f) || o.descricao.toLowerCase().includes(f))
    );
    $("#totOc").textContent = rows.length
      ? `${plural(rows.length, "ocorrência", "ocorrências")} · ${dinheiro(rows.reduce((s, o) => s + Number(o.valor_informado), 0))} informados`
      : "";
    $("#listaOc").innerHTML = rows.length ? rows.map(o => `
      <div class="cartao">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
          <div>
            <h3 style="font-size:1rem">${o.quantidade}× ${esc(o.descricao)}</h3>
            <p class="dica">${esc(o.cliente)} · <a class="link" style="padding:0;min-height:auto" href="#reserva-${o.id_reserva}">reserva nº ${o.id_reserva}</a></p>
          </div>
          <span class="tag ${o.tipo === "QUEBRADA" ? "aviso" : "erro"}">${o.tipo === "QUEBRADA" ? "Quebrada" : "Faltando"}</span>
        </div>
        <p class="dica" style="margin-top:8px">
          <strong>${dinheiro(o.valor_informado)}</strong> · registrada ${dataCurta(o.data_registro)}${o.resolvida ? ` · <span style="color:var(--ok);font-weight:600">${textoResolucao(o)}</span>` : ""}
        </p>
        ${o.resolvida ? "" : `<div class="btns" style="margin-top:12px">
          ${o.tipo === "QUEBRADA" ? `<button type="button" class="btn peq" data-res="${o.id_ocorrencia}" data-forma="CONSERTADA">Peça consertada</button>` : ""}
          <button type="button" class="btn sec peq" data-res="${o.id_ocorrencia}" data-forma="REPOSTA">Peça reposta</button>
        </div>`}
      </div>`).join("") : `<div style="grid-column:1/-1">${vazioHtml(
        ICONES.ok,
        estadoOc.situacao === "abertas" ? "Nenhuma ocorrência em aberto" : "Nenhuma ocorrência encontrada",
        estadoOc.situacao === "abertas" ? "Todas as peças estão livres para novas reservas." : "Tente outro filtro ou termo de busca."
      )}</div>`;

    $("#listaOc").querySelectorAll("[data-res]").forEach(b => (b.onclick = () => {
      const o = todas.find(x => x.id_ocorrencia == b.dataset.res);
      const cons = b.dataset.forma === "CONSERTADA";
      confirmar(
        cons ? "Marcar peça como consertada?" : "Marcar peça como reposta?",
        `<strong>${o.quantidade}× ${esc(o.descricao)}</strong> voltará a ficar disponível imediatamente para novas reservas e a ocorrência será encerrada.`,
        "Confirmar",
        async () => {
          try {
            await api(`/ocorrencias/${o.id_ocorrencia}/resolver`, { method: "POST", body: { forma: b.dataset.forma } });
            toast("Ocorrência encerrada. Peça liberada no estoque.", "ok");
            ocorrencias();
            atualizarContador();
          } catch (e) { toast(e.message, "erro"); }
        }
      );
    }));
  };

  tela.querySelectorAll("[data-s]").forEach(b => (b.onclick = () => {
    estadoOc.situacao = b.dataset.s;
    tela.querySelectorAll("[data-s]").forEach(x => x.setAttribute("aria-pressed", x === b));
    desenhar();
  }));
  ligarBusca("qOc", val => { estadoOc.busca = val; desenhar(); });
  desenhar();
}

// =====================================================================
// CADASTROS (Hub, Clientes, Peças, Kits e Disponibilidade)
// =====================================================================
async function cadastros() {
  barra({ titulo: "Cadastros", sub: "Estoque, clientes, kits e consultas" });
  const [cl, pc, kt] = await Promise.all([api("/clientes"), api("/pecas"), api("/kits")]);
  const totalUnidades = pc.reduce((s, p) => s + Number(p.quantidade_estoque), 0);
  const emOc = pc.reduce((s, p) => s + Number(p.em_ocorrencia || 0), 0);

  tela.innerHTML = `<div class="lista grade-2">
    <a class="cartao menu-item toque" href="#disponibilidade"><span class="ic">${ICONES.relogio}</span><div><h3>Disponibilidade</h3><p>Consultar kits e peças livres em um período</p></div></a>
    <a class="cartao menu-item toque" href="#clientes"><span class="ic">${ICONES.clientes}</span><div><h3>Clientes</h3><p>${plural(cl.length, "cliente cadastrado", "clientes cadastrados")}</p></div></a>
    <a class="cartao menu-item toque" href="#pecas"><span class="ic">${ICONES.pecas}</span><div><h3>Peças e estoque</h3><p>${plural(pc.length, "peça", "peças")} · ${totalUnidades} un.${emOc ? ` (${emOc} em ocorrência)` : ""}</p></div></a>
    <a class="cartao menu-item toque" href="#kits"><span class="ic">${ICONES.kits}</span><div><h3>Kits</h3><p>${plural(kt.length, "kit montado", "kits montados")}</p></div></a>
  </div>
  ${window.MODO_DEMO ? `<div class="secao"><div class="cartao">
    <h3 style="font-size:1rem;margin-bottom:4px">Modo demonstração</h3>
    <p class="dica" style="margin-bottom:12px">Os dados de exemplo ficam salvos apenas neste navegador (ideal para demonstração no GitHub Pages).</p>
    <button type="button" class="btn sec peq" id="resetDemo">Restaurar dados de exemplo</button>
  </div></div>` : ""}`;
  $("#resetDemo") && ($("#resetDemo").onclick = confirmarResetDemo);
}

// ---------- clientes (RF01) ----------
function formCliente(c, aoSalvar) {
  abrirFolha(c ? "Alterar cliente" : "Novo cliente", `
    <div class="campo"><label for="fNome">Nome completo</label><input id="fNome" maxlength="100" autocomplete="name" value="${esc(c?.nome || "")}" placeholder="Ex.: Mariana Souza"></div>
    <div class="campo"><label for="fTel">Telefone (WhatsApp)</label><input id="fTel" type="tel" inputmode="tel" placeholder="(81) 99999-0000" value="${esc(c?.telefone || "")}"></div>
    <div class="campo"><label for="fInsta">Instagram (opcional)</label><input id="fInsta" maxlength="60" placeholder="@perfil" value="${esc(c?.instagram || "")}"></div>
    <button type="button" class="btn" id="fSalvar">Salvar cliente</button>`, cx => {
    const tel = cx.querySelector("#fTel");
    tel.oninput = () => {
      const d = soDigitos(tel.value).slice(0, 11);
      tel.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    };
    const salvar = async () => {
      const body = {
        nome: cx.querySelector("#fNome").value.trim(),
        telefone: tel.value.trim(),
        instagram: cx.querySelector("#fInsta").value.trim(),
      };
      if (!body.nome || soDigitos(body.telefone).length < 10) return toast("Informe o nome e um telefone com DDD.", "erro");
      try {
        if (c) { await api("/clientes/" + c.id_cliente, { method: "PUT", body }); aoSalvar({ ...c, ...body }); }
        else { const r = await api("/clientes", { method: "POST", body }); aoSalvar({ id_cliente: r.id_cliente, ...body }); }
        fecharFolha();
        toast("Cliente salvo.", "ok");
      } catch (e) { toast(e.message, "erro"); }
    };
    cx.querySelector("#fSalvar").onclick = salvar;
    cx.querySelectorAll("input").forEach(inp => inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); salvar(); } }));
  });
}

async function clientes() {
  barra({ titulo: "Clientes", voltar: "mais", acao: '<button type="button" class="barra-acao" id="novoC">+ Novo</button>' });
  const lista = await api("/clientes");
  tela.innerHTML = `${buscaHtml("qC", "Buscar por nome ou telefone", "", "Buscar cliente")}<div class="lista grade-2" id="lc"></div>`;
  const desenhar = (f = "") => {
    const fl = f.trim().toLowerCase(), fd = soDigitos(f);
    const rows = lista.filter(c => !fl || c.nome.toLowerCase().includes(fl) || (fd && soDigitos(c.telefone).includes(fd)));
    $("#lc").innerHTML = rows.length ? rows.map(c => `
      <a class="cartao reserva-card toque" href="#cliente-${c.id_cliente}">
        <div class="linha1"><h3>${esc(c.nome)}</h3><span class="tag neutra">${plural(c.reservas, "reserva", "reservas")}</span></div>
        <p class="meta">${esc(c.telefone)}${c.instagram ? " · " + esc(c.instagram) : ""}</p>
      </a>`).join("") : `<div style="grid-column:1/-1">${vazioHtml(ICONES.clientes, "Nenhum cliente encontrado", "Tente outro nome ou cadastre um novo cliente.")}</div>`;
  };
  ligarBusca("qC", desenhar);
  $("#novoC").onclick = () => formCliente(null, () => clientes());
  desenhar();
}

async function detalheCliente(id) {
  const [lista, res, ocs] = await Promise.all([api("/clientes"), api("/reservas?id_cliente=" + id), api("/ocorrencias")]);
  const c = lista.find(x => x.id_cliente === id);
  if (!c) throw new Error("Cliente não encontrado.");
  const minhasOc = ocs.filter(o => res.some(r => r.id_reserva === o.id_reserva));
  barra({ titulo: c.nome, sub: c.telefone, voltar: "clientes", acao: '<button type="button" class="barra-acao" id="editC">Alterar</button>' });
  tela.innerHTML = `
    <div class="cartao">
      <dl class="info">
        <dt>Telefone</dt><dd>${esc(c.telefone)}</dd>
        <dt>Instagram</dt><dd>${esc(c.instagram || "—")}</dd>
        <dt>Reservas</dt><dd>${res.length}</dd>
        <dt>Ocorrências</dt><dd>${minhasOc.length}${minhasOc.length ? " · " + dinheiro(minhasOc.reduce((s, o) => s + Number(o.valor_informado), 0)) : ""}</dd>
      </dl>
      <div class="contato">
        <a class="btn zap peq" style="flex:1" href="${linkZap(c.telefone)}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
        <a class="btn sec peq" style="flex:1" href="tel:+55${soDigitos(c.telefone)}">${ICONES.tel}<span>Ligar</span></a>
      </div>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Histórico de reservas</h2></div>
      <div class="lista grade-2">${res.length ? res.map(cartaoReserva).join("") : `<div style="grid-column:1/-1">${vazioHtml(ICONES.agenda, "Nenhuma reserva ainda", "Use o botão abaixo para criar a primeira reserva deste cliente.")}</div>`}</div>
    </div>`;
  rodape('<button type="button" class="btn laranja" id="reservarC">+ Nova reserva para este cliente</button>');
  $("#reservarC").onclick = () => { rascunho = novoRascunho(); rascunho.id_cliente = id; location.hash = "nova"; };
  $("#editC").onclick = () => formCliente(c, () => detalheCliente(id));
}

// ---------- peças (RF02) ----------
async function pecas() {
  barra({ titulo: "Peças", voltar: "mais", acao: '<button type="button" class="barra-acao" id="novaP">+ Nova</button>' });
  const lista = await api("/pecas");
  let filtro = "";
  let soComOc = false;
  const qtdComOc = lista.filter(p => p.em_ocorrencia > 0).length;

  tela.innerHTML = `
    ${buscaHtml("qP", "Buscar peça no estoque", "", "Buscar peça")}
    ${qtdComOc ? `<div class="chips"><button type="button" class="chip" id="chPAll" aria-pressed="true">Todas<span class="chip-qtd">${lista.length}</span></button><button type="button" class="chip" id="chPOc" aria-pressed="false">Em ocorrência<span class="chip-qtd">${qtdComOc}</span></button></div>` : ""}
    <div class="cartao" id="lp"></div>`;

  const desenhar = () => {
    const f = filtro.trim().toLowerCase();
    const rows = lista.filter(p => (!f || p.descricao.toLowerCase().includes(f)) && (!soComOc || p.em_ocorrencia > 0));
    $("#lp").innerHTML = rows.length ? rows.map(p => {
      const dispBase = Math.max(0, p.quantidade_estoque - p.em_ocorrencia);
      return `<div class="item toque" data-p="${p.id_peca}" role="button" tabindex="0">
        <div>
          <h4>${esc(p.descricao)}</h4>
          <p>${p.quantidade_estoque} em estoque${p.em_ocorrencia ? ` · <span style="color:var(--erro);font-weight:600">${p.em_ocorrencia} em ocorrência</span> · ${dispBase} utilizáveis` : ""}</p>
        </div>
        <span class="link" style="padding:0;min-height:auto">Alterar</span>
      </div>`;
    }).join("") : '<p class="dica">Nenhuma peça encontrada.</p>';
    $("#lp").querySelectorAll("[data-p]").forEach(el => {
      const abrir = () => formPeca(lista.find(p => p.id_peca == el.dataset.p));
      el.onclick = abrir;
      el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } };
    });
  };

  const formPeca = p => {
    let estoque = p?.quantidade_estoque ?? 1;
    abrirFolha(p ? "Alterar peça" : "Nova peça", `
      <div class="campo"><label for="pDesc">Descrição da peça</label><input id="pDesc" maxlength="150" value="${esc(p?.descricao || "")}" placeholder="Ex.: Bandeja espelhada"></div>
      <div class="campo"><span class="rotulo">Quantidade total em estoque</span>${passoHtml("est", estoque, 999, 0)}</div>
      ${p?.em_ocorrencia ? `<p class="dica" style="margin-bottom:14px">${p.em_ocorrencia} unidade(s) em ocorrência aberta não contam como livres até o conserto ou a reposição.</p>` : ""}
      <button type="button" class="btn" id="pSalvar">Salvar peça</button>`, cx => {
      ligarPassos(cx, (k, v) => (estoque = v));
      const salvarPeca = async () => {
        const body = { descricao: cx.querySelector("#pDesc").value.trim(), quantidade_estoque: estoque };
        if (!body.descricao) return toast("Informe a descrição da peça.", "erro");
        try {
          await api(p ? "/pecas/" + p.id_peca : "/pecas", { method: p ? "PUT" : "POST", body });
          fecharFolha();
          toast("Peça salva.", "ok");
          pecas();
        } catch (e) { toast(e.message, "erro"); }
      };
      cx.querySelector("#pSalvar").onclick = salvarPeca;
      cx.querySelector("#pDesc").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); salvarPeca(); } });
    });
  };

  ligarBusca("qP", val => { filtro = val; desenhar(); });
  $("#chPAll") && ($("#chPAll").onclick = () => { soComOc = false; $("#chPAll").setAttribute("aria-pressed", true); $("#chPOc").setAttribute("aria-pressed", false); desenhar(); });
  $("#chPOc") && ($("#chPOc").onclick = () => { soComOc = true; $("#chPAll").setAttribute("aria-pressed", false); $("#chPOc").setAttribute("aria-pressed", true); desenhar(); });
  $("#novaP").onclick = () => formPeca(null);
  desenhar();
}

// ---------- kits (RF03, RN02) ----------
async function kits() {
  barra({ titulo: "Kits", voltar: "mais", acao: '<button type="button" class="barra-acao" id="novoK">+ Novo</button>' });
  const [lista, ps] = await Promise.all([api("/kits"), api("/pecas")]);
  tela.innerHTML = `<p class="dica" style="margin-bottom:12px">Alterar um kit não muda reservas já feitas: cada reserva guarda a sua própria lista de peças.</p>
    <div class="lista grade-2">${lista.map(k => `
      <div class="cartao toque" data-k="${k.id_kit}" role="button" tabindex="0">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h3 style="font-size:1rem">${esc(k.nome)}</h3>
          <span class="link" style="padding:0;min-height:auto">Alterar</span>
        </div>
        <p class="dica" style="margin-top:6px">${esc(k.pecas.map(p => `${p.quantidade}× ${p.descricao}`).join(" · "))}</p>
      </div>`).join("")}</div>`;

  const formKit = k => {
    let comp = k ? k.pecas.map(p => ({ id_peca: p.id_peca, quantidade: p.quantidade })) : [];
    abrirFolha(k ? "Alterar kit" : "Novo kit", `
      <div class="campo"><label for="kNome">Nome do kit</label><input id="kNome" maxlength="80" value="${esc(k?.nome || "")}" placeholder="Ex.: Kit Circo"></div>
      <p class="rotulo" style="margin-bottom:6px">Peças do kit</p>
      <div id="kComp"></div>
      <div class="dupla" style="margin-top:12px">
        <div class="campo" style="margin:0"><select id="kAdd" aria-label="Peça para adicionar"><option value="">Adicionar peça…</option>
          ${ps.map(p => `<option value="${p.id_peca}">${esc(p.descricao)}</option>`).join("")}</select></div>
        <button type="button" class="btn sec" id="kAddBtn">Adicionar</button>
      </div>
      <button type="button" class="btn" id="kSalvar" style="margin-top:16px">Salvar kit</button>`, cx => {
      const desenhar = () => {
        cx.querySelector("#kComp").innerHTML = comp.length ? comp.map(c => `
          <div class="item">
            <div><h4>${esc(ps.find(p => p.id_peca === c.id_peca)?.descricao || "")}</h4></div>
            ${passoHtml(c.id_peca, c.quantidade, 99, 0)}
          </div>`).join("") : '<p class="dica">Nenhuma peça adicionada ainda.</p>';
        ligarPassos(cx.querySelector("#kComp"), (idp, v) => {
          if (v === 0) { comp = comp.filter(c => c.id_peca != idp); desenhar(); }
          else comp.find(c => c.id_peca == idp).quantidade = v;
        });
      };
      cx.querySelector("#kAddBtn").onclick = () => {
        const id = Number(cx.querySelector("#kAdd").value);
        if (!id) return;
        const ja = comp.find(c => c.id_peca === id);
        if (ja) ja.quantidade++; else comp.push({ id_peca: id, quantidade: 1 });
        cx.querySelector("#kAdd").value = "";
        desenhar();
      };
      cx.querySelector("#kSalvar").onclick = async () => {
        const nome = cx.querySelector("#kNome").value.trim();
        if (!nome || !comp.length) return toast("Informe o nome e ao menos uma peça.", "erro");
        try {
          await api(k ? "/kits/" + k.id_kit : "/kits", { method: k ? "PUT" : "POST", body: { nome, pecas: comp } });
          fecharFolha();
          toast("Kit salvo.", "ok");
          kits();
        } catch (e) { toast(e.message, "erro"); }
      };
      desenhar();
    });
  };

  tela.querySelectorAll("[data-k]").forEach(el => {
    const abrir = () => formKit(lista.find(k => k.id_kit == el.dataset.k));
    el.onclick = abrir;
    el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } };
  });
  $("#novoK").onclick = () => formKit(null);
}

// ---------- disponibilidade (RF04, RN01) ----------
async function disponibilidade() {
  barra({ titulo: "Disponibilidade", sub: "Consulte o que está livre no período", voltar: "mais" });
  const am = new Date(Date.now() + 864e5), dep = new Date(Date.now() + 3 * 864e5);
  tela.innerHTML = `<div class="cartao">
      <p class="rotulo" style="margin-bottom:6px">Retirada</p>
      <div class="dupla">
        <div class="campo"><input id="dI" type="date" value="${sqlData(am)}" aria-label="Data da retirada"></div>
        <div class="campo"><input id="hI" type="time" value="15:00" aria-label="Hora da retirada"></div>
      </div>
      <p class="rotulo" style="margin-bottom:6px">Devolução</p>
      <div class="dupla">
        <div class="campo"><input id="dF" type="date" value="${sqlData(dep)}" aria-label="Data da devolução"></div>
        <div class="campo"><input id="hF" type="time" value="17:00" aria-label="Hora da devolução"></div>
      </div>
      <div class="btns">
        <button type="button" class="btn" id="consultar">Consultar período</button>
        <button type="button" class="btn sec" id="usarNaReserva">Reservar neste período</button>
      </div>
    </div>
    <div id="resDisp"></div>`;

  let soLivres = false;

  const consultar = async () => {
    const ini = `${$("#dI").value} ${$("#hI").value}:00`;
    const fim = `${$("#dF").value} ${$("#hF").value}:00`;
    if (fim <= ini) return toast("A devolução precisa ser depois da retirada.", "erro");
    const d = await api(`/disponibilidade?inicio=${encodeURIComponent(ini)}&fim=${encodeURIComponent(fim)}`);
    $("#resDisp").innerHTML = `
      <div class="secao">
        <div class="secao-topo"><h2>Kits no período</h2></div>
        <div class="lista grade-2">${d.kits.map(k => `
          <div class="cartao">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <h3 style="font-size:1rem">${esc(k.nome)}</h3>
              ${k.disponivel ? '<span class="tag ok">Pode oferecer</span>' : '<span class="tag erro">Indisponível</span>'}
            </div>
            ${k.disponivel ? '<p class="dica" style="margin-top:6px">Todas as peças livres neste período.</p>' : `<p class="dica" style="margin-top:6px;color:var(--erro)">Falta: ${esc(k.faltam.join("; "))}</p>`}
          </div>`).join("")}</div>
      </div>
      <div class="secao">
        <div class="secao-topo">
          <h2>Peças</h2>
          <button type="button" class="link" id="toggleDispLivres">${soLivres ? "Mostrar todas" : "Mostrar só livres"}</button>
        </div>
        <p class="legenda">
          <span><i style="background:var(--ok)"></i>Livre</span>
          <span><i style="background:#6b8fd4"></i>Reservada no período</span>
          <span><i style="background:var(--erro)"></i>Em ocorrência</span>
        </p>
        <div class="cartao" id="dispPecas" style="margin-top:8px"></div>
      </div>`;

    const desenharPecas = () => {
      const lista = soLivres ? d.pecas.filter(p => p.livre > 0) : d.pecas;
      $("#dispPecas").innerHTML = lista.length ? lista.map(p => {
        const detalhes = [];
        if (p.livre <= 0) detalhes.push('<span style="color:var(--erro)">Sem saldo no período</span>');
        if (p.reservada > 0) detalhes.push(`${plural(p.reservada, "reservada", "reservadas")}`);
        if (p.em_ocorrencia > 0) detalhes.push(`${p.em_ocorrencia} em ocorrência`);
        return `
          <div class="item" style="grid-template-columns:1fr">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
              <h4>${esc(p.descricao)}</h4>
              <b style="color:${p.livre <= 0 ? "var(--erro)" : p.livre === 1 ? "var(--aviso)" : "var(--ok)"}">${Math.max(0, p.livre)} de ${p.estoque}</b>
            </div>
            ${detalhes.length ? `<p>${detalhes.join(" · ")}</p>` : ""}
            <div class="medidor">
              <i class="m-livre" style="width:${(100 * Math.max(0, p.livre)) / Math.max(1, p.estoque)}%"></i>
              <i class="m-res" style="width:${(100 * p.reservada) / Math.max(1, p.estoque)}%"></i>
              <i class="m-oc" style="width:${(100 * p.em_ocorrencia) / Math.max(1, p.estoque)}%"></i>
            </div>
          </div>`;
      }).join("") : '<p class="dica">Nenhuma peça livre neste período.</p>';
    };

    $("#toggleDispLivres").onclick = () => {
      soLivres = !soLivres;
      $("#toggleDispLivres").textContent = soLivres ? "Mostrar todas" : "Mostrar só livres";
      desenharPecas();
    };
    desenharPecas();
  };

  $("#consultar").onclick = consultar;
  $("#usarNaReserva").onclick = () => {
    const ini = `${$("#dI").value} ${$("#hI").value}:00`;
    const fim = `${$("#dF").value} ${$("#hF").value}:00`;
    if (fim <= ini) return toast("A devolução precisa ser depois da retirada.", "erro");
    const retD = $("#dI").value;
    const devD = $("#dF").value;
    const meio = new Date(new Date(retD + "T12:00").getTime() + 864e5);
    const festaSug = sqlData(meio) <= devD ? sqlData(meio) : retD;
    const periodoValido = festaSug >= hojeSql() && festaSug >= retD && festaSug <= devD;
    rascunho = {
      ...novoRascunho(),
      etapa: periodoValido ? 2 : 1,
      festa: periodoValido ? festaSug : "",
      retData: retD,
      retHora: $("#hI").value,
      devData: devD,
      devHora: $("#hF").value,
    };
    if (!periodoValido) toast("Ajuste a data da festa para continuar a reserva.", "info");
    location.hash = "nova";
  };
  consultar();
}

// ---------------- inicialização ----------------
atualizarStatusAmbiente();
navegar();
atualizarContador();
