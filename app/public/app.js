// =====================================================================
// Pegue e Monte · front-end em JavaScript puro (sem framework)
// =====================================================================
const $ = sel => document.querySelector(sel);
const conteudo = $("#conteudo");

const STATUS_NOME = {
  RESERVADA: "Reservada", RETIRADA: "Retirada", DEVOLVIDA: "Devolvida",
  DEVOLVIDA_COM_OCORRENCIA: "Devolvida com ocorrência",
};
const CONDICOES_PADRAO = "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.";

// ---------- utilidades ----------
async function api(caminho, opcoes = {}) {
  if (window.MODO_DEMO) {
    try { return await window.demoApi(caminho, opcoes); }
    catch (e) { throw new Error(e.message); }
  }
  const resp = await fetch("/api" + caminho, {
    headers: { "Content-Type": "application/json" },
    ...opcoes,
    body: opcoes.body ? JSON.stringify(opcoes.body) : undefined,
  });
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(dados.erro || "Falha na requisição");
  return dados;
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const data = s => s ? s.slice(0, 10).split("-").reverse().join("/") : "—";
const dataHora = s => s ? `${data(s)} ${s.slice(11, 16)}` : "—";
const paraSql = v => v.replace("T", " ") + (v.length === 16 ? ":00" : "");
const tag = st => `<span class="tag ${st}">${STATUS_NOME[st] || st}</span>`;
const dinheiro = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function avisar(msg, tipo = "") {
  const a = $("#aviso");
  a.textContent = msg; a.className = "aviso " + tipo; a.hidden = false;
  clearTimeout(a._t); a._t = setTimeout(() => (a.hidden = true), 4500);
}
function abrirModal(html) { $("#modalCorpo").innerHTML = html; $("#modal").hidden = false; }
function fecharModal() { $("#modal").hidden = true; }
$("#fecharModal").onclick = fecharModal;
$("#modal").onclick = e => { if (e.target.id === "modal") fecharModal(); };
$("#menuBtn").onclick = () => $("#menu").classList.toggle("aberto");

// ---------- navegação ----------
const telas = { inicio, reservas, nova, disponibilidade, ocorrencias, clientes, pecas, kits };
async function navegar() {
  const nome = location.hash.slice(1) || "inicio";
  document.querySelectorAll(".menu a").forEach(a => a.classList.toggle("ativo", a.dataset.tela === nome));
  $("#menu").classList.remove("aberto");
  fecharModal();
  conteudo.innerHTML = '<p class="vazio">Carregando…</p>';
  try { await (telas[nome] || inicio)(); }
  catch (e) { conteudo.innerHTML = `<div class="cartao"><h2>Não foi possível carregar</h2><p>${esc(e.message)}</p></div>`; }
}
window.addEventListener("hashchange", navegar);

// =====================================================================
// INÍCIO
// =====================================================================
async function inicio() {
  const r = await api("/resumo");
  const qtd = st => r.status.find(s => s.status === st)?.qtd || 0;
  conteudo.innerHTML = `
    <h1>${saudacao()}!</h1><p class="sub">Resumo das reservas da família.</p>
    <div class="grade">
      ${["RESERVADA", "RETIRADA", "DEVOLVIDA", "DEVOLVIDA_COM_OCORRENCIA"].map(st => `
        <div class="cartao"><div class="numero">${qtd(st)}</div><span>${tag(st)}</span></div>`).join("")}
      <div class="cartao"><div class="numero" style="color:var(--erro)">${r.ocorrenciasAbertas}</div><span>Ocorrências em aberto</span></div>
    </div>
    <div class="duas">
      <div class="cartao"><h2>Próximas retiradas</h2>${lista(r.proximas, x => `#${x.id_reserva} · ${esc(x.nome)}`, x => dataHora(x.data_hora_retirada))}</div>
      <div class="cartao"><h2>Devoluções esperadas</h2>${lista(r.devolucoes, x => `#${x.id_reserva} · ${esc(x.nome)}`, x => dataHora(x.data_hora_devolucao))}</div>
    </div>`;
  conteudo.querySelectorAll("[data-reserva]").forEach(tr => (tr.onclick = () => detalheReserva(tr.dataset.reserva)));
}
function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}
function lista(itens, titulo, sub) {
  if (!itens.length) return '<p class="vazio">Nada por aqui.</p>';
  return `<table>${itens.map(x => `<tr class="clicavel" data-reserva="${x.id_reserva}"><td>${titulo(x)}</td><td style="text-align:right">${sub(x)}</td></tr>`).join("")}</table>`;
}

// =====================================================================
// RESERVAS (RF07) e detalhe da reserva
// =====================================================================
async function reservas() {
  conteudo.innerHTML = `
    <h1>Reservas</h1><p class="sub">Consulte por status, cliente e período da festa. Clique numa reserva para ver o detalhe.</p>
    <div class="cartao">
      <form class="filtros" id="filtro">
        <label>Status<select name="status"><option value="">Todos</option>
          ${Object.entries(STATUS_NOME).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label>Cliente<input name="cliente" placeholder="Nome"></label>
        <label>Festa de<input type="date" name="inicio"></label>
        <label>até<input type="date" name="fim"></label>
        <button class="btn">Filtrar</button>
      </form>
      <div class="tabela-wrap" id="tabelaReservas"></div>
    </div>`;
  const carregar = async () => {
    const q = new URLSearchParams(new FormData($("#filtro"))).toString();
    const rows = await api("/reservas?" + q);
    $("#tabelaReservas").innerHTML = rows.length ? `
      <table><tr><th>Nº</th><th>Cliente</th><th>Festa</th><th>Retirada</th><th>Itens</th><th>Status</th></tr>
      ${rows.map(r => `<tr class="clicavel" data-reserva="${r.id_reserva}">
        <td>${r.id_reserva}</td><td>${esc(r.cliente)}</td><td>${data(r.data_festa)}</td><td>${dataHora(r.data_hora_retirada)}</td>
        <td>${esc(r.kits || "")}${r.kits && r.avulsas ? " + " : ""}${r.avulsas ? r.avulsas + " avulsa(s)" : ""}</td><td>${tag(r.status)}</td></tr>`).join("")}
      </table>` : '<p class="vazio">Nenhuma reserva encontrada.</p>';
    document.querySelectorAll("#tabelaReservas [data-reserva]").forEach(tr => (tr.onclick = () => detalheReserva(tr.dataset.reserva)));
  };
  $("#filtro").onsubmit = e => { e.preventDefault(); carregar(); };
  await carregar();
}

async function detalheReserva(id) {
  const d = await api("/reservas/" + id);
  const r = d.reserva;
  let acoes = "";
  if (r.status === "RESERVADA") acoes = `
    <div class="cartao"><h2>Registrar retirada</h2>
      <p class="sub">Confira a saída pela lista e firme o contrato de locação. Sem contrato, o material não sai.</p>
      <form id="fRetirada"><label>Condições do contrato<textarea name="condicoes">${CONDICOES_PADRAO}</textarea></label>
      <label style="margin-top:10px">Observação da retirada (opcional)<input name="observacao"></label>
      <div class="acoes"><button class="btn laranja">Firmar contrato e registrar retirada</button></div></form></div>`;
  if (r.status === "RETIRADA") acoes = `
    <div class="cartao"><h2>Registrar devolução</h2>
      <p class="sub">Confira peça a peça. Marque só o que voltou quebrado ou faltando; se tudo voltou inteiro, é só confirmar.</p>
      <form id="fDevolucao"><div class="tabela-wrap"><table>
        <tr><th>Peça</th><th>Saiu</th><th>Problema</th><th>Qtd</th><th>Valor informado</th></tr>
        ${pecasDaLista(d.itens).map(i => `<tr data-peca="${i.id_peca}">
          <td>${esc(i.descricao)}</td><td>${i.quantidade}</td>
          <td><select class="tipo"><option value="">Voltou inteira</option><option value="QUEBRADA">Quebrada</option><option value="FALTANDO">Faltando</option></select></td>
          <td><input class="qtd" type="number" min="1" max="${i.quantidade}" value="1" style="width:70px"></td>
          <td><input class="valor" type="number" min="0" step="0.01" placeholder="0,00" style="width:110px"></td></tr>`).join("")}
      </table></div>
      <label style="margin-top:10px">Observação da devolução (opcional)<input name="observacao"></label>
      <div class="acoes"><button class="btn laranja">Confirmar devolução</button></div></form></div>`;

  abrirModal(`
    <h1>Reserva nº ${r.id_reserva} ${tag(r.status)}</h1>
    <dl class="info" style="margin:14px 0">
      <dt>Cliente</dt><dd>${esc(r.cliente)} · ${esc(r.telefone)}</dd>
      <dt>Pedido</dt><dd>${data(r.data_pedido)}</dd>
      <dt>Festa</dt><dd>${data(r.data_festa)}</dd>
      <dt>Retirada</dt><dd>${dataHora(r.data_hora_retirada)}</dd>
      <dt>Devolução</dt><dd>${dataHora(r.data_hora_devolucao)}</dd>
      <dt>Contrato</dt><dd>${d.contrato ? "Firmado em " + dataHora(d.contrato.data_hora_assinatura) : "Ainda não firmado"}</dd>
    </dl>
    <div class="cartao"><h2>Lista de reserva</h2>
      <table><tr><th>Peça</th><th>Origem</th><th>Qtd</th></tr>
      ${d.itens.map(i => `<tr><td>${esc(i.descricao)}</td><td>${esc(i.origem)}</td><td>${i.quantidade}</td></tr>`).join("")}</table>
      <div class="acoes"><button class="btn sec pequeno" id="imprimir">Emitir lista para separação</button></div>
    </div>
    ${d.ocorrencias.length ? `<div class="cartao"><h2>Ocorrências</h2><table>
      ${d.ocorrencias.map(o => `<tr><td>${o.quantidade}× ${esc(o.descricao)}</td><td>${o.tipo.toLowerCase()}</td>
        <td>${dinheiro(o.valor_informado)}</td><td>${o.resolvida ? "Resolvida em " + data(o.data_resolucao) : "<b>Em aberto</b>"}</td></tr>`).join("")}</table></div>` : ""}
    ${acoes}
    <div class="cartao"><h2>Detalhe (observações)</h2>
      ${d.observacoes.length ? `<table>${d.observacoes.map(o => `<tr><td style="white-space:nowrap">${dataHora(o.data_hora)}</td>
        <td>${o.momento.toLowerCase()}</td><td>${esc(o.texto)}</td></tr>`).join("")}</table>` : '<p class="vazio">Sem observações.</p>'}
      <form id="fObs" class="filtros" style="margin-top:12px">
        <label>Momento<select name="momento"><option>ATENDIMENTO</option><option>RETIRADA</option><option>DEVOLUCAO</option></select></label>
        <label style="flex:1">Nova observação<input name="texto"></label>
        <button class="btn">Adicionar</button></form>
    </div>`);

  $("#imprimir").onclick = () => imprimirLista(r, d.itens);
  $("#fObs").onsubmit = async e => {
    e.preventDefault();
    try { await api(`/reservas/${id}/observacoes`, { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
      detalheReserva(id); } catch (err) { avisar(err.message, "erro"); }
  };
  $("#fRetirada") && ($("#fRetirada").onsubmit = async e => {
    e.preventDefault();
    try { await api(`/reservas/${id}/retirada`, { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
      avisar("Contrato firmado e retirada registrada.", "ok"); detalheReserva(id); navegar(); }
    catch (err) { avisar(err.message, "erro"); }
  });
  $("#fDevolucao") && ($("#fDevolucao").onsubmit = async e => {
    e.preventDefault();
    const ocorrencias = [...e.target.querySelectorAll("tr[data-peca]")]
      .filter(tr => tr.querySelector(".tipo").value)
      .map(tr => ({ id_peca: Number(tr.dataset.peca), tipo: tr.querySelector(".tipo").value,
        quantidade: Number(tr.querySelector(".qtd").value), valor: Number(tr.querySelector(".valor").value) }));
    try {
      const resp = await api(`/reservas/${id}/devolucao`, { method: "POST", body: { ocorrencias, observacao: e.target.observacao.value } });
      avisar("Devolução registrada: " + STATUS_NOME[resp.status], "ok"); detalheReserva(id); if (window.MODO_DEMO) {
  const b = document.createElement("div");
  b.className = "banner-demo";
  b.innerHTML = 'Modo demonstração: os dados ficam só neste navegador. <button class="btn sec pequeno" id="resetDemo">Restaurar dados de exemplo</button>';
  document.body.insertBefore(b, document.querySelector("main"));
  $("#resetDemo").onclick = () => { window.demoReset(); avisar("Dados de exemplo restaurados.", "ok"); navegar(); };
}
navegar();
    } catch (err) { avisar(err.message, "erro"); }
  });
}
// Junta a mesma peça vinda de kits diferentes numa linha só (para a conferência)
function pecasDaLista(itens) {
  const m = {};
  itens.forEach(i => { m[i.id_peca] ??= { ...i, quantidade: 0 }; m[i.id_peca].quantidade += i.quantidade; });
  return Object.values(m);
}
function imprimirLista(r, itens) {
  const w = window.open("", "_blank");
  if (!w) return avisar("Não foi possível abrir a janela de impressão neste navegador.", "erro");
  w.document.write(`<title>Lista da reserva ${r.id_reserva}</title><body style="font-family:sans-serif">
    <h2>Lista de reserva nº ${r.id_reserva}</h2><p>${esc(r.cliente)} · retirada ${dataHora(r.data_hora_retirada)} · devolução ${dataHora(r.data_hora_devolucao)}</p>
    <table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>Peça</th><th>Origem</th><th>Qtd</th><th>Saída ✓</th><th>Devolução ✓</th></tr>
    ${itens.map(i => `<tr><td>${esc(i.descricao)}</td><td>${esc(i.origem)}</td><td>${i.quantidade}</td><td></td><td></td></tr>`).join("")}</table>`);
  w.document.close(); w.print();
}

// =====================================================================
// NOVA RESERVA (RF04 + RF05)
// =====================================================================
async function nova() {
  const [clis, ks, ps] = await Promise.all([api("/clientes"), api("/kits"), api("/pecas")]);
  conteudo.innerHTML = `
    <h1>Nova reserva</h1><p class="sub">O sistema confere se tudo está livre no período antes de registrar.</p>
    <form id="fNova">
      <div class="cartao"><h2>1. Cliente e datas</h2><div class="campos">
        <label>Cliente<select name="id_cliente" required><option value="">Selecione…</option>
          ${clis.map(c => `<option value="${c.id_cliente}">${esc(c.nome)} · ${esc(c.telefone)}</option>`).join("")}</select></label>
        <label>Data da festa<input type="date" name="data_festa" required></label>
        <label>Retirada<input type="datetime-local" name="retirada" required></label>
        <label>Devolução<input type="datetime-local" name="devolucao" required></label>
      </div><p class="sub" style="margin:10px 0 0">Cliente novo? Cadastre em <a href="#clientes">Clientes</a>.</p></div>
      <div class="cartao"><h2>2. Kits</h2><div class="check-lista">
        ${ks.map(k => `<label title="${esc(k.pecas.map(p => p.quantidade + "× " + p.descricao).join(", "))}">
          <input type="checkbox" name="kit" value="${k.id_kit}"> ${esc(k.nome)}</label>`).join("")}</div></div>
      <div class="cartao"><h2>3. Peças avulsas</h2><div id="linhas"></div>
        <button type="button" class="btn sec pequeno" id="addPeca">+ Adicionar peça</button></div>
      <div class="cartao"><h2>4. Observação do atendimento</h2>
        <input name="observacao" placeholder="Ex.: pedido pelo Instagram" style="width:100%">
        <div id="resultado"></div>
        <div class="acoes"><button type="button" class="btn sec" id="verificar">Verificar disponibilidade</button>
          <button class="btn laranja">Registrar reserva</button></div></div>
    </form>`;
  const opcoes = ps.map(p => `<option value="${p.id_peca}">${esc(p.descricao)}</option>`).join("");
  $("#addPeca").onclick = () => {
    const div = document.createElement("div");
    div.className = "linha-peca";
    div.innerHTML = `<select class="peca">${opcoes}</select><input class="qtd" type="number" min="1" value="1">
      <button type="button" class="btn sec pequeno">×</button>`;
    div.querySelector("button").onclick = () => div.remove();
    $("#linhas").appendChild(div);
  };
  const montar = () => {
    const f = $("#fNova");
    return {
      id_cliente: f.id_cliente.value, data_festa: f.data_festa.value,
      retirada: f.retirada.value && paraSql(f.retirada.value), devolucao: f.devolucao.value && paraSql(f.devolucao.value),
      kits: [...f.querySelectorAll("[name=kit]:checked")].map(c => Number(c.value)),
      pecas: [...document.querySelectorAll(".linha-peca")].map(l => ({ id_peca: Number(l.querySelector(".peca").value), quantidade: Number(l.querySelector(".qtd").value) })),
      observacao: f.observacao.value,
    };
  };
  $("#verificar").onclick = async () => {
    const b = montar();
    if (!b.retirada || !b.devolucao) return avisar("Informe a retirada e a devolução.", "erro");
    const d = await api(`/disponibilidade?inicio=${encodeURIComponent(b.retirada)}&fim=${encodeURIComponent(b.devolucao)}`);
    const livre = Object.fromEntries(d.pecas.map(p => [p.id_peca, p]));
    const precisa = {};
    b.kits.forEach(id => (ks.find(k => k.id_kit === id).pecas).forEach(p => (precisa[p.id_peca] = (precisa[p.id_peca] || 0) + p.quantidade)));
    b.pecas.forEach(p => (precisa[p.id_peca] = (precisa[p.id_peca] || 0) + p.quantidade));
    const faltam = Object.entries(precisa).filter(([id, q]) => livre[id].livre < q).map(([id, q]) => `${livre[id].descricao} (precisa ${q}, livre ${livre[id].livre})`);
    const alternativas = d.kits.filter(k => k.disponivel).map(k => k.nome).join(", ");
    $("#resultado").innerHTML = !Object.keys(precisa).length ? "" : faltam.length
      ? `<div class="resultado-disp nao"><b>Não está tudo livre.</b> ${esc(faltam.join("; "))}<br>Kits livres nesse período: ${esc(alternativas || "nenhum")}. Ofereça outro kit, peça ou data.</div>`
      : `<div class="resultado-disp ok"><b>Tudo livre no período.</b> Pode registrar a reserva.</div>`;
  };
  $("#fNova").onsubmit = async e => {
    e.preventDefault();
    try { const r = await api("/reservas", { method: "POST", body: montar() });
      avisar(`Reserva nº ${r.id_reserva} registrada como RESERVADA.`, "ok"); location.hash = "reservas";
      setTimeout(() => detalheReserva(r.id_reserva), 300); }
    catch (err) { avisar(err.message, "erro"); }
  };
}

// =====================================================================
// DISPONIBILIDADE (RF04)
// =====================================================================
async function disponibilidade() {
  conteudo.innerHTML = `
    <h1>Disponibilidade</h1><p class="sub">Livre = estoque − reservado em períodos que se cruzam − peças com ocorrência em aberto.</p>
    <div class="cartao"><form class="filtros" id="fDisp">
      <label>Retirada<input type="datetime-local" name="inicio" required></label>
      <label>Devolução<input type="datetime-local" name="fim" required></label>
      <button class="btn">Consultar</button></form><div id="resDisp"></div></div>`;
  $("#fDisp").onsubmit = async e => {
    e.preventDefault();
    const d = await api(`/disponibilidade?inicio=${encodeURIComponent(paraSql(e.target.inicio.value))}&fim=${encodeURIComponent(paraSql(e.target.fim.value))}`);
    const cls = n => n <= 0 ? "zero" : n === 1 ? "pouco" : "livre";
    $("#resDisp").innerHTML = `
      <h2>Kits</h2><table><tr><th>Kit</th><th>Situação</th><th>O que falta</th></tr>
      ${d.kits.map(k => `<tr><td>${esc(k.nome)}</td><td class="${k.disponivel ? "livre" : "zero"}">${k.disponivel ? "Pode oferecer" : "Indisponível"}</td>
        <td>${esc(k.faltam.join("; ")) || "—"}</td></tr>`).join("")}</table>
      <h2 style="margin-top:18px">Peças</h2><div class="tabela-wrap"><table><tr><th>Peça</th><th>Estoque</th><th>Reservada</th><th>Em ocorrência</th><th>Livre</th></tr>
      ${d.pecas.map(p => `<tr><td>${esc(p.descricao)}</td><td>${p.estoque}</td><td>${p.reservada}</td><td>${p.em_ocorrencia}</td>
        <td class="${cls(p.livre)}">${p.livre}</td></tr>`).join("")}</table></div>`;
  };
}

// =====================================================================
// OCORRÊNCIAS (RF13, RF14, RF15)
// =====================================================================
async function ocorrencias() {
  conteudo.innerHTML = `
    <h1>Ocorrências</h1><p class="sub">Peças que voltaram quebradas ou faltando. Enquanto estiver em aberto, a peça fica fora das reservas.</p>
    <div class="cartao"><form class="filtros" id="fOc">
      <label>Situação<select name="situacao"><option value="">Todas</option><option value="abertas">Em aberto</option><option value="resolvidas">Resolvidas</option></select></label>
      <label>Cliente<input name="cliente"></label><label>Peça<input name="peca"></label>
      <button class="btn">Filtrar</button></form><div class="tabela-wrap" id="tabOc"></div></div>`;
  const carregar = async () => {
    const rows = await api("/ocorrencias?" + new URLSearchParams(new FormData($("#fOc"))));
    $("#tabOc").innerHTML = rows.length ? `<table><tr><th>Reserva</th><th>Cliente</th><th>Peça</th><th>Tipo</th><th>Valor</th><th>Registro</th><th>Situação</th></tr>
      ${rows.map(o => `<tr><td>#${o.id_reserva}</td><td>${esc(o.cliente)}</td><td>${o.quantidade}× ${esc(o.descricao)}</td><td>${o.tipo.toLowerCase()}</td>
        <td>${dinheiro(o.valor_informado)}</td><td>${data(o.data_registro)}</td>
        <td>${o.resolvida ? "Resolvida em " + data(o.data_resolucao) : `
          ${o.tipo === "QUEBRADA" ? `<button class="btn pequeno" data-res="${o.id_ocorrencia}" data-forma="CONSERTADA">Peça consertada</button>` : ""}
          <button class="btn sec pequeno" data-res="${o.id_ocorrencia}" data-forma="REPOSTA">Peça reposta</button>`}</td></tr>`).join("")}</table>`
      : '<p class="vazio">Nenhuma ocorrência.</p>';
    document.querySelectorAll("[data-res]").forEach(b => (b.onclick = async () => {
      try { await api(`/ocorrencias/${b.dataset.res}/resolver`, { method: "POST", body: { forma: b.dataset.forma } });
        avisar("Ocorrência encerrada; a peça voltou para as reservas.", "ok"); carregar(); }
      catch (err) { avisar(err.message, "erro"); }
    }));
  };
  $("#fOc").onsubmit = e => { e.preventDefault(); carregar(); };
  await carregar();
}

// =====================================================================
// CLIENTES (RF01)
// =====================================================================
async function clientes() {
  const rows = await api("/clientes");
  conteudo.innerHTML = `
    <h1>Clientes</h1><p class="sub">Nome e telefone (WhatsApp). O Instagram é opcional.</p>
    <div class="cartao"><h2>Novo cliente</h2><form id="fCli"><div class="campos">
      <label>Nome<input name="nome" required></label><label>Telefone<input name="telefone" placeholder="(81) 99999-0000" required></label>
      <label>Instagram<input name="instagram" placeholder="@perfil"></label></div>
      <div class="acoes"><button class="btn">Cadastrar</button></div></form></div>
    <div class="cartao tabela-wrap"><table><tr><th>Nome</th><th>Telefone</th><th>Instagram</th><th>Reservas</th><th></th></tr>
      ${rows.map(c => `<tr><td>${esc(c.nome)}</td><td>${esc(c.telefone)}</td><td>${esc(c.instagram || "—")}</td><td>${c.reservas}</td>
        <td><button class="btn sec pequeno" data-edit="${c.id_cliente}">Alterar</button></td></tr>`).join("")}</table></div>`;
  $("#fCli").onsubmit = async e => {
    e.preventDefault();
    try { await api("/clientes", { method: "POST", body: Object.fromEntries(new FormData(e.target)) }); avisar("Cliente cadastrado.", "ok"); clientes(); }
    catch (err) { avisar(err.message, "erro"); }
  };
  document.querySelectorAll("[data-edit]").forEach(b => (b.onclick = () => {
    const c = rows.find(x => x.id_cliente == b.dataset.edit);
    abrirModal(`<h1>Alterar cliente</h1><form id="fEd"><div class="campos">
      <label>Nome<input name="nome" value="${esc(c.nome)}" required></label><label>Telefone<input name="telefone" value="${esc(c.telefone)}" required></label>
      <label>Instagram<input name="instagram" value="${esc(c.instagram || "")}"></label></div><div class="acoes"><button class="btn">Salvar</button></div></form>`);
    $("#fEd").onsubmit = async e => {
      e.preventDefault();
      try { await api("/clientes/" + c.id_cliente, { method: "PUT", body: Object.fromEntries(new FormData(e.target)) }); fecharModal(); clientes(); }
      catch (err) { avisar(err.message, "erro"); }
    };
  }));
}

// =====================================================================
// PEÇAS (RF02)
// =====================================================================
async function pecas() {
  const rows = await api("/pecas");
  conteudo.innerHTML = `
    <h1>Peças</h1><p class="sub">Itens de decoração e quantidade em estoque.</p>
    <div class="cartao"><h2>Nova peça</h2><form id="fPeca"><div class="campos">
      <label>Descrição<input name="descricao" required></label><label>Quantidade em estoque<input type="number" min="0" name="quantidade_estoque" value="1" required></label></div>
      <div class="acoes"><button class="btn">Cadastrar</button></div></form></div>
    <div class="cartao tabela-wrap"><table><tr><th>Peça</th><th>Estoque</th><th>Em ocorrência</th><th></th></tr>
      ${rows.map(p => `<tr><td>${esc(p.descricao)}</td><td>${p.quantidade_estoque}</td><td class="${p.em_ocorrencia > 0 ? "zero" : ""}">${p.em_ocorrencia}</td>
        <td><button class="btn sec pequeno" data-edit="${p.id_peca}">Alterar</button></td></tr>`).join("")}</table></div>`;
  $("#fPeca").onsubmit = async e => {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.target)); b.quantidade_estoque = Number(b.quantidade_estoque);
    try { await api("/pecas", { method: "POST", body: b }); avisar("Peça cadastrada.", "ok"); pecas(); } catch (err) { avisar(err.message, "erro"); }
  };
  document.querySelectorAll("[data-edit]").forEach(btn => (btn.onclick = () => {
    const p = rows.find(x => x.id_peca == btn.dataset.edit);
    abrirModal(`<h1>Alterar peça</h1><form id="fEd"><div class="campos">
      <label>Descrição<input name="descricao" value="${esc(p.descricao)}" required></label>
      <label>Estoque<input type="number" min="0" name="quantidade_estoque" value="${p.quantidade_estoque}" required></label></div>
      <div class="acoes"><button class="btn">Salvar</button></div></form>`);
    $("#fEd").onsubmit = async e => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.target)); b.quantidade_estoque = Number(b.quantidade_estoque);
      try { await api("/pecas/" + p.id_peca, { method: "PUT", body: b }); fecharModal(); pecas(); } catch (err) { avisar(err.message, "erro"); }
    };
  }));
}

// =====================================================================
// KITS (RF03)
// =====================================================================
async function kits() {
  const [ks, ps] = await Promise.all([api("/kits"), api("/pecas")]);
  const opcoes = ps.map(p => `<option value="${p.id_peca}">${esc(p.descricao)}</option>`).join("");
  conteudo.innerHTML = `
    <h1>Kits</h1><p class="sub">Cada kit é um conjunto de peças com tema. Mudar um kit não altera reservas já feitas.</p>
    <div class="grade">${ks.map(k => `<div class="cartao"><h2>${esc(k.nome)}</h2>
      <table>${k.pecas.map(p => `<tr><td>${p.quantidade}×</td><td>${esc(p.descricao)}</td></tr>`).join("")}</table></div>`).join("")}</div>
    <div class="cartao"><h2>Novo kit</h2><form id="fKit"><label>Nome<input name="nome" required></label>
      <div id="linhasKit" style="margin-top:12px"></div>
      <div class="acoes"><button type="button" class="btn sec pequeno" id="addK">+ Peça</button><button class="btn">Cadastrar kit</button></div></form></div>`;
  const add = () => {
    const div = document.createElement("div"); div.className = "linha-peca";
    div.innerHTML = `<select class="peca">${opcoes}</select><input class="qtd" type="number" min="1" value="1"><button type="button" class="btn sec pequeno">×</button>`;
    div.querySelector("button").onclick = () => div.remove(); $("#linhasKit").appendChild(div);
  };
  $("#addK").onclick = add; add();
  $("#fKit").onsubmit = async e => {
    e.preventDefault();
    const pecasKit = [...document.querySelectorAll("#linhasKit .linha-peca")].map(l => ({ id_peca: Number(l.querySelector(".peca").value), quantidade: Number(l.querySelector(".qtd").value) }));
    try { await api("/kits", { method: "POST", body: { nome: e.target.nome.value, pecas: pecasKit } }); avisar("Kit cadastrado.", "ok"); kits(); }
    catch (err) { avisar(err.message, "erro"); }
  };
}

if (window.MODO_DEMO) {
  const b = document.createElement("div");
  b.className = "banner-demo";
  b.innerHTML = 'Modo demonstração: os dados ficam só neste navegador. <button class="btn sec pequeno" id="resetDemo">Restaurar dados de exemplo</button>';
  document.body.insertBefore(b, document.querySelector("main"));
  $("#resetDemo").onclick = () => { window.demoReset(); avisar("Dados de exemplo restaurados.", "ok"); navegar(); };
}
navegar();
