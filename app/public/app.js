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
const FORMA_RESOLUCAO = { CONSERTADA: "consertada", REPOSTA: "reposta" };
const CONDICOES = "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.";
const CHAVE_SEPARACAO = "pegue_e_monte_sep_v1";

const ICONES = {
  lupa: '<svg class="ic-lupa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  zap: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12.5 7.5L4 20l1-3.5A8.5 8.5 0 1 1 20 11.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  tel: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6.6 4h3l1.4 4.2-2 1.6a13 13 0 0 0 5.2 5.2l1.6-2L20 14.4v3A2.6 2.6 0 0 1 17.2 20 15.2 15.2 0 0 1 4 6.8 2.6 2.6 0 0 1 6.6 4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  insta: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/></svg>',
  alerta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l9 16h-18z"/><path d="M12 10v4.2M12 16.9v.3"/></svg>',
  agenda: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.8l3.2 1.9"/></svg>',
  clientes: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5a7 7 0 0 1 14 0"/></svg>',
  pecas: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/></svg>',
  kits: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>',
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.8-5"/></svg>',
};

// ---------------- utilidades e formatação ----------------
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

function dataCurta(s) {
  if (!s) return "—";
  const d = paraData(s.length === 10 ? s + " 12:00" : s);
  if (isNaN(d)) return "—";
  const mesmoAno = d.getFullYear() === new Date().getFullYear();
  const base = d.toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    ...(mesmoAno ? {} : { year: "2-digit" }),
  }).replace(/\./g, "");
  return base;
}

const dataCompleta = s => {
  if (!s) return "—";
  const d = paraData(s.length === 10 ? s + " 12:00" : s);
  return isNaN(d) ? "—" : d.toLocaleDateString("pt-BR");
};
const hora = s => s ? s.slice(11, 16) : "";
const dataHora = s => s ? `${dataCurta(s)} · ${hora(s)}` : "—";
const textoResolucao = o => `${FORMA_RESOLUCAO[o.forma_resolucao] || "resolvida"} em ${dataCurta(o.data_resolucao)}`;
const dinheiro = v => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const tag = st => `<span class="tag ${st}">${STATUS[st] || st}</span>`;
const tagTipoCliente = tipo => `<span class="tag ${tipo === "PJ" ? "pj" : "pf"}">${tipo === "PJ" ? "PJ" : "PF"}</span>`;
const soDigitos = t => String(t || "").replace(/\D/g, "");

// Remove DDI 55 quando o número vem colado direto do WhatsApp (+55 81 9xxxx-xxxx)
function digitosBr(t) {
  const s = String(t || "").trim();
  const d = soDigitos(s);
  if ((s.startsWith("+55") || d.startsWith("55")) && (d.length === 12 || d.length === 13)) {
    return d.slice(2);
  }
  return d;
}

function formatarMascaraTel(bruto) {
  const d = digitosBr(bruto).slice(0, 11);
  if (d.length > 6) return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  if (d.length > 2) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return d;
}

function formatarMascaraCpf(bruto) {
  const d = soDigitos(bruto).slice(0, 11);
  if (d.length > 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  if (d.length > 6) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  if (d.length > 3) return `${d.slice(0, 3)}.${d.slice(3)}`;
  return d;
}

function formatarMascaraCnpj(bruto) {
  const d = soDigitos(bruto).slice(0, 14);
  if (d.length > 12) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  if (d.length > 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  if (d.length > 5) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length > 2) return `${d.slice(0, 2)}.${d.slice(2)}`;
  return d;
}

const linkZap = (tel, texto = "") => `https://wa.me/55${digitosBr(tel)}${texto ? "?text=" + encodeURIComponent(texto) : ""}`;
const linkTel = tel => `tel:+55${digitosBr(tel)}`;
const linkInsta = ig => {
  const limpo = String(ig || "").trim().replace(/^@+/, "").replace(/[^A-Za-z0-9._]/g, "");
  return limpo ? `https://instagram.com/${limpo}` : "";
};

function extrairNumeroBusca(texto) {
  const limpo = String(texto || "").trim();
  const m = /^(?:n[º°o]?\s*|#\s*)?0*(\d+)$/i.exec(limpo);
  return m ? Number(m[1]) : null;
}

function moedaValida(v) {
  const s = String(v ?? "").trim().replace(/^R\$\s*/i, "");
  if (!s) return NaN;
  const normalizado = s.includes(",")
    ? s.replace(/\./g, "").replace(",", ".")
    : s;
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalizado)) return NaN;
  const n = Number(normalizado);
  return Number.isFinite(n) && n >= 0 && n <= 99999999.99 ? n : NaN;
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const vazioHtml = (icone, titulo, sub = "", cta = "") => `
  <div class="vazio">
    <span class="vazio-ic">${icone}</span>
    <strong>${titulo}</strong>
    ${sub ? `<p class="dica">${sub}</p>` : ""}
    ${cta}
  </div>`;

const atalhoDisponibilidadeHtml = () => `
  <a class="atalho-disp" href="#disponibilidade">
    <span>${ICONES.relogio}Consultar disponibilidade por período</span>
    <b>Abrir ›</b>
  </a>`;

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

function imprimirHtml(html) {
  const area = $("#areaImpressao");
  if (!area) return;
  area.innerHTML = `<div class="imp-doc">${html}</div>`;
  window.print();
}

function toast(msg, tipo = "") {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.className = "toast" + (tipo ? " " + tipo : "");
  t.hidden = false;
  clearTimeout(t._t);
  t._t = setTimeout(() => (t.hidden = true), 4000);
}

// Persistência leve em localStorage para o checklist físico de separação no terraço (RF08)
function lerSeparacao(idReserva) {
  try {
    const tudo = JSON.parse(localStorage.getItem(CHAVE_SEPARACAO) || "{}");
    return Array.isArray(tudo[idReserva]) ? new Set(tudo[idReserva].map(Number)) : new Set();
  } catch {
    return new Set();
  }
}
function salvarSeparacao(idReserva, conjuntoIds) {
  try {
    const tudo = JSON.parse(localStorage.getItem(CHAVE_SEPARACAO) || "{}");
    if (conjuntoIds && conjuntoIds.size) tudo[idReserva] = [...conjuntoIds];
    else delete tudo[idReserva];
    localStorage.setItem(CHAVE_SEPARACAO, JSON.stringify(tudo));
  } catch { /* opcional */ }
}

// ---------------- barra superior, histórico inteligente e rodapé ----------------
const historicoRotas = [];
let rotaAtual = "";

function destinoVoltar(padrao) {
  for (let i = historicoRotas.length - 1; i >= 0; i--) {
    const cand = historicoRotas[i];
    if (cand && cand !== rotaAtual && !cand.startsWith("retirada-") && !cand.startsWith("devolucao-")) {
      return () => {
        historicoRotas.splice(i);
        location.hash = cand;
      };
    }
  }
  return padrao;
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
  document.body.classList.toggle("com-rodape", Boolean(html));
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
  const btnDatas = $("#bannerDatas");
  const statusEl = $("#sidebarStatus");
  const datasAntigas = window.MODO_DEMO && hojeSql() > "2026-12-28";
  if (banner) banner.hidden = !window.MODO_DEMO;
  if (btnDatas) btnDatas.hidden = !datasAntigas;
  if (statusEl) {
    statusEl.innerHTML = window.MODO_DEMO
      ? `<span class="status-ponto demo">Modo demonstração</span><span>Dados de exemplo salvos só neste navegador.</span>
         <div style="display:flex;gap:10px;flex-wrap:wrap">
           ${datasAntigas ? '<button type="button" class="link" id="sidebarDatas" style="padding:2px 0;min-height:auto">Trazer datas p/ hoje</button>' : ""}
           <button type="button" class="link" id="sidebarReset" style="padding:2px 0;min-height:auto">Restaurar exemplo</button>
         </div>`
      : `<span class="status-ponto">Banco MySQL ativo</span><span>Operação em tempo real (Node.js puro).</span>`;
    $("#sidebarReset") && ($("#sidebarReset").onclick = confirmarResetDemo);
    $("#sidebarDatas") && ($("#sidebarDatas").onclick = confirmarDatasDemo);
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

function confirmarDatasDemo() {
  confirmar("Atualizar datas para o mês atual?", "Desloca as reservas do exemplo mantendo os mesmos intervalos de dias para facilitar testes hoje.", "Atualizar datas", () => {
    window.demoAtualizarDatas?.();
    rascunho = null;
    toast("Datas de exemplo trazidas para o período atual.", "ok");
    atualizarStatusAmbiente();
    navegar();
    atualizarContador();
  });
}

$("#bannerReset") && ($("#bannerReset").onclick = confirmarResetDemo);
$("#bannerDatas") && ($("#bannerDatas").onclick = confirmarDatasDemo);

// ---------------- dialog nativo (bottom sheet mobile / modal desktop) ----------------
let ultimoFocoModal = null;

function abrirFolha(titulo, html, aoMontar, opcoes = {}) {
  const folha = $("#folha");
  ultimoFocoModal = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  $("#folhaTitulo").textContent = titulo;
  $("#folhaCorpo").innerHTML = html;
  folha.classList.toggle("larga", Boolean(opcoes.larga));
  if (!folha.open) {
    if (typeof folha.showModal === "function") folha.showModal();
    else folha.setAttribute("open", "");
  }
  document.body.style.overflow = "hidden";
  aoMontar?.($("#folhaCorpo"));
  setTimeout(() => {
    const alvo = $("#folhaCorpo").querySelector("input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button.btn:not([disabled])");
    alvo?.focus();
  }, 40);
}

function fecharFolha() {
  const folha = $("#folha");
  if (!folha) return;
  if (folha.open) {
    if (typeof folha.close === "function") folha.close();
    else folha.removeAttribute("open");
  }
  folha.classList.remove("larga");
  document.body.style.overflow = "";
  if (ultimoFocoModal && document.contains(ultimoFocoModal)) {
    ultimoFocoModal.focus({ preventScroll: true });
  }
  ultimoFocoModal = null;
}

$("#folhaFechar").onclick = fecharFolha;
$("#folha").addEventListener("click", e => {
  if (e.target === $("#folha")) fecharFolha();
});
$("#folha").addEventListener("close", () => {
  document.body.style.overflow = "";
});

function confirmar(titulo, texto, rotulo, aoConfirmar, perigo = false) {
  abrirFolha(titulo, `<p class="dica" style="margin-bottom:18px">${texto}</p>
    <div class="btns"><button class="btn sec" type="button" id="cNao">Cancelar</button><button class="btn ${perigo ? "perigo" : ""}" type="button" id="cSim">${rotulo}</button></div>`, c => {
    c.querySelector("#cNao").onclick = fecharFolha;
    c.querySelector("#cSim").onclick = async () => { fecharFolha(); await aoConfirmar(); };
  });
}

function mostrarModalConflitos(conflitos, titulo = "Atenção: reservas futuras afetadas") {
  if (!conflitos?.length) return;
  abrirFolha(titulo, `
    <p class="dica" style="margin-bottom:12px">As peças em ocorrência aberta deixaram ${plural(conflitos.length, "reserva agendada", "reservas agendadas")} sem saldo suficiente até o conserto ou a reposição:</p>
    <div class="lista" style="margin-bottom:14px">${conflitos.map(cf => `
      <div class="cartao" style="padding:12px;border-color:#f3cc7e;background:#fffdf7">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
          <strong>Reserva nº ${cf.id_reserva} · ${esc(cf.cliente)}</strong>
          <span class="tag aviso">Festa ${dataCurta(cf.data_festa)}</span>
        </div>
        <p class="dica" style="margin-top:4px;color:var(--erro);font-weight:600">
          ${cf.pecas.map(p => `${esc(p.descricao)} (falta ${p.faltam}×)`).join(" · ")}
        </p>
        <div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap">
          <a class="link" style="padding:0;min-height:auto" href="#reserva-${cf.id_reserva}" data-fechar-ir>Abrir reserva</a>
          <a class="link" style="padding:0;min-height:auto;color:var(--zap)" href="${linkZap(cf.telefone, `Olá, ${cf.cliente.split(" ")[0]}! Aqui é da Pegue e Monte, sobre a sua reserva nº ${cf.id_reserva} (${dataCurta(cf.data_festa)}).`)}" target="_blank" rel="noopener">Falar no WhatsApp</a>
        </div>
      </div>`).join("")}
    </div>
    <div class="btns">
      <button type="button" class="btn sec" id="fecharCf">Entendi</button>
      <a class="btn" href="#ocorrencias" id="irOcCf">Ver ocorrências abertas</a>
    </div>`, c => {
    c.querySelector("#fecharCf").onclick = fecharFolha;
    c.querySelector("#irOcCf").onclick = fecharFolha;
    c.querySelectorAll("[data-fechar-ir]").forEach(a => (a.onclick = fecharFolha));
  });
}

// ---------------- controle híbrido − [input] + acessível (>= 44px) ----------------
const passoHtml = (id, valor, max, min = 0, rotuloAria = "Quantidade") =>
  `<div class="passo" data-passo="${id}" data-min="${min}" data-max="${max}">
    <button type="button" data-d="-1" aria-label="Diminuir" ${valor <= min ? "disabled" : ""}>−</button>
    <input type="number" class="passo-inp" inputmode="numeric" min="${min}" max="${max}" value="${valor}" aria-label="${esc(rotuloAria)}" ${max <= min && valor <= min ? "disabled" : ""}>
    <button type="button" data-d="1" aria-label="Aumentar" ${valor >= max ? "disabled" : ""}>+</button>
  </div>`;

function ligarPassos(raiz, aoMudar) {
  raiz.querySelectorAll("[data-passo]").forEach(p => {
    const inp = p.querySelector(".passo-inp");
    const btnMenos = p.querySelector('[data-d="-1"]');
    const btnMais = p.querySelector('[data-d="1"]');

    const aplicar = (bruto, normalizarCampo = true) => {
      const min = Number(p.dataset.min), max = Number(p.dataset.max);
      const num = Number.isFinite(bruto) ? Math.trunc(bruto) : min;
      const v = Math.min(max, Math.max(min, num));
      if (normalizarCampo) inp.value = String(v);
      btnMenos.disabled = v <= min;
      btnMais.disabled = v >= max;
      inp.disabled = max <= min && v <= min;
      aoMudar(p.dataset.passo, v);
    };

    p.querySelectorAll("button").forEach(b => (b.onclick = () => {
      aplicar(Number(inp.value || 0) + Number(b.dataset.d), true);
    }));
    inp.oninput = () => {
      if (inp.value === "") return;
      aplicar(Number(inp.value), false);
    };
    inp.onchange = () => aplicar(Number(inp.value || 0), true);
    inp.onblur = () => aplicar(Number(inp.value || 0), true);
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

// ---------------- roteamento com proteção contra concorrência ----------------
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

let seqNav = 0;

async function navegar() {
  const h = location.hash.slice(1) || "agenda";
  const meuSeq = ++seqNav;
  if (rotaAtual && rotaAtual !== h) {
    historicoRotas.push(rotaAtual);
    if (historicoRotas.length > 20) historicoRotas.shift();
  }
  rotaAtual = h;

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
      await fn(m[1] ? Number(m[1]) : undefined, () => meuSeq === seqNav);
    } catch (e) {
      if (meuSeq !== seqNav) return;
      tela.innerHTML = vazioHtml(
        ICONES.alerta,
        "Não foi possível carregar os dados",
        esc(e.message),
        `<div class="vazio-acoes">
          <button type="button" class="btn sec peq" id="tentarNovamente">Tentar novamente</button>
          ${!window.MODO_DEMO ? '<button type="button" class="btn peq" id="ativarDemoFallback">Usar modo demonstração</button>' : ""}
        </div>`
      );
      $("#tentarNovamente") && ($("#tentarNovamente").onclick = navegar);
      $("#ativarDemoFallback") && ($("#ativarDemoFallback").onclick = () => {
        try { sessionStorage.setItem("pegue_e_monte_demo_ativo", "1"); } catch {}
        window.MODO_DEMO = true;
        atualizarStatusAmbiente();
        navegar();
        atualizarContador();
      });
    }
    if (meuSeq === seqNav) tela.focus({ preventScroll: true });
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
// AGENDA: resumo operacional + visão da semana + retiradas e devoluções
// =====================================================================
const estadoAgenda = { filtro: "todos", diaSelecionado: "", offsetSemana: 0 };

function inicioSemana(offsetSem = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetSem * 7);
  return d;
}

async function agenda() {
  const hojeExtenso = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  barra({ titulo: "Agenda", sub: hojeExtenso.charAt(0).toUpperCase() + hojeExtenso.slice(1) });
  const [resumo, todas] = await Promise.all([api("/resumo"), api("/reservas")]);
  const agora = new Date();
  const statusMap = Object.fromEntries((resumo.status || []).map(s => [s.status, Number(s.qtd)]));
  const qtdReservadas = statusMap.RESERVADA || 0;
  const qtdRetiradas = statusMap.RETIRADA || 0;
  const qtdAbertas = Number(resumo.ocorrenciasAbertas || 0);
  const conflitos = resumo.alertasConflito || [];
  const idsEmRisco = new Set(conflitos.map(c => c.id_reserva));

  const todosEventos = [
    ...todas.filter(r => r.status === "RESERVADA").map(r => ({ r, quando: r.data_hora_retirada, tipo: "retirada" })),
    ...todas.filter(r => r.status === "RETIRADA").map(r => ({ r, quando: r.data_hora_devolucao, tipo: "devolucao" })),
  ].sort((a, b) => a.quando.localeCompare(b.quando));

  const qtdAtrasados = todosEventos.filter(e => paraData(e.quando) < agora).length;
  if (estadoAgenda.filtro === "atrasados" && !qtdAtrasados) estadoAgenda.filtro = "todos";

  tela.innerHTML = `
    ${atalhoDisponibilidadeHtml()}
    <div class="resumo">
      <a href="#reservas" class="kpi-retirar" data-filtro="RESERVADA"><b>${qtdReservadas}</b><span>A retirar</span></a>
      <a href="#reservas" class="kpi-festa" data-filtro="RETIRADA"><b>${qtdRetiradas}</b><span>Em festa</span></a>
      <a href="#ocorrencias" class="${qtdAbertas ? "alerta" : ""}"><b>${qtdAbertas}</b><span>Ocorrências</span></a>
    </div>
    ${qtdAtrasados ? `<button type="button" class="aviso-atraso" id="btnAtrasados">
      <span class="aviso-esq">${ICONES.alerta}<span>${plural(qtdAtrasados, "pendência em atraso", "pendências em atraso")} — toque para filtrar</span></span>
      <span class="aviso-seta">›</span>
    </button>` : ""}
    ${conflitos.length ? `<button type="button" class="aviso-conflito" id="btnConflitos">
      <span class="aviso-esq">${ICONES.alerta}<span>${plural(conflitos.length, "reserva futura afetada", "reservas futuras afetadas")} por peça em ocorrência</span></span>
      <span class="aviso-seta">›</span>
    </button>` : ""}
    <div class="semana-card" id="blocoSemana"></div>
    <div class="chips" style="margin-top:14px" role="group" aria-label="Filtrar agenda" id="chipsAgenda"></div>
    <div id="listaAgenda"></div>`;

  const desenharSemana = () => {
    const base = inicioSemana(estadoAgenda.offsetSemana);
    const dias = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(base.getTime() + i * 864e5);
      const iso = sqlData(dt);
      const evDia = todosEventos.filter(e => e.quando.slice(0, 10) === iso);
      return {
        iso,
        sem: dt.toLocaleDateString("pt-BR", { weekday: "short" }).replace(/\./g, "").slice(0, 3),
        num: pad(dt.getDate()),
        ret: evDia.some(e => e.tipo === "retirada"),
        dev: evDia.some(e => e.tipo === "devolucao"),
      };
    });
    const mesTitulo = base.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    $("#blocoSemana").innerHTML = `
      <div class="semana-topo">
        <strong>${mesTitulo.charAt(0).toUpperCase() + mesTitulo.slice(1)}${estadoAgenda.diaSelecionado ? ` · <button type="button" class="link" id="limparDiaAg" style="padding:0;min-height:auto;font-size:.8rem">ver todos os dias</button>` : ""}</strong>
        <div class="semana-nav">
          <button type="button" id="semAnt" aria-label="Semana anterior">‹</button>
          <button type="button" id="semHoje">Hoje</button>
          <button type="button" id="semProx" aria-label="Próxima semana">›</button>
        </div>
      </div>
      <div class="semana-grade">
        ${dias.map(d => `
          <button type="button" class="semana-dia ${d.iso === hojeSql() ? "hoje" : ""}" data-dia="${d.iso}" aria-pressed="${estadoAgenda.diaSelecionado === d.iso}">
            <small>${esc(d.sem)}</small>
            <b>${d.num}</b>
            <span class="semana-pontos">
              ${d.ret ? '<i class="p-ret" title="Retirada"></i>' : ""}
              ${d.dev ? '<i class="p-dev" title="Devolução"></i>' : ""}
            </span>
          </button>`).join("")}
      </div>`;

    $("#semAnt").onclick = () => { estadoAgenda.offsetSemana--; desenharSemana(); };
    $("#semProx").onclick = () => { estadoAgenda.offsetSemana++; desenharSemana(); };
    $("#semHoje").onclick = () => { estadoAgenda.offsetSemana = 0; estadoAgenda.diaSelecionado = ""; desenharSemana(); desenharLista(); };
    $("#limparDiaAg") && ($("#limparDiaAg").onclick = () => { estadoAgenda.diaSelecionado = ""; desenharSemana(); desenharLista(); });
    $("#blocoSemana").querySelectorAll("[data-dia]").forEach(b => (b.onclick = () => {
      estadoAgenda.diaSelecionado = estadoAgenda.diaSelecionado === b.dataset.dia ? "" : b.dataset.dia;
      desenharSemana();
      desenharLista();
    }));
  };

  const desenharChips = () => {
    const opcoes = [
      ["todos", "Tudo", todosEventos.length],
      ["retirada", "Retiradas", todosEventos.filter(e => e.tipo === "retirada").length],
      ["devolucao", "Devoluções", todosEventos.filter(e => e.tipo === "devolucao").length],
      ...(qtdAtrasados ? [["atrasados", "Em atraso", qtdAtrasados]] : []),
    ];
    $("#chipsAgenda").innerHTML = opcoes.map(([k, rotulo, qtd]) =>
      `<button type="button" class="chip" data-ag="${k}" aria-pressed="${estadoAgenda.filtro === k}">${rotulo}<span class="chip-qtd">${qtd}</span></button>`
    ).join("");
    $("#chipsAgenda").querySelectorAll("[data-ag]").forEach(b => (b.onclick = () => {
      estadoAgenda.filtro = b.dataset.ag;
      desenharChips();
      desenharLista();
    }));
  };

  const desenharLista = () => {
    const eventos = todosEventos.filter(e => {
      if (estadoAgenda.diaSelecionado && e.quando.slice(0, 10) !== estadoAgenda.diaSelecionado) return false;
      if (estadoAgenda.filtro === "atrasados") return paraData(e.quando) < agora;
      return estadoAgenda.filtro === "todos" || e.tipo === estadoAgenda.filtro;
    });

    if (!eventos.length) {
      $("#listaAgenda").innerHTML = vazioHtml(
        ICONES.agenda,
        estadoAgenda.diaSelecionado ? `Nenhuma movimentação em ${dataCurta(estadoAgenda.diaSelecionado)}` : "Nenhuma retirada ou devolução pendente",
        estadoAgenda.diaSelecionado
          ? "Toque novamente no dia selecionado ou veja toda a agenda."
          : "Quando novas reservas forem registradas, os horários aparecerão organizados por dia.",
        estadoAgenda.diaSelecionado
          ? '<button type="button" class="btn sec peq" id="verTodaAg">Mostrar toda a agenda</button>'
          : '<a class="btn laranja peq" href="#nova">+ Nova reserva</a>'
      );
      $("#verTodaAg") && ($("#verTodaAg").onclick = () => { estadoAgenda.diaSelecionado = ""; estadoAgenda.filtro = "todos"; desenharSemana(); desenharChips(); desenharLista(); });
      return;
    }

    const porDia = {};
    eventos.forEach(e => {
      const chave = !estadoAgenda.diaSelecionado && paraData(e.quando) < agora ? "0000-atrasadas" : e.quando.slice(0, 10);
      (porDia[chave] ??= []).push(e);
    });
    const amanha = sqlData(new Date(agora.getTime() + 864e5));
    const rotuloDia = d => d === "0000-atrasadas" ? "Em atraso" : d === hojeSql() ? "Hoje" : d === amanha ? "Amanhã" : dataCurta(d);

    $("#listaAgenda").innerHTML = Object.entries(porDia).map(([dia, evs]) => `
      <p class="dia ${dia === "0000-atrasadas" ? "atrasado-titulo" : ""}">${rotuloDia(dia)} · ${evs.length}</p>
      <div class="lista grade-2">${evs.map(({ r, quando, tipo }) => {
        const atrasado = paraData(quando) < agora;
        const emRisco = idsEmRisco.has(r.id_reserva);
        const msgZap = tipo === "retirada"
          ? `Olá, ${r.cliente.split(" ")[0]}! Lembrando da retirada da sua reserva nº ${r.id_reserva} (${dataHora(r.data_hora_retirada)}).`
          : `Olá, ${r.cliente.split(" ")[0]}! Sobre a devolução da reserva nº ${r.id_reserva} (${dataHora(r.data_hora_devolucao)}).`;
        return `<div class="evento-wrap ${atrasado ? "atrasado" : ""} ${emRisco ? "em-risco" : ""}">
          <div class="evento-linha">
            <a class="evento" href="#reserva-${r.id_reserva}">
              <div class="hora">${hora(quando)}<small>${atrasado ? dataCurta(quando) : (tipo === "retirada" ? "Retira" : "Devolve")}</small></div>
              <div style="min-width:0">
                <h3>${esc(r.cliente)}</h3>
                <p>${esc(r.kits || "Peças avulsas")}${r.kits && r.avulsas ? " + avulsas" : ""} · nº ${r.id_reserva}</p>
              </div>
              <span class="tag ${atrasado ? "erro" : emRisco ? "aviso" : (tipo === "retirada" ? "RESERVADA" : "RETIRADA")}">${emRisco ? "Peça em falta" : tipo === "retirada" ? "Retirada" : "Devolução"}</span>
            </a>
            <a class="evento-zap" href="${linkZap(r.telefone, msgZap)}" target="_blank" rel="noopener" aria-label="Falar com ${esc(r.cliente)} no WhatsApp" title="WhatsApp">${ICONES.zap}</a>
          </div>
          <div class="evento-acoes">
            <a href="#reserva-${r.id_reserva}">Detalhes e lista</a>
            <a class="acao-direta" href="#${tipo === "retirada" ? "retirada" : "devolucao"}-${r.id_reserva}">${tipo === "retirada" ? "Conferir saída ›" : "Conferir devolução ›"}</a>
          </div>
        </div>`;
      }).join("")}</div>`).join("");
  };

  // Limpa busca/período antigos ao clicar em KPI da Agenda para refletir o número exato
  tela.querySelectorAll("[data-filtro]").forEach(a => a.addEventListener("click", () => {
    estadoReservas.status = a.dataset.filtro;
    estadoReservas.busca = "";
    estadoReservas.inicio = "";
    estadoReservas.fim = "";
  }));

  $("#btnAtrasados") && ($("#btnAtrasados").onclick = () => {
    estadoAgenda.diaSelecionado = "";
    estadoAgenda.filtro = estadoAgenda.filtro === "atrasados" ? "todos" : "atrasados";
    desenharSemana();
    desenharChips();
    desenharLista();
    $("#chipsAgenda")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  $("#btnConflitos") && ($("#btnConflitos").onclick = () => mostrarModalConflitos(conflitos));

  desenharSemana();
  desenharChips();
  desenharLista();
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
    ${atalhoDisponibilidadeHtml()}
    ${buscaHtml("q", "Buscar por cliente ou nº da reserva (ex.: 7, nº 7)", estadoReservas.busca, "Buscar reserva")}
    <div class="chips" role="group" aria-label="Filtrar por status">
      ${[["", "Todas"], ...Object.entries(STATUS)].map(([k, v]) =>
        `<button type="button" class="chip" data-st="${k}" aria-pressed="${estadoReservas.status === k}">${v}<span class="chip-qtd">${contagens[k] || 0}</span></button>`
      ).join("")}
    </div>
    <p class="dica" id="periodoAtivo" style="margin-bottom:10px"></p>
    <div class="lista grade-2" id="lista"></div>`;

  const desenhar = () => {
    const q = estadoReservas.busca.trim().toLowerCase();
    const qDig = soDigitos(q);
    const numQ = extrairNumeroBusca(q);
    const rows = todas.filter(r =>
      (!estadoReservas.status || r.status === estadoReservas.status) &&
      (!q ||
        r.cliente.toLowerCase().includes(q) ||
        (r.razao_social || "").toLowerCase().includes(q) ||
        (qDig && soDigitos(r.documento).includes(qDig)) ||
        (numQ !== null && r.id_reserva === numQ)) &&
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
    const inicioMes = sqlData(new Date(agora.getFullYear(), agora.getMonth(), 1));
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
        const tipo = btn.dataset.atalho;
        c.querySelector("#pi").value = tipo === "mes" ? inicioMes : hojeSql();
        c.querySelector("#pf").value = tipo === "7" ? mais7 : tipo === "mes" ? fimMes : mais30;
      }));
      c.querySelector("#limparModal").onclick = () => { estadoReservas.inicio = estadoReservas.fim = ""; fecharFolha(); desenhar(); };
      c.querySelector("#aplicar").onclick = () => {
        const ini = c.querySelector("#pi").value;
        const fim = c.querySelector("#pf").value;
        if (ini && fim && fim < ini) {
          return toast("A data final precisa ser igual ou posterior à data inicial.", "erro");
        }
        estadoReservas.inicio = ini;
        estadoReservas.fim = fim;
        fecharFolha();
        desenhar();
      };
    });
  };
  desenhar();
}

// =====================================================================
// DETALHE DA RESERVA, SEPARAÇÃO E CONTRATO COMPLETO (RF06, RF08, RF09)
// =====================================================================
function porPeca(itens) {
  const m = {};
  itens.forEach(i => {
    m[i.id_peca] ??= { id_peca: i.id_peca, descricao: i.descricao, quantidade: 0, origens: new Set() };
    m[i.id_peca].quantidade += i.quantidade;
    if (i.origem) m[i.id_peca].origens.add(i.origem);
  });
  return Object.values(m)
    .map(p => ({ ...p, origens: [...p.origens] }))
    .sort((a, b) => a.descricao.localeCompare(b.descricao));
}

function textoLista(r, itens) {
  const grupos = {};
  itens.forEach(i => (grupos[i.origem] ??= []).push(i));
  return `Pegue e Monte · Reserva nº ${r.id_reserva}\nCliente: ${r.cliente}\nFesta: ${dataCurta(r.data_festa)}\nRetirada: ${dataHora(r.data_hora_retirada)}\nDevolução: ${dataHora(r.data_hora_devolucao)}\n\n` +
    Object.entries(grupos).map(([g, its]) => `${g}:\n` + its.map(i => `- ${i.quantidade}x ${i.descricao}`).join("\n")).join("\n\n");
}

function textoContratoResumo(r, itens, condicoesTexto, assinaturaDataHora = null, idContrato = null) {
  const consolidadas = porPeca(itens);
  const cab = idContrato ? `Contrato nº ${idContrato} · Reserva nº ${r.id_reserva}` : `Minuta de Contrato · Reserva nº ${r.id_reserva}`;
  const linhaDoc = r.documento
    ? `${r.tipo_cliente === "PJ" ? "CNPJ" : "CPF"}: ${r.documento}\n` +
      (r.tipo_cliente === "PJ" && r.razao_social ? `Razão social: ${r.razao_social}\n` : "") +
      (r.tipo_cliente === "PJ" && r.nome_responsavel ? `Responsável: ${r.nome_responsavel}\n` : "")
    : "";
  return `PEGUE E MONTE · CONTRATO DE LOCAÇÃO\n${cab}\n\n` +
    `Cliente: ${r.cliente} (${r.telefone})\n` +
    linhaDoc +
    `Data da festa: ${dataCompleta(r.data_festa)}\n` +
    `Retirada: ${dataHora(r.data_hora_retirada)}\n` +
    `Devolução: ${dataHora(r.data_hora_devolucao)}\n\n` +
    `ITENS LOCADOS:\n` +
    consolidadas.map(p => `- ${p.quantidade}x ${p.descricao}`).join("\n") +
    `\n\nCONDIÇÕES:\n${condicoesTexto}\n\n` +
    (assinaturaDataHora ? `Firmado em: ${dataHora(assinaturaDataHora)}` : "Assinatura presencial na retirada do material.");
}

function abrirModalContrato(r, itens, condicoesTexto, contratoSalvo = null) {
  const consolidadas = porPeca(itens);
  const total = consolidadas.reduce((s, p) => s + p.quantidade, 0);
  const tituloDoc = contratoSalvo ? `Contrato nº ${contratoSalvo.id_contrato}` : "Minuta do Contrato de Locação";
  const textoPlano = textoContratoResumo(r, itens, condicoesTexto, contratoSalvo?.data_hora_assinatura, contratoSalvo?.id_contrato);

  abrirFolha(tituloDoc, `
    <div class="doc-contrato">
      <h3>Pegue e Monte · Locação de Decoração</h3>
      <p class="doc-sub">Reserva nº ${r.id_reserva}${contratoSalvo ? ` · Contrato nº ${contratoSalvo.id_contrato} · Firmado em ${dataHora(contratoSalvo.data_hora_assinatura)}` : " · Conferência para assinatura na retirada"}</p>
      <dl class="info">
        <dt>Cliente</dt><dd>${esc(r.cliente)} ${r.tipo_cliente ? tagTipoCliente(r.tipo_cliente) : ""}</dd>
        ${r.documento ? `<dt>${r.tipo_cliente === "PJ" ? "CNPJ" : "CPF"}</dt><dd>${esc(r.documento)}</dd>` : ""}
        ${r.tipo_cliente === "PJ" && r.razao_social ? `<dt>Razão social</dt><dd>${esc(r.razao_social)}</dd>` : ""}
        ${r.tipo_cliente === "PJ" && r.nome_responsavel ? `<dt>Responsável</dt><dd>${esc(r.nome_responsavel)}</dd>` : ""}
        <dt>WhatsApp</dt><dd>${esc(r.telefone)}</dd>
        <dt>Data da festa</dt><dd>${dataCompleta(r.data_festa)}</dd>
        <dt>Retirada</dt><dd>${dataHora(r.data_hora_retirada)}</dd>
        <dt>Devolução</dt><dd>${dataHora(r.data_hora_devolucao)}</dd>
      </dl>
      <div class="doc-bloco">
        <strong>Peças e quantidades (${plural(total, "unidade", "unidades")})</strong>
        <table class="doc-tabela">
          <tbody>
            ${consolidadas.map(p => `<tr><td>${esc(p.descricao)}</td><td>${p.quantidade}×</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
      <div class="doc-bloco">
        <strong>Condições para peças quebradas ou faltando</strong>
        <p>${esc(condicoesTexto)}</p>
      </div>
      <p class="doc-assinatura">${contratoSalvo ? `Contrato assinado em ${dataHora(contratoSalvo.data_hora_assinatura)}.` : "Sem contrato assinado, o material não sai (RN04)."}</p>
    </div>
    <div class="btns">
      <button type="button" class="btn sec peq" id="copiarContrato">Copiar texto</button>
      <button type="button" class="btn sec peq" id="impContrato">Imprimir / PDF</button>
      <a class="btn zap peq" href="${linkZap(r.telefone, textoPlano)}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
    </div>`, c => {
    c.querySelector("#copiarContrato").onclick = async () => {
      const ok = await copiarTexto(textoPlano);
      toast(ok ? "Contrato copiado para a área de transferência." : "Não foi possível copiar automaticamente.", ok ? "ok" : "erro");
    };
    c.querySelector("#impContrato").onclick = () => {
      imprimirHtml(`
        <h1>Pegue e Monte · Contrato de Locação</h1>
        <p class="imp-sub">Reserva nº ${r.id_reserva}${contratoSalvo ? ` · Contrato nº ${contratoSalvo.id_contrato}` : ""}</p>
        <div class="imp-grade">
          <div><strong>Cliente (${r.tipo_cliente === "PJ" ? "PJ" : "PF"}):</strong> ${esc(r.cliente)}</div>
          <div><strong>Telefone (WhatsApp):</strong> ${esc(r.telefone)}</div>
          ${r.documento ? `<div><strong>${r.tipo_cliente === "PJ" ? "CNPJ" : "CPF"}:</strong> ${esc(r.documento)}</div>` : ""}
          ${r.tipo_cliente === "PJ" && r.nome_responsavel ? `<div><strong>Responsável:</strong> ${esc(r.nome_responsavel)}</div>` : ""}
          ${r.tipo_cliente === "PJ" && r.razao_social ? `<div style="grid-column:1/-1"><strong>Razão social:</strong> ${esc(r.razao_social)}</div>` : ""}
          <div><strong>Data da festa:</strong> ${dataCompleta(r.data_festa)}</div>
          <div><strong>Status:</strong> ${esc(STATUS[r.status] || r.status)}</div>
          <div><strong>Retirada:</strong> ${dataHora(r.data_hora_retirada)}</div>
          <div><strong>Devolução:</strong> ${dataHora(r.data_hora_devolucao)}</div>
        </div>
        <div class="imp-secao">
          <h2>Relação de Peças Locadas (${plural(total, "unidade", "unidades")})</h2>
          <table class="imp-tabela">
            <thead><tr><th>Peça</th><th>Origem</th><th>Qtd.</th></tr></thead>
            <tbody>
              ${itens.map(i => `<tr><td>${esc(i.descricao)}</td><td>${esc(i.origem)}</td><td>${i.quantidade}×</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
        <div class="imp-secao">
          <h2>Condições de Locação (Quebra ou Falta)</h2>
          <div class="imp-condicoes">${esc(condicoesTexto)}</div>
        </div>
        <div class="imp-assinaturas">
          <div>Pegue e Monte (Atendente)</div>
          <div>${esc(r.tipo_cliente === "PJ" && r.nome_responsavel ? `${r.nome_responsavel} · ${r.cliente}` : r.cliente)} (Locatário)${contratoSalvo ? `<br><small>Firmado em ${dataHora(contratoSalvo.data_hora_assinatura)}</small>` : ""}</div>
        </div>`);
    };
  }, { larga: true });
}

async function detalheReserva(id) {
  const d = await api("/reservas/" + id);
  const r = d.reserva;
  barra({ titulo: `Reserva nº ${r.id_reserva}`, sub: r.cliente, voltar: destinoVoltar("reservas") });
  const etapa = { RESERVADA: 1, RETIRADA: 2, DEVOLVIDA: 3, DEVOLVIDA_COM_OCORRENCIA: 3 }[r.status];
  const grupos = {};
  d.itens.forEach(i => (grupos[i.origem] ??= []).push(i));
  const consolidadas = porPeca(d.itens);
  const total = d.itens.reduce((s, i) => s + i.quantidade, 0);
  const momentoPadrao = r.status === "RESERVADA" ? "ATENDIMENTO" : r.status === "RETIRADA" ? "RETIRADA" : "DEVOLUCAO";
  const momentoPermitido = m => m === "ATENDIMENTO"
    || (m === "RETIRADA" && r.status !== "RESERVADA")
    || (m === "DEVOLUCAO" && r.status.startsWith("DEVOLVIDA"));

  let modoLista = "origem"; // "origem" | "separar"
  const separadas = lerSeparacao(id);
  const urlInsta = linkInsta(r.instagram);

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
            <dt>Cliente</dt><dd><a class="link" style="padding:0;min-height:auto" href="#cliente-${r.id_cliente}">${esc(r.cliente)}</a> ${r.tipo_cliente ? tagTipoCliente(r.tipo_cliente) : ""}</dd>
            ${r.documento ? `<dt>${r.tipo_cliente === "PJ" ? "CNPJ" : "CPF"}</dt><dd>${esc(r.documento)}</dd>` : ""}
            ${r.tipo_cliente === "PJ" && r.nome_responsavel ? `<dt>Responsável</dt><dd>${esc(r.nome_responsavel)}</dd>` : ""}
            <dt>Telefone</dt><dd>${esc(r.telefone)}</dd>
            ${r.instagram ? `<dt>Instagram</dt><dd>${urlInsta ? `<a class="link" style="padding:0;min-height:auto" href="${urlInsta}" target="_blank" rel="noopener">${esc(r.instagram)}</a>` : esc(r.instagram)}</dd>` : ""}
            <dt>Festa</dt><dd>${dataCurta(r.data_festa)}</dd>
            <dt>Retirada</dt><dd>${dataHora(r.data_hora_retirada)}</dd>
            <dt>Devolução</dt><dd>${dataHora(r.data_hora_devolucao)}</dd>
          </dl>
          <div class="contato">
            <a class="btn zap peq" style="flex:1" href="${linkZap(r.telefone, `Olá, ${r.cliente.split(" ")[0]}! Aqui é da Pegue e Monte, sobre a sua reserva nº ${r.id_reserva}.`)}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
            <a class="btn sec peq" style="flex:1" href="${linkTel(r.telefone)}">${ICONES.tel}<span>Ligar</span></a>
            ${urlInsta ? `<a class="btn sec peq" style="flex:1" href="${urlInsta}" target="_blank" rel="noopener">${ICONES.insta}<span>Instagram</span></a>` : ""}
          </div>
        </div>

        ${d.contrato ? `<div class="secao" style="margin-top:0">
          <div class="secao-topo">
            <h2>Contrato de locação</h2>
            <button type="button" class="link" id="verContrato">Ver / imprimir</button>
          </div>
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
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
              <div class="seg" role="group" aria-label="Modo de visualização da lista">
                <button type="button" data-modo-lista="origem" aria-pressed="true">Por kit</button>
                <button type="button" data-modo-lista="separar" aria-pressed="false">${r.status === "RESERVADA" ? "Separar no terraço" : "Consolidada"}</button>
              </div>
              <span class="dica" id="statusSep" style="font-weight:600;color:var(--verde)"></span>
            </div>
            <div id="corpoListaReserva"></div>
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

  const desenharListaItens = () => {
    const statusSep = $("#statusSep");
    if (modoLista === "origem") {
      statusSep.textContent = r.status === "RESERVADA" && separadas.size
        ? `${separadas.size}/${consolidadas.length} separadas`
        : "";
      $("#corpoListaReserva").innerHTML = Object.entries(grupos).map(([g, its]) => `
        <p class="grupo-titulo">${esc(g)}</p>
        ${its.map(i => `<div class="item"><div><h4>${esc(i.descricao)}</h4></div><b class="qtd">${i.quantidade}×</b></div>`).join("")}`).join("");
      return;
    }

    if (r.status === "RESERVADA") {
      const okQtd = consolidadas.filter(p => separadas.has(p.id_peca)).length;
      statusSep.textContent = `${okQtd} de ${consolidadas.length} separadas`;
      $("#corpoListaReserva").innerHTML = `
        <div class="progresso" style="margin-top:0;margin-bottom:8px"><span style="width:${(100 * okQtd) / Math.max(1, consolidadas.length)}%"></span></div>
        <p class="dica" style="margin-bottom:6px">Marque conforme junta as peças no terraço. Esse progresso já vem marcado na hora de conferir a saída.</p>
        ${consolidadas.map(p => {
          const marcada = separadas.has(p.id_peca);
          return `<label class="confere ${marcada ? "conferida" : ""}">
            <input type="checkbox" data-sep="${p.id_peca}" ${marcada ? "checked" : ""}>
            <span>${esc(p.descricao)}<br><small class="dica">${esc(p.origens.join(" + "))}</small></span>
            <span class="qtd">${p.quantidade}×</span>
          </label>`;
        }).join("")}`;
      $("#corpoListaReserva").querySelectorAll("[data-sep]").forEach(ch => (ch.onchange = () => {
        const pid = Number(ch.dataset.sep);
        if (ch.checked) separadas.add(pid);
        else separadas.delete(pid);
        salvarSeparacao(id, separadas);
        desenharListaItens();
      }));
    } else {
      statusSep.textContent = "";
      $("#corpoListaReserva").innerHTML = consolidadas.map(p => `
        <div class="item">
          <div><h4>${esc(p.descricao)}</h4><p>${esc(p.origens.join(" + "))}</p></div>
          <b class="qtd">${p.quantidade}×</b>
        </div>`).join("");
    }
  };

  tela.querySelectorAll("[data-modo-lista]").forEach(b => (b.onclick = () => {
    modoLista = b.dataset.modoLista;
    tela.querySelectorAll("[data-modo-lista]").forEach(x => x.setAttribute("aria-pressed", x === b));
    desenharListaItens();
  }));
  desenharListaItens();

  if (r.status === "RESERVADA") rodape(`<a class="btn laranja" href="#retirada-${r.id_reserva}">Conferir saída e retirar</a>`);
  if (r.status === "RETIRADA") rodape(`<a class="btn laranja" href="#devolucao-${r.id_reserva}">Conferir devolução</a>`);

  $("#verContrato") && ($("#verContrato").onclick = () => abrirModalContrato(r, d.itens, d.contrato.condicoes, d.contrato));

  $("#compartilhar").onclick = () => {
    const texto = textoLista(r, d.itens);
    abrirFolha("Enviar lista de reserva", `
      <p class="dica" style="margin-bottom:12px">Use esta lista para separar o material, enviar ao cliente e conferir saída e devolução.</p>
      <div class="previa-lista">${esc(texto)}</div>
      <div class="btns">
        <button type="button" class="btn sec peq" id="copiar">Copiar lista</button>
        <button type="button" class="btn sec peq" id="impLista">Imprimir</button>
        <a class="btn zap peq" href="${linkZap(r.telefone, texto)}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
      </div>`, c => {
      c.querySelector("#copiar").onclick = async () => {
        const ok = await copiarTexto(texto);
        toast(ok ? "Lista copiada para a área de transferência." : "Não foi possível copiar automaticamente.", ok ? "ok" : "erro");
      };
      c.querySelector("#impLista").onclick = () => {
        imprimirHtml(`
          <h1>Pegue e Monte · Lista de Reserva nº ${r.id_reserva}</h1>
          <p class="imp-sub">Guia para separação no terraço, conferência de saída e conferência de devolução</p>
          <div class="imp-grade">
            <div><strong>Cliente:</strong> ${esc(r.cliente)}</div>
            <div><strong>WhatsApp:</strong> ${esc(r.telefone)}</div>
            <div><strong>Festa:</strong> ${dataCompleta(r.data_festa)}</div>
            <div><strong>Total:</strong> ${plural(total, "peça", "peças")}</div>
            <div><strong>Retirada:</strong> ${dataHora(r.data_hora_retirada)}</div>
            <div><strong>Devolução:</strong> ${dataHora(r.data_hora_devolucao)}</div>
          </div>
          <div class="imp-secao">
            <h2>Peças Consolidadas</h2>
            <table class="imp-tabela">
              <thead><tr><th>[ ] Peça</th><th>Origem</th><th>Qtd.</th></tr></thead>
              <tbody>
                ${consolidadas.map(p => `<tr><td>☐ ${esc(p.descricao)}</td><td>${esc(p.origens.join(" + "))}</td><td>${p.quantidade}×</td></tr>`).join("")}
              </tbody>
            </table>
          </div>`);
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
        await navegar();
      } catch (e) { toast(e.message, "erro"); }
    };
  });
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
  const preSeparadas = lerSeparacao(id);

  tela.innerHTML = `
    <div class="cartao">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <p class="rotulo">Confira cada peça que está saindo</p>
        <strong id="txtProg" class="num-tab" style="font-size:.86rem;color:var(--verde)"></strong>
      </div>
      <div class="progresso"><span id="barraProg" style="width:0%"></span></div>
      <p class="dica">Marque todas as peças da lista antes de liberar o material.</p>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Lista de saída · ${plural(pecasLista.length, "item", "itens")}</h2><button type="button" class="link" id="todas">Marcar todas</button></div>
      <div class="cartao">${pecasLista.map(p => `
        <label class="confere"><input type="checkbox" data-peca="${p.id_peca}" ${preSeparadas.has(p.id_peca) ? "checked" : ""}><span>${esc(p.descricao)}</span><span class="qtd">${p.quantidade}×</span></label>`).join("")}
      </div>
    </div>
    <div class="secao">
      <div class="secao-topo">
        <h2>Contrato de locação</h2>
        <button type="button" class="link" id="verMinuta">Ver / imprimir minuta</button>
      </div>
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
    const conj = new Set();
    caixas.forEach(c => {
      c.closest(".confere").classList.toggle("conferida", c.checked);
      if (c.checked) {
        ok++;
        conj.add(Number(c.dataset.peca));
      }
    });
    salvarSeparacao(id, conj);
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
  $("#verMinuta").onclick = () => abrirModalContrato(r, d.itens, $("#cond").value.trim() || CONDICOES, null);
  $("#confirmar").onclick = async () => {
    const btn = $("#confirmar");
    btn.disabled = true;
    try {
      await api(`/reservas/${id}/retirada`, {
        method: "POST",
        body: { condicoes: $("#cond").value.trim(), observacao: $("#obsR").value.trim() },
      });
      salvarSeparacao(id, new Set());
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
          <div class="lin"><span>Quebradas</span>${passoHtml(p.id_peca + "-q", 0, p.quantidade, 0, `Quebradas de ${p.descricao}`)}</div>
          <div class="lin"><span>Valor das quebradas (R$)</span><input inputmode="decimal" placeholder="—" data-v="q" disabled></div>
          <div class="lin"><span>Faltando</span>${passoHtml(p.id_peca + "-f", 0, p.quantidade, 0, `Faltando de ${p.descricao}`)}</div>
          <div class="lin"><span>Valor das que faltaram (R$)</span><input inputmode="decimal" placeholder="—" data-v="f" disabled></div>
        </div>
      </div>`).join("")}
    </div>
    <div class="campo" style="margin-top:14px"><label for="obsD">Observação da devolução (opcional)</label><input id="obsD" maxlength="500" placeholder="Ex.: cliente avisado dos valores na entrega"></div>`;

  rodape(`<p class="resumo-acao" id="resumoDev"></p><button type="button" class="btn laranja" id="confirmar">Registrar devolução</button>`);

  // Mantém quebradas + faltando <= quantidade retirada e habilita campo de valor só quando qtd > 0
  const sincronizarLimites = (idp, totalSaiu) => {
    const e = estado[idp];
    const bl = tela.querySelector(`.devolve[data-peca="${idp}"]`);
    const pQ = tela.querySelector(`[data-passo="${idp}-q"]`);
    const pF = tela.querySelector(`[data-passo="${idp}-f"]`);
    const inpVQ = bl?.querySelector('[data-v="q"]');
    const inpVF = bl?.querySelector('[data-v="f"]');

    if (pQ) {
      const maxQ = Math.max(0, totalSaiu - e.faltando);
      pQ.dataset.max = maxQ;
      pQ.querySelector(".passo-inp").max = maxQ;
      pQ.querySelector('[data-d="1"]').disabled = e.quebradas >= maxQ;
      pQ.querySelector('[data-d="-1"]').disabled = e.quebradas <= 0;
    }
    if (pF) {
      const maxF = Math.max(0, totalSaiu - e.quebradas);
      pF.dataset.max = maxF;
      pF.querySelector(".passo-inp").max = maxF;
      pF.querySelector('[data-d="1"]').disabled = e.faltando >= maxF;
      pF.querySelector('[data-d="-1"]').disabled = e.faltando <= 0;
    }
    if (inpVQ) {
      inpVQ.disabled = e.quebradas <= 0;
      inpVQ.placeholder = e.quebradas > 0 ? "0,00" : "—";
    }
    if (inpVF) {
      inpVF.disabled = e.faltando <= 0;
      inpVF.placeholder = e.faltando > 0 ? "0,00" : "—";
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
        const vq = moedaValida(e.vQ);
        if (!Number.isFinite(vq)) falta ||= `Informe o valor válido (ex.: 45,00) das quebradas de ${p.descricao}`;
        ocs.push({ id_peca: p.id_peca, tipo: "QUEBRADA", quantidade: e.quebradas, valor: vq });
      }
      if (e.faltando) {
        const vf = moedaValida(e.vF);
        if (!Number.isFinite(vf)) falta ||= `Informe o valor válido (ex.: 60,00) das que faltaram de ${p.descricao}`;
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
    const [idpStr, t] = chave.split("-");
    const idp = Number(idpStr);
    const antes = estado[idp][t === "q" ? "quebradas" : "faltando"];
    estado[idp][t === "q" ? "quebradas" : "faltando"] = v;
    atualizar();
    if (antes === 0 && v > 0) {
      tela.querySelector(`.devolve[data-peca="${idp}"] [data-v="${t}"]`)?.focus();
    }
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
        if (resp.conflitosFuturos?.length) {
          setTimeout(() => mostrarModalConflitos(resp.conflitosFuturos), 180);
        }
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
  nome_cliente: "",
  observacao: "",
  disp: null,
});

const retirada_ = () => `${rascunho.retData} ${rascunho.retHora}:00`;
const devolucao_ = () => `${rascunho.devData} ${rascunho.devHora}:00`;

function wizardTopoHtml(etapaAtual) {
  const nomes = ["Período", "Kits e peças", "Cliente", "Revisão"];
  const temPeriodo = rascunho.festa && rascunho.retData && rascunho.devData && etapaAtual > 1;
  const temCli = Boolean(rascunho.id_cliente && rascunho.nome_cliente);

  return `<div class="etapas-wizard" aria-label="Etapas da nova reserva">${nomes.map((nome, idx) => {
    const n = idx + 1;
    const feita = n < etapaAtual;
    const atual = n === etapaAtual;
    return `<button type="button" class="etapa-item ${feita ? "feita clicavel" : atual ? "atual" : ""}" ${feita ? `data-ir-etapa="${n}"` : "disabled"}>
      <span class="etapa-barra"></span>
      <span class="etapa-nome">${n}. ${nome}</span>
    </button>`;
  }).join("")}</div>
  ${temPeriodo || temCli ? `<div class="contexto-wizard">
    <span>
      ${temPeriodo ? `Festa <strong>${dataCurta(rascunho.festa)}</strong> · ${dataHora(retirada_())} → ${dataHora(devolucao_())}` : ""}
      ${temPeriodo && temCli ? " · " : ""}
      ${temCli ? `Cliente: <strong>${esc(rascunho.nome_cliente)}</strong>` : ""}
    </span>
    ${etapaAtual > 1 ? '<button type="button" class="link" data-ir-etapa="1" style="padding:0;min-height:auto;font-size:.8rem">Alterar datas</button>' : ""}
  </div>` : ""}`;
}

async function irParaEtapaWizard(novaEtapa) {
  const etapaAnterior = rascunho.etapa;
  rascunho.etapa = novaEtapa;
  try {
    await nova();
  } catch (e) {
    rascunho.etapa = etapaAnterior;
    toast(e.message || "Falha ao carregar a etapa.", "erro");
    try { await nova(); } catch { /* mantém tela */ }
  }
}

async function nova() {
  rascunho ??= novoRascunho();
  const etapas = [null, etapaPeriodo, etapaItens, etapaCliente, etapaRevisao];
  const nomes = ["", "Período", "Kits e peças", "Cliente", "Revisão"];
  const topo = wizardTopoHtml(rascunho.etapa);

  await etapas[rascunho.etapa](topo);

  barra({
    titulo: "Nova reserva",
    sub: `Passo ${rascunho.etapa} de 4 · ${nomes[rascunho.etapa]}`,
    voltar: rascunho.etapa > 1 ? () => irParaEtapaWizard(rascunho.etapa - 1) : null,
    acao: rascunho.etapa > 1 || rascunho.festa ? '<button type="button" class="barra-acao" id="recomecar">Limpar</button>' : "",
  });
  $("#recomecar") && ($("#recomecar").onclick = () => confirmar("Limpar reserva?", "Os dados preenchidos neste rascunho serão descartados.", "Limpar", () => { rascunho = novoRascunho(); nova(); }));

  tela.querySelectorAll("[data-ir-etapa]").forEach(b => (b.onclick = () => {
    irParaEtapaWizard(Number(b.dataset.irEtapa));
  }));
  window.scrollTo(0, 0);
}

function proximoFimDeSemana() {
  const d = new Date();
  const diff = (6 - d.getDay() + 7) % 7 || 7; // próximo sábado
  return sqlData(new Date(d.getTime() + diff * 864e5));
}

async function etapaPeriodo(topo) {
  rodape("");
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
        <div class="campo"><input id="retData" type="date" aria-label="Data da retirada" value="${rascunho.retData}" min="${hojeSql()}"></div>
        <div class="campo"><input id="retHora" type="time" aria-label="Hora da retirada" value="${rascunho.retHora}"></div>
      </div>
      <p class="rotulo" style="margin-bottom:6px">Devolução do material</p>
      <div class="dupla">
        <div class="campo"><input id="devData" type="date" aria-label="Data da devolução" value="${rascunho.devData}" min="${hojeSql()}"></div>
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
    $("#erroP").textContent = msg && (rascunho.festa || rascunho.retData) ? msg : "";
    $("#seguir").disabled = !!msg;
    return !msg;
  };

  const aplicarFesta = valor => {
    $("#festa").value = valor;
    const f = new Date(valor + "T12:00");
    if (!isNaN(f)) {
      const vespera = sqlData(new Date(f.getTime() - 864e5));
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
      rascunho.disp = null;
      irParaEtapaWizard(2);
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

  // Revalida kits e avulsas caso o usuário tenha voltado à Etapa 1 e mudado o período
  let ajustouRascunho = false;
  const kitsValidos = [];
  const acumKits = {};
  for (const id of rascunho.kits) {
    const k = kitsLista.find(x => x.id_kit === id);
    if (!k || !dispKit[id]?.disponivel) { ajustouRascunho = true; continue; }
    const cabeComAnteriores = k.pecas.every(p => (acumKits[p.id_peca] || 0) + p.quantidade <= (livre[p.id_peca]?.livre || 0));
    if (!cabeComAnteriores) { ajustouRascunho = true; continue; }
    k.pecas.forEach(p => { acumKits[p.id_peca] = (acumKits[p.id_peca] || 0) + p.quantidade; });
    kitsValidos.push(id);
  }
  rascunho.kits = kitsValidos;

  const doKit = idp => rascunho.kits.reduce((s, id) => {
    const k = kitsLista.find(x => x.id_kit === id);
    return s + (k?.pecas.find(p => p.id_peca == idp)?.quantidade || 0);
  }, 0);

  Object.keys(rascunho.pecas).forEach(idp => {
    const lim = Math.max(0, (livre[idp]?.livre || 0) - doKit(idp));
    if (rascunho.pecas[idp] > lim) {
      rascunho.pecas[idp] = lim;
      ajustouRascunho = true;
    }
    if (!rascunho.pecas[idp]) delete rascunho.pecas[idp];
  });
  if (ajustouRascunho) {
    toast("Alguns itens foram ajustados conforme o saldo do novo período.", "info");
  }

  const precisa = () => {
    const n = {};
    rascunho.kits.forEach(id => {
      const k = kitsLista.find(x => x.id_kit === id);
      k?.pecas.forEach(p => (n[p.id_peca] = (n[p.id_peca] || 0) + p.quantidade));
    });
    Object.entries(rascunho.pecas).forEach(([id, q]) => (n[id] = (n[id] || 0) + q));
    return n;
  };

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

  rodape(`<p class="resumo-acao" id="resumoItens"></p><button type="button" class="btn" id="seguir">${rascunho.id_cliente ? "Confirmar cliente" : "Escolher cliente"}</button>`);

  const desenharKits = () => {
    const usadoPorOutrosKits = idKit => {
      const u = {};
      rascunho.kits.filter(x => x !== idKit).forEach(id => {
        kitsLista.find(k => k.id_kit === id)?.pecas.forEach(p => (u[p.id_peca] = (u[p.id_peca] || 0) + p.quantidade));
      });
      return u;
    };

    $("#kitsOp").innerHTML = kitsLista.map(k => {
      const dk = dispKit[k.id_kit] || { disponivel: true, faltam: [] };
      const marcado = rascunho.kits.includes(k.id_kit);
      const outrosKits = usadoPorOutrosKits(k.id_kit);
      const faltamComOutrosKits = dk.disponivel
        ? k.pecas.filter(p => (livre[p.id_peca]?.livre || 0) - (outrosKits[p.id_peca] || 0) < p.quantidade)
            .map(p => `${p.descricao} (saldo restante ${Math.max(0, (livre[p.id_peca]?.livre || 0) - (outrosKits[p.id_peca] || 0))})`)
        : dk.faltam;
      const podeSelecionar = marcado || (dk.disponivel && faltamComOutrosKits.length === 0);

      // Verifica se alguma peça avulsa já marcada precisará ceder saldo para este kit
      const conflitoAvulsa = !marcado && podeSelecionar
        ? k.pecas.filter(p => (rascunho.pecas[p.id_peca] || 0) + (outrosKits[p.id_peca] || 0) + p.quantidade > (livre[p.id_peca]?.livre || 0))
        : [];

      return `<div class="cartao kit-opcao" role="checkbox" tabindex="0" data-kit="${k.id_kit}" aria-checked="${marcado}" aria-disabled="${!podeSelecionar}">
        <span class="marcador"></span>
        <div style="flex:1;min-width:0">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <h3>${esc(k.nome)}</h3>
            ${podeSelecionar ? '<span class="tag ok">Disponível</span>' : '<span class="tag erro">Indisponível</span>'}
          </div>
          ${podeSelecionar
            ? `<p>${esc(k.pecas.map(p => `${p.quantidade}× ${p.descricao}`).join(" · "))}</p>
               ${conflitoAvulsa.length ? `<p style="color:var(--aviso);font-weight:600">Ao marcar este kit, ${esc(conflitoAvulsa.map(p => p.descricao).join(", "))} avulsa entrará pelo kit.</p>` : ""}`
            : `<p class="motivo-falta">Falta: ${esc(faltamComOutrosKits.join("; "))}</p>`}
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
        const ajustadas = [];
        Object.keys(rascunho.pecas).forEach(idp => {
          const lim = Math.max(0, (livre[idp]?.livre || 0) - doKit(idp));
          if (rascunho.pecas[idp] > lim) {
            ajustadas.push(livre[idp]?.descricao || `Peça #${idp}`);
            rascunho.pecas[idp] = lim;
          }
          if (!rascunho.pecas[idp]) delete rascunho.pecas[idp];
        });
        if (ajustadas.length) {
          toast(`Quantidade avulsa ajustada ao saldo restante: ${ajustadas.join(", ")}.`, "info");
        }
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
        ${passoHtml(p.id_peca, q, Math.max(q, sobra), 0, `Quantidade avulsa de ${p.descricao}`)}
      </div>`;
    }).join("") : '<p class="dica">Nenhuma peça encontrada com esse filtro.</p>';

    ligarPassos($("#pecasOp"), (idp, v) => {
      if (v) rascunho.pecas[idp] = v;
      else delete rascunho.pecas[idp];
      desenharKits();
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
  $("#seguir").onclick = () => irParaEtapaWizard(3);
  desenharKits();
  desenharPecas();
  resumo();
}

async function etapaCliente(topo) {
  const lista = await api("/clientes");
  if (rascunho.id_cliente) {
    rascunho.nome_cliente = lista.find(x => x.id_cliente === rascunho.id_cliente)?.nome || "";
  }
  let filtro = "";
  tela.innerHTML = `${topo}
    ${buscaHtml("qCli", "Buscar por nome, razão social, telefone ou CPF/CNPJ", "", "Buscar cliente")}
    <button type="button" class="btn sec" id="novoCli" style="margin-bottom:12px">+ Cadastrar novo cliente</button>
    <div class="lista" id="clis" role="radiogroup" aria-label="Selecionar cliente da reserva"></div>`;
  rodape('<p class="resumo-acao" id="cliSel"></p><button type="button" class="btn" id="seguir">Revisar reserva</button>');

  const desenhar = () => {
    const f = filtro.trim().toLowerCase(), fd = soDigitos(filtro);
    const rows = lista.filter(c =>
      !f ||
      c.nome.toLowerCase().includes(f) ||
      (c.razao_social || "").toLowerCase().includes(f) ||
      (fd && (digitosBr(c.telefone).includes(fd) || soDigitos(c.documento).includes(fd)))
    );
    $("#clis").innerHTML = rows.length ? rows.map(c => `
      <div class="cartao kit-opcao" role="radio" tabindex="${rascunho.id_cliente === c.id_cliente || (!rascunho.id_cliente && rows[0].id_cliente === c.id_cliente) ? "0" : "-1"}" data-cli="${c.id_cliente}" aria-checked="${rascunho.id_cliente === c.id_cliente}">
        <span class="marcador" style="border-radius:50%"></span>
        <div style="flex:1;min-width:0">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <h3>${esc(c.nome)}</h3>
            ${tagTipoCliente(c.tipo_cliente)}
          </div>
          <p>${esc(c.telefone)}${c.documento ? " · " + esc(c.documento) : ""}${c.instagram ? " · " + esc(c.instagram) : ""} · ${plural(c.reservas, "reserva", "reservas")}</p>
        </div>
      </div>`).join("") : vazioHtml(ICONES.clientes, "Nenhum cliente encontrado", "Toque no botão acima para cadastrar em segundos.");

    const opcoes = [...$("#clis").querySelectorAll("[data-cli]")];
    opcoes.forEach((el, idx) => {
      const sel = (focar = false) => {
        rascunho.id_cliente = Number(el.dataset.cli);
        rascunho.nome_cliente = lista.find(x => x.id_cliente === rascunho.id_cliente)?.nome || "";
        desenhar();
        if (focar) $("#clis").querySelector(`[data-cli="${rascunho.id_cliente}"]`)?.focus();
      };
      el.onclick = () => sel(false);
      el.onkeydown = e => {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); sel(true); }
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          const prox = opcoes[(idx + 1) % opcoes.length];
          prox?.click();
          $("#clis").querySelector(`[data-cli="${prox?.dataset.cli}"]`)?.focus();
        }
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          const ant = opcoes[(idx - 1 + opcoes.length) % opcoes.length];
          ant?.click();
          $("#clis").querySelector(`[data-cli="${ant?.dataset.cli}"]`)?.focus();
        }
      };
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
    rascunho.nome_cliente = novo.nome;
    desenhar();
  });
  $("#seguir").onclick = () => irParaEtapaWizard(4);
  desenhar();
}

async function etapaRevisao(topo) {
  const [kitsLista, clientesLista, pecasLista] = await Promise.all([api("/kits"), api("/clientes"), api("/pecas")]);
  const c = clientesLista.find(x => x.id_cliente === rascunho.id_cliente);
  if (!c) { return irParaEtapaWizard(3); }
  rascunho.nome_cliente = c.nome;
  const nomes = Object.fromEntries(pecasLista.map(p => [p.id_peca, p.descricao]));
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
        <dt>Cliente</dt><dd>${esc(c.nome)} ${tagTipoCliente(c.tipo_cliente)}</dd>
        ${c.documento ? `<dt>${c.tipo_cliente === "PJ" ? "CNPJ" : "CPF"}</dt><dd>${esc(c.documento)}</dd>` : ""}
        ${c.tipo_cliente === "PJ" && c.nome_responsavel ? `<dt>Responsável</dt><dd>${esc(c.nome_responsavel)}</dd>` : ""}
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
        ${its.map(([d, q]) => `<div class="item"><h4>${esc(d)}</h4><b class="qtd">${q}×</b></div>`).join("")}`).join("")}</div>
      <p class="dica" style="margin-top:8px">A lista fica salva peça por peça: mudanças futuras nos kits não alteram esta reserva.</p>
    </div>
    <div class="secao">
      <div class="campo">
        <label for="obsN">Observação do atendimento (opcional)</label>
        <input id="obsN" maxlength="500" value="${esc(rascunho.observacao)}" placeholder="Ex.: pedido pelo WhatsApp, retirar às 15h">
      </div>
    </div>`;

  rodape('<button type="button" class="btn laranja" id="registrar">Confirmar e registrar reserva</button>');
  $("#editarItens").onclick = () => irParaEtapaWizard(2);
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
        irParaEtapaWizard(2);
      } else if (/data|retirada|devolu|hor[aá]rio|passou/i.test(e.message)) {
        irParaEtapaWizard(1);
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
    ${buscaHtml("qOc", "Buscar por cliente, peça ou nº da reserva", estadoOc.busca, "Buscar ocorrência")}
    <p class="dica" id="totOc" style="margin-bottom:10px"></p>
    <div class="lista grade-2" id="listaOc"></div>`;

  const desenhar = () => {
    const f = estadoOc.busca.trim().toLowerCase();
    const numRes = extrairNumeroBusca(f);
    const rows = todas.filter(o =>
      (estadoOc.situacao === "abertas" ? !o.resolvida : estadoOc.situacao === "resolvidas" ? o.resolvida : true) &&
      (!f || o.cliente.toLowerCase().includes(f) || o.descricao.toLowerCase().includes(f) || (numRes !== null && o.id_reserva === numRes))
    );
    $("#totOc").textContent = rows.length
      ? `${plural(rows.length, "ocorrência", "ocorrências")} · ${dinheiro(rows.reduce((s, o) => s + Number(o.valor_informado), 0))} informados`
      : "";
    $("#listaOc").innerHTML = rows.length ? rows.map(o => `
      <div class="cartao" style="${o.bloqueando_futura ? "border-color:#f3cc7e" : ""}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
          <div>
            <h3 style="font-size:1rem">${o.quantidade}× ${esc(o.descricao)}</h3>
            <p class="dica">${esc(o.cliente)} · <a class="link" style="padding:0;min-height:auto" href="#reserva-${o.id_reserva}">reserva nº ${o.id_reserva}</a></p>
          </div>
          <span class="tag ${o.tipo === "QUEBRADA" ? "aviso" : "erro"}">${o.tipo === "QUEBRADA" ? "Quebrada" : "Faltando"}</span>
        </div>
        ${o.bloqueando_futura ? '<p class="dica" style="margin-top:6px;color:var(--erro);font-weight:700">Prioridade: peça necessária em reserva futura agendada</p>' : ""}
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
            atualizarContador();
            await navegar();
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

  const totalPF = cl.filter(c => c.tipo_cliente !== "PJ").length;
  const totalPJ = cl.filter(c => c.tipo_cliente === "PJ").length;

  tela.innerHTML = `<div class="lista grade-2">
    <a class="cartao menu-item toque" href="#disponibilidade"><span class="ic">${ICONES.relogio}</span><div><h3>Disponibilidade</h3><p>Consultar kits e peças livres em um período</p></div></a>
    <a class="cartao menu-item toque" href="#clientes"><span class="ic">${ICONES.clientes}</span><div><h3>Clientes</h3><p>${plural(cl.length, "cliente", "clientes")} (${totalPF} PF · ${totalPJ} PJ)</p></div></a>
    <a class="cartao menu-item toque" href="#pecas"><span class="ic">${ICONES.pecas}</span><div><h3>Peças e estoque</h3><p>${plural(pc.length, "peça", "peças")} · ${totalUnidades} un.${emOc ? ` (${emOc} em ocorrência)` : ""}</p></div></a>
    <a class="cartao menu-item toque" href="#kits"><span class="ic">${ICONES.kits}</span><div><h3>Kits</h3><p>${plural(kt.length, "kit montado", "kits montados")}</p></div></a>
  </div>
  ${window.MODO_DEMO ? `<div class="secao"><div class="cartao">
    <h3 style="font-size:1rem;margin-bottom:4px">Modo demonstração</h3>
    <p class="dica" style="margin-bottom:12px">Os dados de exemplo ficam salvos apenas neste navegador (ideal para demonstração no GitHub Pages).</p>
    <div class="btns">
      <button type="button" class="btn sec peq" id="resetDemo">Restaurar dados de exemplo</button>
      ${hojeSql() > "2026-12-28" ? '<button type="button" class="btn peq" id="datasDemo">Trazer datas p/ hoje</button>' : ""}
    </div>
  </div></div>` : ""}`;
  $("#resetDemo") && ($("#resetDemo").onclick = confirmarResetDemo);
  $("#datasDemo") && ($("#datasDemo").onclick = confirmarDatasDemo);
}

// ---------- clientes (RF01, US001 + Especialização PF / PJ) ----------
function formCliente(c, aoSalvar) {
  let tipo = c?.tipo_cliente === "PJ" ? "PJ" : "PF";
  abrirFolha(c ? "Alterar cliente" : "Novo cliente", `
    <div class="campo">
      <span class="rotulo">Perfil do cliente</span>
      <div class="seg" role="group" aria-label="Tipo de cliente">
        <button type="button" data-tipo-cli="PF" aria-pressed="${tipo === "PF"}">Pessoa Física (PF)</button>
        <button type="button" data-tipo-cli="PJ" aria-pressed="${tipo === "PJ"}">Pessoa Jurídica (PJ)</button>
      </div>
    </div>
    <div class="campo"><label for="fNome" id="lblNome">${tipo === "PJ" ? "Nome fantasia / contato" : "Nome completo"}</label><input id="fNome" maxlength="100" autocomplete="name" value="${esc(c?.nome || "")}" placeholder="${tipo === "PJ" ? "Ex.: Buffet Encanto Infantil" : "Ex.: Mariana Souza"}"></div>
    <div id="camposPF" ${tipo === "PF" ? "" : "hidden"}>
      <div class="campo"><label for="fCpf">CPF</label><input id="fCpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" value="${esc(c?.cpf || "")}"></div>
      <div class="campo"><label for="fNasc">Data de nascimento (opcional)</label><input id="fNasc" type="date" min="1900-01-01" max="${hojeSql()}" value="${esc(c?.data_nascimento || "")}"></div>
    </div>
    <div id="camposPJ" ${tipo === "PJ" ? "" : "hidden"}>
      <div class="campo"><label for="fRazao">Razão social</label><input id="fRazao" maxlength="120" placeholder="Ex.: Encanto Infantil Buffet e Eventos Ltda" value="${esc(c?.razao_social || "")}"></div>
      <div class="campo"><label for="fCnpj">CNPJ</label><input id="fCnpj" inputmode="numeric" maxlength="18" placeholder="00.000.000/0000-00" value="${esc(c?.cnpj || "")}"></div>
      <div class="campo"><label for="fResp">Nome do responsável pela retirada</label><input id="fResp" maxlength="100" placeholder="Ex.: Cláudia Ribeiro" value="${esc(c?.nome_responsavel || "")}"></div>
    </div>
    <div class="campo"><label for="fTel">Telefone (WhatsApp)</label><input id="fTel" type="tel" inputmode="tel" placeholder="(81) 99999-0000" value="${esc(c?.telefone || "")}"></div>
    <div class="campo"><label for="fInsta">Instagram (opcional)</label><input id="fInsta" maxlength="60" placeholder="@perfil" value="${esc(c?.instagram || "")}"></div>
    <button type="button" class="btn" id="fSalvar">Salvar cliente</button>`, cx => {
    const tel = cx.querySelector("#fTel");
    const cpfInp = cx.querySelector("#fCpf");
    const cnpjInp = cx.querySelector("#fCnpj");
    tel.oninput = () => { tel.value = formatarMascaraTel(tel.value); };
    cpfInp.oninput = () => { cpfInp.value = formatarMascaraCpf(cpfInp.value); };
    cnpjInp.oninput = () => { cnpjInp.value = formatarMascaraCnpj(cnpjInp.value); };

    const atualizarTipo = novoTipo => {
      tipo = novoTipo;
      cx.querySelectorAll("[data-tipo-cli]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tipoCli === tipo));
      cx.querySelector("#camposPF").hidden = tipo !== "PF";
      cx.querySelector("#camposPJ").hidden = tipo !== "PJ";
      cx.querySelector("#lblNome").textContent = tipo === "PJ" ? "Nome fantasia / contato" : "Nome completo";
      cx.querySelector("#fNome").placeholder = tipo === "PJ" ? "Ex.: Buffet Encanto Infantil" : "Ex.: Mariana Souza";
    };
    cx.querySelectorAll("[data-tipo-cli]").forEach(b => (b.onclick = () => atualizarTipo(b.dataset.tipoCli)));

    const salvar = async () => {
      const body = {
        tipo_cliente: tipo,
        nome: cx.querySelector("#fNome").value.trim(),
        telefone: tel.value.trim(),
        instagram: cx.querySelector("#fInsta").value.trim(),
      };
      const dig = digitosBr(body.telefone);
      if (!body.nome || dig.length < 10 || dig.length > 11) {
        return toast("Informe o nome e um telefone válido com DDD (10 ou 11 dígitos).", "erro");
      }
      if (tipo === "PF") {
        body.cpf = cpfInp.value.trim();
        body.data_nascimento = cx.querySelector("#fNasc").value || null;
        if (soDigitos(body.cpf).length !== 11) {
          return toast("Informe um CPF válido com 11 dígitos.", "erro");
        }
      } else {
        body.razao_social = cx.querySelector("#fRazao").value.trim();
        body.cnpj = cnpjInp.value.trim();
        body.nome_responsavel = cx.querySelector("#fResp").value.trim();
        if (!body.razao_social) return toast("Informe a razão social da empresa.", "erro");
        if (soDigitos(body.cnpj).length !== 14) return toast("Informe um CNPJ válido com 14 dígitos.", "erro");
        if (!body.nome_responsavel) return toast("Informe o nome do responsável pela retirada.", "erro");
      }
      try {
        if (c) {
          const resp = await api("/clientes/" + c.id_cliente, { method: "PUT", body });
          await aoSalvar({ ...c, ...body, ...resp });
        } else {
          const r = await api("/clientes", { method: "POST", body });
          await aoSalvar({ ...body, ...r });
        }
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
  let filtroTexto = "";
  let filtroTipo = "";
  const qtdPF = lista.filter(c => c.tipo_cliente !== "PJ").length;
  const qtdPJ = lista.filter(c => c.tipo_cliente === "PJ").length;

  tela.innerHTML = `
    ${buscaHtml("qC", "Buscar por nome, razão social, telefone ou CPF/CNPJ", "", "Buscar cliente")}
    <div class="chips" role="group" aria-label="Filtrar por tipo de cliente">
      <button type="button" class="chip" data-tc="" aria-pressed="true">Todos<span class="chip-qtd">${lista.length}</span></button>
      <button type="button" class="chip" data-tc="PF" aria-pressed="false">Pessoa Física<span class="chip-qtd">${qtdPF}</span></button>
      <button type="button" class="chip" data-tc="PJ" aria-pressed="false">Pessoa Jurídica<span class="chip-qtd">${qtdPJ}</span></button>
    </div>
    <div class="lista grade-2" id="lc"></div>`;

  const desenhar = () => {
    const fl = filtroTexto.trim().toLowerCase(), fd = soDigitos(filtroTexto);
    const rows = lista.filter(c =>
      (!filtroTipo || c.tipo_cliente === filtroTipo) &&
      (!fl ||
        c.nome.toLowerCase().includes(fl) ||
        (c.razao_social || "").toLowerCase().includes(fl) ||
        (fd && (digitosBr(c.telefone).includes(fd) || soDigitos(c.documento).includes(fd))))
    );
    $("#lc").innerHTML = rows.length ? rows.map(c => `
      <a class="cartao reserva-card toque" href="#cliente-${c.id_cliente}">
        <div class="linha1">
          <h3>${esc(c.nome)}</h3>
          <div style="display:flex;gap:6px;align-items:center">
            ${tagTipoCliente(c.tipo_cliente)}
            <span class="tag neutra">${plural(c.reservas, "reserva", "reservas")}</span>
          </div>
        </div>
        <p class="meta">${esc(c.telefone)}${c.documento ? " · " + esc(c.documento) : ""}</p>
        ${c.tipo_cliente === "PJ" && c.nome_responsavel ? `<p class="meta">Resp.: ${esc(c.nome_responsavel)}${c.instagram ? " · " + esc(c.instagram) : ""}</p>` : (c.instagram ? `<p class="meta">${esc(c.instagram)}</p>` : "")}
      </a>`).join("") : `<div style="grid-column:1/-1">${vazioHtml(ICONES.clientes, "Nenhum cliente encontrado", "Tente outro filtro ou cadastre um novo cliente.")}</div>`;
  };
  ligarBusca("qC", val => { filtroTexto = val; desenhar(); });
  tela.querySelectorAll("[data-tc]").forEach(b => (b.onclick = () => {
    filtroTipo = b.dataset.tc;
    tela.querySelectorAll("[data-tc]").forEach(x => x.setAttribute("aria-pressed", x === b));
    desenhar();
  }));
  $("#novoC").onclick = () => formCliente(null, () => navegar());
  desenhar();
}

async function detalheCliente(id) {
  const [lista, res, minhasOc] = await Promise.all([
    api("/clientes"),
    api("/reservas?id_cliente=" + id),
    api("/ocorrencias?id_cliente=" + id),
  ]);
  const c = lista.find(x => x.id_cliente === id);
  if (!c) throw new Error("Cliente não encontrado.");
  const urlInsta = linkInsta(c.instagram);

  barra({ titulo: c.nome, sub: `${c.tipo_cliente === "PJ" ? "Pessoa Jurídica" : "Pessoa Física"} · ${c.telefone}`, voltar: destinoVoltar("clientes"), acao: '<button type="button" class="barra-acao" id="editC">Alterar</button>' });
  tela.innerHTML = `
    <div class="cartao">
      <dl class="info">
        <dt>Perfil</dt><dd>${c.tipo_cliente === "PJ" ? "Pessoa Jurídica" : "Pessoa Física"} ${tagTipoCliente(c.tipo_cliente)}</dd>
        ${c.tipo_cliente === "PJ" ? `
          <dt>Razão social</dt><dd>${esc(c.razao_social || "—")}</dd>
          <dt>CNPJ</dt><dd>${esc(c.cnpj || "—")}</dd>
          <dt>Responsável</dt><dd>${esc(c.nome_responsavel || "—")}</dd>
        ` : `
          <dt>CPF</dt><dd>${esc(c.cpf || "—")}</dd>
          <dt>Nascimento</dt><dd>${c.data_nascimento ? dataCompleta(c.data_nascimento) : "—"}</dd>
        `}
        <dt>Telefone</dt><dd>${esc(c.telefone)}</dd>
        <dt>Instagram</dt><dd>${urlInsta ? `<a class="link" style="padding:0;min-height:auto" href="${urlInsta}" target="_blank" rel="noopener">${esc(c.instagram)}</a>` : esc(c.instagram || "—")}</dd>
        <dt>Reservas</dt><dd>${res.length}</dd>
        <dt>Ocorrências</dt><dd>${minhasOc.length}${minhasOc.length ? " · " + dinheiro(minhasOc.reduce((s, o) => s + Number(o.valor_informado), 0)) : ""}</dd>
      </dl>
      <div class="contato">
        <a class="btn zap peq" style="flex:1" href="${linkZap(c.telefone)}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
        <a class="btn sec peq" style="flex:1" href="${linkTel(c.telefone)}">${ICONES.tel}<span>Ligar</span></a>
        ${urlInsta ? `<a class="btn sec peq" style="flex:1" href="${urlInsta}" target="_blank" rel="noopener">${ICONES.insta}<span>Instagram</span></a>` : ""}
      </div>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Histórico de reservas</h2></div>
      <div class="lista grade-2">${res.length ? res.map(cartaoReserva).join("") : `<div style="grid-column:1/-1">${vazioHtml(ICONES.agenda, "Nenhuma reserva ainda", "Use o botão abaixo para criar a primeira reserva deste cliente.")}</div>`}</div>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Ocorrências do cliente</h2>${minhasOc.some(o => !o.resolvida) ? '<a href="#ocorrencias">gerenciar abertas</a>' : ""}</div>
      ${minhasOc.length ? `<div class="cartao">${minhasOc.map(o => `
        <div class="item">
          <div>
            <h4>${o.quantidade}× ${esc(o.descricao)}</h4>
            <p><a class="link" style="padding:0;min-height:auto" href="#reserva-${o.id_reserva}">Reserva nº ${o.id_reserva}</a> · ${o.tipo === "QUEBRADA" ? "Quebrada" : "Faltando"} · ${dinheiro(o.valor_informado)}${o.resolvida && o.data_resolucao ? ` · ${textoResolucao(o)}` : ""}</p>
          </div>
          ${o.resolvida ? '<span class="tag ok">Resolvida</span>' : '<span class="tag erro">Em aberto</span>'}
        </div>`).join("")}</div>` : '<div class="cartao"><p class="dica">Nenhuma ocorrência registrada para este cliente.</p></div>'}
    </div>`;

  rodape('<button type="button" class="btn laranja" id="reservarC">+ Nova reserva para este cliente</button>');
  $("#reservarC").onclick = () => {
    rascunho = novoRascunho();
    rascunho.id_cliente = id;
    rascunho.nome_cliente = c.nome;
    location.hash = "nova";
  };
  $("#editC").onclick = () => formCliente(c, () => navegar());
}

// ---------- peças (RF02, US002) ----------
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
      <div class="campo"><span class="rotulo">Quantidade total em estoque</span>${passoHtml("est", estoque, 9999, 0, "Quantidade em estoque")}</div>
      ${p?.em_ocorrencia ? `<p class="dica" style="margin-bottom:14px">${p.em_ocorrencia} unidade(s) em ocorrência aberta não contam como livres até o conserto ou a reposição.</p>` : ""}
      <button type="button" class="btn" id="pSalvar">Salvar peça</button>`, cx => {
      ligarPassos(cx, (k, v) => (estoque = v));
      const salvarPeca = async () => {
        const body = { descricao: cx.querySelector("#pDesc").value.trim(), quantidade_estoque: estoque };
        if (!body.descricao) return toast("Informe a descrição da peça.", "erro");
        try {
          const resp = await api(p ? "/pecas/" + p.id_peca : "/pecas", { method: p ? "PUT" : "POST", body });
          fecharFolha();
          if (resp?.avisos?.length) {
            toast(`Peça salva. Atenção: ${resp.avisos[0]}`, "aviso");
          } else {
            toast("Peça salva.", "ok");
          }
          await navegar();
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

// ---------- kits (RF03, RN02, US003) ----------
async function kits() {
  barra({ titulo: "Kits", voltar: "mais", acao: '<button type="button" class="barra-acao" id="novoK">+ Novo</button>' });
  const [lista, ps] = await Promise.all([api("/kits"), api("/pecas")]);
  const estoqueMap = Object.fromEntries(ps.map(p => [p.id_peca, p.quantidade_estoque]));

  tela.innerHTML = `<p class="dica" style="margin-bottom:12px">Alterar um kit não muda reservas já feitas: cada reserva guarda a sua própria lista de peças.</p>
    <div class="lista grade-2">${lista.map(k => {
      const semEstoqueFisico = k.pecas.filter(p => p.quantidade > (estoqueMap[p.id_peca] ?? 0));
      return `<div class="cartao toque" data-k="${k.id_kit}" role="button" tabindex="0">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h3 style="font-size:1rem">${esc(k.nome)}</h3>
          <span class="link" style="padding:0;min-height:auto">Alterar</span>
        </div>
        <p class="dica" style="margin-top:6px">${esc(k.pecas.map(p => `${p.quantidade}× ${p.descricao}`).join(" · "))}</p>
        ${semEstoqueFisico.length ? `<p class="dica" style="margin-top:6px;color:var(--aviso);font-weight:600">Estoque total menor que o kit em: ${esc(semEstoqueFisico.map(p => `${p.descricao} (${estoqueMap[p.id_peca] ?? 0} un.)`).join(", "))}</p>` : ""}
      </div>`;
    }).join("")}</div>`;

  const formKit = k => {
    let comp = k ? k.pecas.map(p => ({ id_peca: p.id_peca, quantidade: p.quantidade })) : [];
    abrirFolha(k ? "Alterar kit" : "Novo kit", `
      <div class="campo"><label for="kNome">Nome do kit</label><input id="kNome" maxlength="80" value="${esc(k?.nome || "")}" placeholder="Ex.: Kit Circo"></div>
      <p class="rotulo" style="margin-bottom:6px">Peças do kit</p>
      <div id="kComp"></div>
      <div class="dupla" style="margin-top:12px">
        <div class="campo" style="margin:0"><select id="kAdd" aria-label="Peça para adicionar"><option value="">Adicionar peça…</option>
          ${ps.map(p => `<option value="${p.id_peca}">${esc(p.descricao)} (${p.quantidade_estoque} em estoque)</option>`).join("")}</select></div>
        <button type="button" class="btn sec" id="kAddBtn">Adicionar</button>
      </div>
      <button type="button" class="btn" id="kSalvar" style="margin-top:16px">Salvar kit</button>`, cx => {
      const desenhar = () => {
        cx.querySelector("#kComp").innerHTML = comp.length ? comp.map(c => {
          const pecaCad = ps.find(p => p.id_peca === c.id_peca);
          const est = pecaCad?.quantidade_estoque ?? 0;
          return `<div class="item">
            <div>
              <h4>${esc(pecaCad?.descricao || "")}</h4>
              <p>${est} em estoque${c.quantidade > est ? ` · <span style="color:var(--aviso);font-weight:600">acima do estoque atual</span>` : ""}</p>
            </div>
            ${passoHtml(c.id_peca, c.quantidade, 99, 0, `Quantidade no kit de ${pecaCad?.descricao || ""}`)}
          </div>`;
        }).join("") : '<p class="dica">Nenhuma peça adicionada ainda.</p>';
        ligarPassos(cx.querySelector("#kComp"), (idp, v) => {
          if (v === 0) { comp = comp.filter(c => c.id_peca != idp); desenhar(); }
          else {
            const item = comp.find(c => c.id_peca == idp);
            if (item) item.quantidade = v;
            desenhar();
          }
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
          const resp = await api(k ? "/kits/" + k.id_kit : "/kits", { method: k ? "PUT" : "POST", body: { nome, pecas: comp } });
          fecharFolha();
          if (resp?.avisos?.length) {
            toast(`Kit salvo. Atenção: ${resp.avisos[0]}`, "aviso");
          } else {
            toast("Kit salvo.", "ok");
          }
          await navegar();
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

// ---------- disponibilidade (RF04, RN01, US004 + Modo Atendimento WhatsApp) ----------
async function disponibilidade() {
  const veioDeMais = historicoRotas[historicoRotas.length - 1] === "mais";
  const mostrarVoltar = window.innerWidth < 900 || veioDeMais;
  barra({ titulo: "Disponibilidade", sub: "Consulte o que está livre no período", voltar: mostrarVoltar ? destinoVoltar("mais") : null });

  const am = new Date(Date.now() + 864e5), dep = new Date(Date.now() + 3 * 864e5);
  const proxSab = proximoFimDeSemana();

  tela.innerHTML = `<div class="cartao">
      <div class="atalhos-row">
        <button type="button" class="atalho-pill" id="atProxFds">Próximo fim de semana (${dataCurta(proxSab)})</button>
        <button type="button" class="atalho-pill" id="atMais7">+7 dias</button>
      </div>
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
  let kitsCadastroCache = null;

  const prepararRascunhoDoPeriodo = (opcoesExtras = {}) => {
    if (!$("#dI").value || !$("#hI").value || !$("#dF").value || !$("#hF").value) {
      toast("Informe início e fim do período (data e hora válidas).", "erro");
      return false;
    }
    const ini = `${$("#dI").value} ${$("#hI").value}:00`;
    const fim = `${$("#dF").value} ${$("#hF").value}:00`;
    if (fim <= ini) {
      toast("A devolução precisa ser depois da retirada.", "erro");
      return false;
    }
    const retD = $("#dI").value;
    const devD = $("#dF").value;
    const meio = new Date(new Date(retD + "T12:00").getTime() + 864e5);
    const festaSug = sqlData(meio) <= devD ? sqlData(meio) : retD;
    // Garante também retD >= hojeSql() para nunca pular a Etapa 1 com retirada no passado
    const periodoValido = retD >= hojeSql() && festaSug >= hojeSql() && festaSug >= retD && festaSug <= devD;
    rascunho = {
      ...novoRascunho(),
      etapa: periodoValido ? 2 : 1,
      festa: periodoValido ? festaSug : "",
      retData: retD,
      retHora: $("#hI").value,
      devData: devD,
      devHora: $("#hF").value,
      ...opcoesExtras,
    };
    if (!periodoValido) toast("Ajuste as datas (a partir de hoje) para continuar a reserva.", "info");
    location.hash = "nova";
    return true;
  };

  const consultar = async (comToastErro = false) => {
    if (!$("#dI").value || !$("#hI").value || !$("#dF").value || !$("#hF").value) {
      return toast("Informe início e fim do período (data e hora válidas).", "erro");
    }
    const ini = `${$("#dI").value} ${$("#hI").value}:00`;
    const fim = `${$("#dF").value} ${$("#hF").value}:00`;
    if (fim <= ini) return toast("A devolução precisa ser depois da retirada.", "erro");

    try {
      const [d, kitsCad] = await Promise.all([
        api(`/disponibilidade?inicio=${encodeURIComponent(ini)}&fim=${encodeURIComponent(fim)}`),
        kitsCadastroCache ? Promise.resolve(kitsCadastroCache) : api("/kits"),
      ]);
      kitsCadastroCache = kitsCad;
      const livreMap = Object.fromEntries(d.pecas.map(p => [p.id_peca, p]));
      const kitsLivres = d.kits.filter(k => k.disponivel);

      $("#resDisp").innerHTML = `
        <div class="secao">
          <div class="secao-topo">
            <h2>Kits no período</h2>
            ${kitsLivres.length ? '<button type="button" class="link" id="copiarDispZap">Copiar opções livres</button>' : ""}
          </div>
          <div class="lista grade-2">${d.kits.map(k => `
            <div class="cartao">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <h3 style="font-size:1rem">${esc(k.nome)}</h3>
                ${k.disponivel ? '<span class="tag ok">Pode oferecer</span>' : '<span class="tag erro">Indisponível</span>'}
              </div>
              ${k.disponivel
                ? '<p class="dica" style="margin-top:6px">Todas as peças livres neste período.</p>'
                : `<p class="dica" style="margin-top:6px;color:var(--erro)">Falta: ${esc(k.faltam.join("; "))}</p>`}
              <div class="kit-disp-acoes">
                ${k.disponivel
                  ? `<button type="button" class="prim" data-reservar-kit="${k.id_kit}">Reservar este kit</button>`
                  : `<button type="button" data-pecas-livres-kit="${k.id_kit}">Usar peças livres deste kit</button>
                     <button type="button" data-avancar-7>Testar +7 dias</button>`}
              </div>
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

      $("#copiarDispZap") && ($("#copiarDispZap").onclick = async () => {
        const txt = `Olá! Para retirada em ${dataHora(ini)} e devolução em ${dataHora(fim)}, temos disponíveis:\n` +
          kitsLivres.map(k => `• ${k.nome}`).join("\n");
        const ok = await copiarTexto(txt);
        toast(ok ? "Opções disponíveis copiadas para colar no WhatsApp." : "Não foi possível copiar.", ok ? "ok" : "erro");
      });

      $("#resDisp").querySelectorAll("[data-reservar-kit]").forEach(b => (b.onclick = () => {
        prepararRascunhoDoPeriodo({ kits: [Number(b.dataset.reservarKit)] });
      }));

      $("#resDisp").querySelectorAll("[data-pecas-livres-kit]").forEach(b => (b.onclick = () => {
        const kitOrig = kitsCadastroCache.find(k => k.id_kit === Number(b.dataset.pecasLivresKit));
        const pecasPre = {};
        kitOrig?.pecas.forEach(p => {
          const dispUn = Math.min(p.quantidade, Math.max(0, livreMap[p.id_peca]?.livre || 0));
          if (dispUn > 0) pecasPre[p.id_peca] = dispUn;
        });
        if (!Object.keys(pecasPre).length) {
          return toast("Nenhuma peça desse kit tem saldo neste período.", "erro");
        }
        toast("Peças livres do kit adicionadas como avulsas para facilitar a substituição.", "info");
        prepararRascunhoDoPeriodo({ pecas: pecasPre });
      }));

      $("#resDisp").querySelectorAll("[data-avancar-7]").forEach(b => (b.onclick = () => {
        deslocarDiasInput(7);
      }));

      const desenharPecas = () => {
        const lista = soLivres ? d.pecas.filter(p => p.livre > 0) : d.pecas;
        $("#dispPecas").innerHTML = lista.length ? lista.map(p => {
          const detalhes = [];
          if (p.livre <= 0) detalhes.push('<span style="color:var(--erro)">Sem saldo no período</span>');
          if (p.reservada > 0) detalhes.push(`${plural(p.reservada, "reservada", "reservadas")}`);
          if (p.em_ocorrencia > 0) detalhes.push(`${p.em_ocorrencia} em ocorrência`);
          const baseBarra = Math.max(1, p.estoque, p.reservada + p.em_ocorrencia);
          return `
            <div class="item" style="grid-template-columns:1fr">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
                <h4>${esc(p.descricao)}</h4>
                <b class="num-tab" style="color:${p.livre <= 0 ? "var(--erro)" : p.livre === 1 ? "var(--aviso)" : "var(--ok)"}">${Math.max(0, p.livre)} de ${p.estoque}</b>
              </div>
              ${detalhes.length ? `<p>${detalhes.join(" · ")}</p>` : ""}
              <div class="medidor">
                <i class="m-livre" style="width:${(100 * Math.max(0, p.livre)) / baseBarra}%"></i>
                <i class="m-res" style="width:${(100 * p.reservada) / baseBarra}%"></i>
                <i class="m-oc" style="width:${(100 * p.em_ocorrencia) / baseBarra}%"></i>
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
    } catch (e) {
      if (comToastErro) {
        toast(e.message, "erro");
      } else {
        throw e;
      }
    }
  };

  const deslocarDiasInput = dias => {
    const d1 = new Date(($("#dI").value || hojeSql()) + "T12:00");
    const d2 = new Date(($("#dF").value || hojeSql()) + "T12:00");
    d1.setDate(d1.getDate() + dias);
    d2.setDate(d2.getDate() + dias);
    $("#dI").value = sqlData(d1);
    $("#dF").value = sqlData(d2);
    consultar(true);
  };

  $("#atProxFds").onclick = () => {
    const f = new Date(proxSab + "T12:00");
    const vesp = sqlData(new Date(f.getTime() - 864e5));
    $("#dI").value = vesp < hojeSql() ? hojeSql() : vesp;
    $("#hI").value = "15:00";
    $("#dF").value = sqlData(new Date(f.getTime() + 864e5));
    $("#hF").value = "17:00";
    consultar(true);
  };
  $("#atMais7").onclick = () => deslocarDiasInput(7);
  $("#consultar").onclick = () => consultar(true);
  $("#usarNaReserva").onclick = () => prepararRascunhoDoPeriodo();

  await consultar(false);
}

// ---------------- inicialização ----------------
atualizarStatusAmbiente();
navegar();
atualizarContador();
