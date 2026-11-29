// =====================================================================
// Modo demonstração: simula a API do server.js dentro do navegador,
// com os mesmos dados do 02_dml.sql e paridade completa de RN01–RN07.
// Usado automaticamente no GitHub Pages, arquivo local (file://) ou ?demo.
// Os dados ficam salvos no localStorage deste navegador.
// =====================================================================
(function () {
  const CHAVE = "pegue_e_monte_demo_v3"; // v3: ocorrência guarda forma_resolucao
  const MOMENTOS_VALIDOS = new Set(["ATENDIMENTO", "RETIRADA", "DEVOLUCAO"]);
  const TIPOS_OCORRENCIA = new Set(["QUEBRADA", "FALTANDO"]);
  const FORMAS_RESOLUCAO = new Set(["CONSERTADA", "REPOSTA"]);

  const SEED = {
    cliente: [
      { id_cliente: 1, nome: "Mariana Souza", telefone: "(81) 99812-4501", instagram: "@mari.souza" },
      { id_cliente: 2, nome: "João Pedro Lima", telefone: "(81) 99733-2210", instagram: null },
      { id_cliente: 3, nome: "Carla Mendes", telefone: "(81) 98845-9012", instagram: "@carlamendes" },
      { id_cliente: 4, nome: "Fernanda Albuquerque", telefone: "(81) 99120-7788", instagram: null },
      { id_cliente: 5, nome: "Rafael Cavalcanti", telefone: "(81) 98567-3301", instagram: "@rafa.cav" },
      { id_cliente: 6, nome: "Ana Beatriz Rocha", telefone: "(81) 99654-1209", instagram: null },
      { id_cliente: 7, nome: "Lucas Ferreira", telefone: "(81) 99777-0102", instagram: "@lucasf" },
      { id_cliente: 8, nome: "Beatriz Monteiro", telefone: "(81) 99288-6630", instagram: "@bia.monteiro" },
    ],
    peca: [
      { id_peca: 1, descricao: "Painel redondo 1,5 m", quantidade_estoque: 4 },
      { id_peca: 2, descricao: "Painel redondo 2 m", quantidade_estoque: 2 },
      { id_peca: 3, descricao: "Trio de cilindros", quantidade_estoque: 3 },
      { id_peca: 4, descricao: "Boleira de madeira", quantidade_estoque: 6 },
      { id_peca: 5, descricao: "Bandeja espelhada", quantidade_estoque: 10 },
      { id_peca: 6, descricao: "Vaso de cerâmica", quantidade_estoque: 12 },
      { id_peca: 7, descricao: "Estrutura de arco de balões", quantidade_estoque: 2 },
      { id_peca: 8, descricao: "Mesa provençal", quantidade_estoque: 3 },
      { id_peca: 9, descricao: "Tapete verde", quantidade_estoque: 2 },
      { id_peca: 10, descricao: "Jogo de bichinhos safári", quantidade_estoque: 2 },
      { id_peca: 11, descricao: "Arranjo de flores artificiais", quantidade_estoque: 8 },
      { id_peca: 12, descricao: "Jogo de peixes decorativos", quantidade_estoque: 2 },
      { id_peca: 13, descricao: "Castelo de MDF", quantidade_estoque: 1 },
      { id_peca: 14, descricao: "Coroa decorativa", quantidade_estoque: 6 },
      { id_peca: 15, descricao: "Suporte de doces 3 andares", quantidade_estoque: 5 },
    ],
    kit: [
      { id_kit: 3, nome: "Kit Fundo do Mar" },
      { id_kit: 2, nome: "Kit Jardim" },
      { id_kit: 4, nome: "Kit Princesa" },
      { id_kit: 1, nome: "Kit Safári" },
    ],
    item_kit: [
      { id_kit: 1, id_peca: 1, quantidade: 1 }, { id_kit: 1, id_peca: 3, quantidade: 1 },
      { id_kit: 1, id_peca: 4, quantidade: 1 }, { id_kit: 1, id_peca: 5, quantidade: 2 },
      { id_kit: 1, id_peca: 9, quantidade: 1 }, { id_kit: 1, id_peca: 10, quantidade: 1 },
      { id_kit: 2, id_peca: 2, quantidade: 1 }, { id_kit: 2, id_peca: 4, quantidade: 1 },
      { id_kit: 2, id_peca: 5, quantidade: 2 }, { id_kit: 2, id_peca: 6, quantidade: 4 },
      { id_kit: 2, id_peca: 8, quantidade: 1 }, { id_kit: 2, id_peca: 11, quantidade: 4 },
      { id_kit: 3, id_peca: 1, quantidade: 1 }, { id_kit: 3, id_peca: 3, quantidade: 1 },
      { id_kit: 3, id_peca: 5, quantidade: 3 }, { id_kit: 3, id_peca: 12, quantidade: 1 },
      { id_kit: 3, id_peca: 15, quantidade: 1 },
      { id_kit: 4, id_peca: 2, quantidade: 1 }, { id_kit: 4, id_peca: 6, quantidade: 2 },
      { id_kit: 4, id_peca: 8, quantidade: 1 }, { id_kit: 4, id_peca: 13, quantidade: 1 },
      { id_kit: 4, id_peca: 14, quantidade: 2 }, { id_kit: 4, id_peca: 15, quantidade: 2 },
    ],
    reserva: [
      { id_reserva: 1, id_cliente: 1, data_pedido: "2026-10-02", data_festa: "2026-10-10", data_hora_retirada: "2026-10-09 16:00:00", data_hora_devolucao: "2026-10-11 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 2, id_cliente: 2, data_pedido: "2026-10-05", data_festa: "2026-10-17", data_hora_retirada: "2026-10-16 15:00:00", data_hora_devolucao: "2026-10-18 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 3, id_cliente: 3, data_pedido: "2026-10-20", data_festa: "2026-11-01", data_hora_retirada: "2026-10-31 14:00:00", data_hora_devolucao: "2026-11-02 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 4, id_cliente: 1, data_pedido: "2026-11-03", data_festa: "2026-11-14", data_hora_retirada: "2026-11-13 16:00:00", data_hora_devolucao: "2026-11-15 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 5, id_cliente: 4, data_pedido: "2026-11-10", data_festa: "2026-11-21", data_hora_retirada: "2026-11-20 15:00:00", data_hora_devolucao: "2026-11-22 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 6, id_cliente: 5, data_pedido: "2026-11-18", data_festa: "2026-11-29", data_hora_retirada: "2026-11-28 14:00:00", data_hora_devolucao: "2026-11-30 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 7, id_cliente: 6, data_pedido: "2026-11-25", data_festa: "2026-12-06", data_hora_retirada: "2026-12-05 15:00:00", data_hora_devolucao: "2026-12-07 17:00:00", status: "RETIRADA" },
      { id_reserva: 8, id_cliente: 3, data_pedido: "2026-11-26", data_festa: "2026-12-06", data_hora_retirada: "2026-12-05 16:00:00", data_hora_devolucao: "2026-12-07 18:00:00", status: "RETIRADA" },
      { id_reserva: 9, id_cliente: 7, data_pedido: "2026-11-28", data_festa: "2026-12-13", data_hora_retirada: "2026-12-12 15:00:00", data_hora_devolucao: "2026-12-14 17:00:00", status: "RESERVADA" },
      { id_reserva: 10, id_cliente: 8, data_pedido: "2026-11-28", data_festa: "2026-12-13", data_hora_retirada: "2026-12-12 16:00:00", data_hora_devolucao: "2026-12-14 18:00:00", status: "RESERVADA" },
      { id_reserva: 11, id_cliente: 1, data_pedido: "2026-11-29", data_festa: "2026-12-20", data_hora_retirada: "2026-12-19 14:00:00", data_hora_devolucao: "2026-12-21 18:00:00", status: "RESERVADA" },
      { id_reserva: 12, id_cliente: 2, data_pedido: "2026-11-30", data_festa: "2026-12-27", data_hora_retirada: "2026-12-26 15:00:00", data_hora_devolucao: "2026-12-28 17:00:00", status: "RESERVADA" },
    ],
    item_reserva: [
      { id_item_reserva: 1, id_reserva: 11, id_peca: 1, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 2, id_reserva: 6, id_peca: 1, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 3, id_reserva: 1, id_peca: 1, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 4, id_reserva: 11, id_peca: 3, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 5, id_reserva: 6, id_peca: 3, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 6, id_reserva: 1, id_peca: 3, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 7, id_reserva: 11, id_peca: 4, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 8, id_reserva: 6, id_peca: 4, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 9, id_reserva: 1, id_peca: 4, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 10, id_reserva: 11, id_peca: 5, id_kit: 1, quantidade: 2 },
      { id_item_reserva: 11, id_reserva: 6, id_peca: 5, id_kit: 1, quantidade: 2 },
      { id_item_reserva: 12, id_reserva: 1, id_peca: 5, id_kit: 1, quantidade: 2 },
      { id_item_reserva: 13, id_reserva: 11, id_peca: 9, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 14, id_reserva: 6, id_peca: 9, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 15, id_reserva: 1, id_peca: 9, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 16, id_reserva: 11, id_peca: 10, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 17, id_reserva: 6, id_peca: 10, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 18, id_reserva: 1, id_peca: 10, id_kit: 1, quantidade: 1 },
      { id_item_reserva: 19, id_reserva: 12, id_peca: 2, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 20, id_reserva: 7, id_peca: 2, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 21, id_reserva: 2, id_peca: 2, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 22, id_reserva: 12, id_peca: 4, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 23, id_reserva: 7, id_peca: 4, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 24, id_reserva: 2, id_peca: 4, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 25, id_reserva: 12, id_peca: 5, id_kit: 2, quantidade: 2 },
      { id_item_reserva: 26, id_reserva: 7, id_peca: 5, id_kit: 2, quantidade: 2 },
      { id_item_reserva: 27, id_reserva: 2, id_peca: 5, id_kit: 2, quantidade: 2 },
      { id_item_reserva: 28, id_reserva: 12, id_peca: 6, id_kit: 2, quantidade: 4 },
      { id_item_reserva: 29, id_reserva: 7, id_peca: 6, id_kit: 2, quantidade: 4 },
      { id_item_reserva: 30, id_reserva: 2, id_peca: 6, id_kit: 2, quantidade: 4 },
      { id_item_reserva: 31, id_reserva: 12, id_peca: 8, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 32, id_reserva: 7, id_peca: 8, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 33, id_reserva: 2, id_peca: 8, id_kit: 2, quantidade: 1 },
      { id_item_reserva: 34, id_reserva: 12, id_peca: 11, id_kit: 2, quantidade: 4 },
      { id_item_reserva: 35, id_reserva: 7, id_peca: 11, id_kit: 2, quantidade: 4 },
      { id_item_reserva: 36, id_reserva: 2, id_peca: 11, id_kit: 2, quantidade: 4 },
      { id_item_reserva: 37, id_reserva: 9, id_peca: 1, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 38, id_reserva: 3, id_peca: 1, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 39, id_reserva: 9, id_peca: 3, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 40, id_reserva: 3, id_peca: 3, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 41, id_reserva: 9, id_peca: 5, id_kit: 3, quantidade: 3 },
      { id_item_reserva: 42, id_reserva: 3, id_peca: 5, id_kit: 3, quantidade: 3 },
      { id_item_reserva: 43, id_reserva: 9, id_peca: 12, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 44, id_reserva: 3, id_peca: 12, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 45, id_reserva: 9, id_peca: 15, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 46, id_reserva: 3, id_peca: 15, id_kit: 3, quantidade: 1 },
      { id_item_reserva: 47, id_reserva: 10, id_peca: 2, id_kit: 4, quantidade: 1 },
      { id_item_reserva: 48, id_reserva: 4, id_peca: 2, id_kit: 4, quantidade: 1 },
      { id_item_reserva: 49, id_reserva: 10, id_peca: 6, id_kit: 4, quantidade: 2 },
      { id_item_reserva: 50, id_reserva: 4, id_peca: 6, id_kit: 4, quantidade: 2 },
      { id_item_reserva: 51, id_reserva: 10, id_peca: 8, id_kit: 4, quantidade: 1 },
      { id_item_reserva: 52, id_reserva: 4, id_peca: 8, id_kit: 4, quantidade: 1 },
      { id_item_reserva: 53, id_reserva: 10, id_peca: 13, id_kit: 4, quantidade: 1 },
      { id_item_reserva: 54, id_reserva: 4, id_peca: 13, id_kit: 4, quantidade: 1 },
      { id_item_reserva: 55, id_reserva: 10, id_peca: 14, id_kit: 4, quantidade: 2 },
      { id_item_reserva: 56, id_reserva: 4, id_peca: 14, id_kit: 4, quantidade: 2 },
      { id_item_reserva: 57, id_reserva: 10, id_peca: 15, id_kit: 4, quantidade: 2 },
      { id_item_reserva: 58, id_reserva: 4, id_peca: 15, id_kit: 4, quantidade: 2 },
      { id_item_reserva: 64, id_reserva: 5, id_peca: 4, id_kit: null, quantidade: 2 },
      { id_item_reserva: 65, id_reserva: 5, id_peca: 3, id_kit: null, quantidade: 1 },
      { id_item_reserva: 66, id_reserva: 8, id_peca: 4, id_kit: null, quantidade: 2 },
      { id_item_reserva: 67, id_reserva: 8, id_peca: 3, id_kit: null, quantidade: 1 },
      { id_item_reserva: 68, id_reserva: 8, id_peca: 5, id_kit: null, quantidade: 4 },
      { id_item_reserva: 69, id_reserva: 11, id_peca: 15, id_kit: null, quantidade: 1 },
    ],
    contrato: [
      { id_contrato: 1, id_reserva: 1, data_hora_assinatura: "2026-10-09 16:00:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
      { id_contrato: 2, id_reserva: 2, data_hora_assinatura: "2026-10-16 15:00:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
      { id_contrato: 3, id_reserva: 3, data_hora_assinatura: "2026-10-31 14:00:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
      { id_contrato: 4, id_reserva: 4, data_hora_assinatura: "2026-11-13 16:00:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
      { id_contrato: 5, id_reserva: 5, data_hora_assinatura: "2026-11-20 15:00:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
      { id_contrato: 6, id_reserva: 6, data_hora_assinatura: "2026-11-28 14:00:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
      { id_contrato: 8, id_reserva: 7, data_hora_assinatura: "2026-12-05 15:20:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
      { id_contrato: 9, id_reserva: 8, data_hora_assinatura: "2026-12-05 16:15:00", condicoes: "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução." },
    ],
    observacao: [
      { id_observacao: 1, id_reserva: 1, data_hora: "2026-10-02 10:15:00", momento: "ATENDIMENTO", texto: "Pedido feito pelo Instagram" },
      { id_observacao: 2, id_reserva: 2, data_hora: "2026-10-18 17:20:00", momento: "DEVOLUCAO", texto: "Voltou 1 bandeja quebrada e faltou 1 vaso; valores informados ao cliente" },
      { id_observacao: 3, id_reserva: 3, data_hora: "2026-10-20 09:40:00", momento: "ATENDIMENTO", texto: "Cliente queria o Kit Jardim, já reservado no período; aceitou o Kit Fundo do Mar" },
      { id_observacao: 4, id_reserva: 5, data_hora: "2026-11-20 15:10:00", momento: "RETIRADA", texto: "Saída conferida pela lista de reserva" },
      { id_observacao: 5, id_reserva: 6, data_hora: "2026-11-30 18:05:00", momento: "DEVOLUCAO", texto: "Duas bandejas voltaram trincadas" },
      { id_observacao: 6, id_reserva: 9, data_hora: "2026-11-28 20:30:00", momento: "ATENDIMENTO", texto: "Pedido pelo WhatsApp; cliente pediu para retirar às 15h" },
    ],
    ocorrencia: [
      { id_ocorrencia: 1, id_reserva: 2, id_peca: 5, quantidade: 1, tipo: "QUEBRADA", valor_informado: 45.0, data_registro: "2026-10-18", resolvida: true, data_resolucao: "2026-10-25", forma_resolucao: "CONSERTADA" },
      { id_ocorrencia: 2, id_reserva: 2, id_peca: 6, quantidade: 1, tipo: "FALTANDO", valor_informado: 60.0, data_registro: "2026-10-18", resolvida: true, data_resolucao: "2026-11-05", forma_resolucao: "REPOSTA" },
      { id_ocorrencia: 3, id_reserva: 4, id_peca: 14, quantidade: 1, tipo: "QUEBRADA", valor_informado: 35.0, data_registro: "2026-11-15", resolvida: false, data_resolucao: null, forma_resolucao: null },
      { id_ocorrencia: 4, id_reserva: 6, id_peca: 5, quantidade: 2, tipo: "QUEBRADA", valor_informado: 90.0, data_registro: "2026-11-30", resolvida: false, data_resolucao: null, forma_resolucao: null },
    ],
  };

  const copia = o => JSON.parse(JSON.stringify(o));
  let db;
  try { db = JSON.parse(localStorage.getItem(CHAVE)) || copia(SEED); } catch { db = copia(SEED); }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch {} };

  const pad = n => String(n).padStart(2, "0");
  const agora = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
  };
  const hoje = () => agora().slice(0, 10);
  const novoId = (tab, campo) => Math.max(0, ...db[tab].map(r => r[campo])) + 1;
  const erro = (status, msg) => Object.assign(new Error(msg), { status });
  const paraIntPositivo = v => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
  const paraIntNaoNegativo = v => {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 ? n : null;
  };
  const dataReal = (a, m, d) => {
    const x = new Date(Date.UTC(a, m - 1, d));
    return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d;
  };
  const paraData = v => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v ?? "").trim());
    return m && dataReal(+m[1], +m[2], +m[3]) ? m[0] : null;
  };
  const paraDataHora = v => {
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(v ?? "").trim());
    if (!m || !dataReal(+m[1], +m[2], +m[3]) || +m[4] > 23 || +m[5] > 59 || +(m[6] || 0) > 59) return null;
    return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6] || "00"}`;
  };
  const cliente = id => db.cliente.find(c => c.id_cliente === id);
  const peca = id => db.peca.find(p => p.id_peca === id);
  const kit = id => db.kit.find(k => k.id_kit === id);

  const digitos = v => String(v || "").replace(/\D/g, "");

  // Maior quantidade da peça comprometida ao mesmo tempo em reservas ativas
  function picoReservado(id_peca) {
    const ativas = db.reserva.filter(r => ["RESERVADA", "RETIRADA"].includes(r.status));
    const qtd = r => db.item_reserva.filter(ir => ir.id_reserva === r.id_reserva && ir.id_peca === id_peca).reduce((s, ir) => s + ir.quantidade, 0);
    let pico = 0;
    for (const r1 of ativas.filter(r => qtd(r) > 0)) {
      const t = ativas.filter(r2 => r2.data_hora_retirada <= r1.data_hora_retirada && r2.data_hora_devolucao > r1.data_hora_retirada)
        .reduce((s, r2) => s + qtd(r2), 0);
      pico = Math.max(pico, t);
    }
    return pico;
  }

  function emOcorrencia(id_peca) {
    return db.ocorrencia.filter(o => o.id_peca === id_peca && !o.resolvida).reduce((s, o) => s + o.quantidade, 0);
  }

  // RN01
  function saldo(inicio, fim) {
    return db.peca.map(p => {
      const reservada = db.item_reserva.filter(ir => ir.id_peca === p.id_peca).filter(ir => {
        const r = db.reserva.find(x => x.id_reserva === ir.id_reserva);
        return ["RESERVADA", "RETIRADA"].includes(r.status) && r.data_hora_retirada < fim && r.data_hora_devolucao > inicio;
      }).reduce((s, ir) => s + ir.quantidade, 0);
      const em = emOcorrencia(p.id_peca);
      return {
        id_peca: p.id_peca,
        descricao: p.descricao,
        estoque: p.quantidade_estoque,
        reservada,
        em_ocorrencia: em,
        livre: p.quantidade_estoque - reservada - em,
      };
    }).sort((a, b) => a.descricao.localeCompare(b.descricao));
  }

  function composicao(id_kit) {
    return db.item_kit.filter(ik => ik.id_kit === id_kit);
  }

  function normalizarPecasKit(pecas) {
    if (!Array.isArray(pecas) || pecas.length === 0) throw erro(400, "Informe o nome e ao menos uma peça.");
    const vistos = new Set();
    const lista = [];
    for (const item of pecas) {
      const id_peca = paraIntPositivo(item?.id_peca);
      const quantidade = paraIntPositivo(item?.quantidade);
      if (!id_peca || !quantidade) throw erro(400, "Cada peça do kit precisa de identificador válido e quantidade maior que zero.");
      if (vistos.has(id_peca)) throw erro(400, "Não repita a mesma peça na composição do kit.");
      if (!peca(id_peca)) throw erro(400, "Peça não encontrada no cadastro.");
      vistos.add(id_peca);
      lista.push({ id_peca, quantidade });
    }
    return lista;
  }

  const rotas = [
    ["GET", /^\/health$/, () => ({ ok: true, database: "demo_localStorage" })],

    ["GET", /^\/resumo$/, () => {
      const cont = {};
      db.reserva.forEach(r => (cont[r.status] = (cont[r.status] || 0) + 1));
      const nome = r => cliente(r.id_cliente).nome;
      return {
        status: Object.entries(cont).map(([status, qtd]) => ({ status, qtd })),
        proximas: db.reserva.filter(r => r.status === "RESERVADA")
          .sort((a, b) => a.data_hora_retirada.localeCompare(b.data_hora_retirada)).slice(0, 5)
          .map(r => ({ id_reserva: r.id_reserva, nome: nome(r), data_hora_retirada: r.data_hora_retirada, status: r.status })),
        devolucoes: db.reserva.filter(r => r.status === "RETIRADA")
          .sort((a, b) => a.data_hora_devolucao.localeCompare(b.data_hora_devolucao)).slice(0, 5)
          .map(r => ({ id_reserva: r.id_reserva, nome: nome(r), data_hora_devolucao: r.data_hora_devolucao })),
        ocorrenciasAbertas: db.ocorrencia.filter(o => !o.resolvida).length,
      };
    }],

    ["GET", /^\/disponibilidade$/, (q) => {
      const inicio = paraDataHora(q.inicio), fim = paraDataHora(q.fim);
      if (!inicio || !fim) throw erro(400, "Informe início e fim do período (data e hora válidas).");
      if (fim <= inicio) throw erro(400, "A devolução precisa ser depois da retirada.");
      const pecas = saldo(inicio, fim);
      const livre = Object.fromEntries(pecas.map(p => [p.id_peca, p]));
      const kits = [...db.kit].sort((a, b) => a.nome.localeCompare(b.nome)).map(k => {
        const faltam = composicao(k.id_kit)
          .filter(c => livre[c.id_peca].livre < c.quantidade)
          .map(c => `${livre[c.id_peca].descricao} (precisa ${c.quantidade}, livre ${livre[c.id_peca].livre})`);
        return { id_kit: k.id_kit, nome: k.nome, faltam, disponivel: faltam.length === 0 };
      });
      return { pecas, kits };
    }],

    ["GET", /^\/clientes$/, () => [...db.cliente].sort((a, b) => a.nome.localeCompare(b.nome))
      .map(c => ({ ...c, reservas: db.reserva.filter(r => r.id_cliente === c.id_cliente).length }))],

    ["POST", /^\/clientes$/, (q, b) => {
      const nome = String(b.nome || "").trim();
      const telefone = String(b.telefone || "").trim();
      const instagram = String(b.instagram || "").trim() || null;
      if (!nome || !telefone) throw erro(400, "Nome e telefone são obrigatórios.");
      if (digitos(telefone).length < 10) throw erro(400, "Informe um telefone válido, com DDD (10 ou 11 dígitos).");
      const dono = db.cliente.find(c => digitos(c.telefone) === digitos(telefone));
      if (dono) throw erro(409, `Já existe cliente com esse telefone (${dono.nome}).`);
      const id = novoId("cliente", "id_cliente");
      db.cliente.push({ id_cliente: id, nome, telefone, instagram });
      return { id_cliente: id };
    }],

    ["PUT", /^\/clientes\/(\d+)$/, (q, b, id) => {
      const alvo = cliente(id);
      if (!alvo) throw erro(404, "Cliente não encontrado.");
      const nome = String(b.nome || "").trim();
      const telefone = String(b.telefone || "").trim();
      const instagram = String(b.instagram || "").trim() || null;
      if (!nome || !telefone) throw erro(400, "Nome e telefone são obrigatórios.");
      if (digitos(telefone).length < 10) throw erro(400, "Informe um telefone válido, com DDD (10 ou 11 dígitos).");
      const dono = db.cliente.find(c => digitos(c.telefone) === digitos(telefone) && c.id_cliente !== id);
      if (dono) throw erro(409, `Já existe cliente com esse telefone (${dono.nome}).`);
      Object.assign(alvo, { nome, telefone, instagram });
      return { ok: true };
    }],

    ["GET", /^\/pecas$/, () => [...db.peca].sort((a, b) => a.descricao.localeCompare(b.descricao))
      .map(p => ({ ...p, em_ocorrencia: emOcorrencia(p.id_peca) }))],

    ["POST", /^\/pecas$/, (q, b) => {
      const descricao = String(b.descricao || "").trim();
      const qtd = paraIntNaoNegativo(b.quantidade_estoque);
      if (!descricao || qtd === null) throw erro(400, "Informe descrição e estoque inteiro (0 ou mais).");
      if (db.peca.some(p => p.descricao.toLowerCase() === descricao.toLowerCase())) throw erro(409, "Já existe peça com essa descrição.");
      const id = novoId("peca", "id_peca");
      db.peca.push({ id_peca: id, descricao, quantidade_estoque: qtd });
      return { id_peca: id };
    }],

    ["PUT", /^\/pecas\/(\d+)$/, (q, b, id) => {
      const alvo = peca(id);
      if (!alvo) throw erro(404, "Peça não encontrada.");
      const descricao = String(b.descricao || "").trim();
      const qtd = paraIntNaoNegativo(b.quantidade_estoque);
      if (!descricao || qtd === null) throw erro(400, "Informe descrição e estoque inteiro (0 ou mais).");
      if (db.peca.some(p => p.descricao.toLowerCase() === descricao.toLowerCase() && p.id_peca !== id)) {
        throw erro(409, "Já existe peça com essa descrição.");
      }
      const pico = picoReservado(id), emOc = emOcorrencia(id), minimo = pico + emOc;
      if (qtd < minimo) {
        throw erro(409, `O estoque não pode ficar abaixo de ${minimo}: há ${pico} em reservas ativas no mesmo período e ${emOc} em ocorrências em aberto.`);
      }
      Object.assign(alvo, { descricao, quantidade_estoque: qtd });
      return { ok: true };
    }],

    ["GET", /^\/kits$/, () => [...db.kit].sort((a, b) => a.nome.localeCompare(b.nome)).map(k => ({
      id_kit: k.id_kit,
      nome: k.nome,
      pecas: composicao(k.id_kit)
        .map(c => ({ id_peca: c.id_peca, descricao: peca(c.id_peca).descricao, quantidade: c.quantidade }))
        .sort((a, b) => a.descricao.localeCompare(b.descricao)),
    }))],

    ["POST", /^\/kits$/, (q, b) => {
      const nome = String(b.nome || "").trim();
      if (!nome) throw erro(400, "Informe o nome e ao menos uma peça.");
      const pecas = normalizarPecasKit(b.pecas);
      if (db.kit.some(k => k.nome.toLowerCase() === nome.toLowerCase())) throw erro(409, "Já existe kit com esse nome.");
      const id = novoId("kit", "id_kit");
      db.kit.push({ id_kit: id, nome });
      pecas.forEach(p => db.item_kit.push({ id_kit: id, id_peca: p.id_peca, quantidade: p.quantidade }));
      return { id_kit: id };
    }],

    ["PUT", /^\/kits\/(\d+)$/, (q, b, id) => {
      const alvo = kit(id);
      if (!alvo) throw erro(404, "Kit não encontrado.");
      const nome = String(b.nome || "").trim();
      if (!nome) throw erro(400, "Informe o nome e ao menos uma peça.");
      const pecas = normalizarPecasKit(b.pecas);
      if (db.kit.some(k => k.nome.toLowerCase() === nome.toLowerCase() && k.id_kit !== id)) {
        throw erro(409, "Já existe kit com esse nome.");
      }
      alvo.nome = nome;
      db.item_kit = db.item_kit.filter(ik => ik.id_kit !== id);
      pecas.forEach(p => db.item_kit.push({ id_kit: id, id_peca: p.id_peca, quantidade: p.quantidade }));
      return { ok: true };
    }],

    ["GET", /^\/reservas$/, (q) => db.reserva
      .filter(r => !q.status || r.status === q.status)
      .filter(r => !q.id_cliente || r.id_cliente === Number(q.id_cliente))
      .filter(r => !q.cliente || cliente(r.id_cliente).nome.toLowerCase().includes(q.cliente.toLowerCase()))
      .filter(r => !q.inicio || r.data_festa >= q.inicio)
      .filter(r => !q.fim || r.data_festa <= q.fim)
      .sort((a, b) => b.data_hora_retirada.localeCompare(a.data_hora_retirada))
      .map(r => {
        const itens = db.item_reserva.filter(ir => ir.id_reserva === r.id_reserva);
        const kits = [...new Set(itens.filter(i => i.id_kit).map(i => kit(i.id_kit)?.nome).filter(Boolean))].join(", ") || null;
        return {
          ...r,
          cliente: cliente(r.id_cliente).nome,
          telefone: cliente(r.id_cliente).telefone,
          kits,
          avulsas: itens.filter(i => !i.id_kit).length,
          total_pecas: itens.reduce((s, i) => s + i.quantidade, 0),
        };
      })],

    ["GET", /^\/reservas\/(\d+)$/, (q, b, id) => {
      const r = db.reserva.find(x => x.id_reserva === id);
      if (!r) throw erro(404, "Reserva não encontrada.");
      const c = cliente(r.id_cliente);
      return {
        reserva: { ...r, cliente: c.nome, telefone: c.telefone },
        itens: db.item_reserva.filter(i => i.id_reserva === id)
          .map(i => ({
            id_peca: i.id_peca,
            descricao: peca(i.id_peca).descricao,
            origem: i.id_kit ? (kit(i.id_kit)?.nome || "Kit") : "Avulsa",
            quantidade: i.quantidade,
          }))
          .sort((a, b) => a.origem.localeCompare(b.origem) || a.descricao.localeCompare(b.descricao)),
        contrato: db.contrato.find(x => x.id_reserva === id) || null,
        observacoes: db.observacao.filter(o => o.id_reserva === id).sort((a, b) => a.data_hora.localeCompare(b.data_hora)),
        ocorrencias: db.ocorrencia.filter(o => o.id_reserva === id).map(o => ({
          ...o,
          valor_informado: Number(o.valor_informado),
          resolvida: Boolean(o.resolvida),
          descricao: peca(o.id_peca).descricao,
        })),
      };
    }],

    ["POST", /^\/reservas$/, (q, b) => {
      const { id_cliente, kits = [], pecas = [], observacao } = b;
      const clienteId = paraIntPositivo(id_cliente);
      if (!clienteId || !b.data_festa || !b.retirada || !b.devolucao) {
        throw erro(400, "Preencha cliente, data da festa, retirada e devolução.");
      }
      const data_festa = paraData(b.data_festa);
      const retirada = paraDataHora(b.retirada);
      const devolucao = paraDataHora(b.devolucao);
      if (!data_festa || !retirada || !devolucao) throw erro(400, "Data ou horário inválido. Use AAAA-MM-DD e HH:MM.");
      if (devolucao <= retirada) throw erro(400, "A devolução precisa ser depois da retirada.");
      if (data_festa < retirada.slice(0, 10) || data_festa > devolucao.slice(0, 10)) {
        throw erro(400, "A data da festa precisa estar entre a retirada e a devolução.");
      }
      if (!cliente(clienteId)) throw erro(404, "Cliente não encontrado.");
      if (data_festa < hoje()) throw erro(400, "A data da festa não pode ser anterior a hoje.");
      if (retirada.slice(0, 10) < hoje()) throw erro(400, "A retirada não pode ser marcada para um dia que já passou.");
      const obsLimpa = observacao ? String(observacao).trim() : "";
      if (obsLimpa.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");

      const itens = [];
      for (const rawKit of kits) {
        const id_kit = paraIntPositivo(rawKit);
        if (!id_kit || !kit(id_kit)) throw erro(404, `Kit nº ${rawKit} não encontrado.`);
        composicao(id_kit).forEach(c => itens.push({ id_peca: c.id_peca, id_kit, quantidade: c.quantidade }));
      }
      for (const p of pecas) {
        const qt = Number(p?.quantidade || 0);
        if (qt === 0) continue;
        const id_peca = paraIntPositivo(p?.id_peca);
        const quantidade = paraIntPositivo(qt);
        if (!id_peca || !quantidade) throw erro(400, "Peça avulsa com identificador ou quantidade inválida.");
        if (!peca(id_peca)) throw erro(404, "Uma ou mais peças selecionadas não foram encontradas.");
        itens.push({ id_peca, id_kit: null, quantidade });
      }
      if (!itens.length) throw erro(400, "Escolha ao menos um kit ou uma peça.");

      const livres = Object.fromEntries(saldo(retirada, devolucao).map(p => [p.id_peca, p]));
      const precisa = {};
      itens.forEach(i => (precisa[i.id_peca] = (precisa[i.id_peca] || 0) + i.quantidade));
      const faltam = Object.entries(precisa)
        .filter(([id, qt]) => livres[id].livre < qt)
        .map(([id, qt]) => `${livres[id].descricao} (precisa ${qt}, livre ${livres[id].livre})`);
      if (faltam.length) throw erro(409, "Itens indisponíveis no período: " + faltam.join("; "));

      const id = novoId("reserva", "id_reserva");
      db.reserva.push({
        id_reserva: id,
        id_cliente: clienteId,
        data_pedido: hoje(),
        data_festa,
        data_hora_retirada: retirada,
        data_hora_devolucao: devolucao,
        status: "RESERVADA",
      });
      itens.forEach(i => db.item_reserva.push({ id_item_reserva: novoId("item_reserva", "id_item_reserva"), id_reserva: id, ...i }));
      if (obsLimpa) {
        db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento: "ATENDIMENTO", texto: obsLimpa });
      }
      return { id_reserva: id };
    }],

    ["POST", /^\/reservas\/(\d+)\/observacoes$/, (q, b, id) => {
      const res = db.reserva.find(x => x.id_reserva === id);
      if (!res) throw erro(404, "Reserva não encontrada.");
      const momento = String(b.momento || "").trim();
      const texto = String(b.texto || "").trim();
      if (!MOMENTOS_VALIDOS.has(momento)) throw erro(400, "Momento inválido.");
      if (momento === "RETIRADA" && res.status === "RESERVADA") throw erro(409, "A retirada ainda não aconteceu; use o momento Atendimento.");
      if (momento === "DEVOLUCAO" && ["RESERVADA", "RETIRADA"].includes(res.status)) throw erro(409, "A devolução ainda não aconteceu; use outro momento.");
      if (!texto) throw erro(400, "Escreva a observação.");
      if (texto.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");
      db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento, texto });
      return { ok: true };
    }],

    ["POST", /^\/reservas\/(\d+)\/retirada$/, (q, b, id) => {
      const r = db.reserva.find(x => x.id_reserva === id);
      if (!r) throw erro(404, "Reserva não encontrada.");
      const condicoes = String(b.condicoes || "").trim();
      if (!condicoes) throw erro(400, "Informe as condições do contrato.");
      if (r.status !== "RESERVADA") throw erro(409, `A reserva está ${r.status} e não pode ser retirada.`);
      const obsLimpa = b.observacao ? String(b.observacao).trim() : "";
      if (obsLimpa.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");
      db.contrato.push({ id_contrato: novoId("contrato", "id_contrato"), id_reserva: id, data_hora_assinatura: agora(), condicoes });
      r.status = "RETIRADA";
      if (obsLimpa) {
        db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento: "RETIRADA", texto: obsLimpa });
      }
      return { ok: true };
    }],

    ["POST", /^\/reservas\/(\d+)\/devolucao$/, (q, b, id) => {
      const r = db.reserva.find(x => x.id_reserva === id);
      if (!r) throw erro(404, "Reserva não encontrada.");
      if (r.status !== "RETIRADA") throw erro(409, `A reserva está ${r.status}; só reservas retiradas podem ser devolvidas.`);
      const ocs = b.ocorrencias || [];
      const obsLimpa = b.observacao ? String(b.observacao).trim() : "";
      if (obsLimpa.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");
      const saiu = {};
      db.item_reserva.filter(i => i.id_reserva === id).forEach(i => (saiu[i.id_peca] = (saiu[i.id_peca] || 0) + i.quantidade));
      const acumulado = {};

      for (const o of ocs) {
        const id_peca = paraIntPositivo(o?.id_peca);
        const quantidade = paraIntPositivo(o?.quantidade);
        const tipo = String(o?.tipo || "");
        const valor = Number(o?.valor);
        if (!id_peca || !quantidade) throw erro(400, "Cada ocorrência precisa de peça válida e quantidade maior que zero.");
        if (!TIPOS_OCORRENCIA.has(tipo)) throw erro(400, "Tipo de ocorrência inválido.");
        if (o?.valor === "" || o?.valor === null || o?.valor === undefined || !Number.isFinite(valor) || valor < 0) {
          throw erro(400, "Informe um valor válido (R$ 0 ou mais) passado ao cliente.");
        }
        acumulado[id_peca] = (acumulado[id_peca] || 0) + quantidade;
        if (!saiu[id_peca] || acumulado[id_peca] > saiu[id_peca]) {
          throw erro(400, "Ocorrência com peça ou quantidade maior do que saiu na lista de reserva.");
        }
      }

      ocs.forEach(o => db.ocorrencia.push({
        id_ocorrencia: novoId("ocorrencia", "id_ocorrencia"),
        id_reserva: id,
        id_peca: Number(o.id_peca),
        quantidade: Number(o.quantidade),
        tipo: o.tipo,
        valor_informado: Number(o.valor),
        data_registro: hoje(),
        forma_resolucao: null,
        resolvida: false,
        data_resolucao: null,
      }));
      r.status = ocs.length ? "DEVOLVIDA_COM_OCORRENCIA" : "DEVOLVIDA";
      if (obsLimpa) {
        db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento: "DEVOLUCAO", texto: obsLimpa });
      }
      return { ok: true, status: r.status };
    }],

    ["GET", /^\/ocorrencias$/, (q) => db.ocorrencia
      .filter(o => q.situacao !== "abertas" || !o.resolvida)
      .filter(o => q.situacao !== "resolvidas" || o.resolvida)
      .map(o => {
        const r = db.reserva.find(x => x.id_reserva === o.id_reserva);
        return {
          ...o,
          valor_informado: Number(o.valor_informado),
          resolvida: Boolean(o.resolvida),
          descricao: peca(o.id_peca).descricao,
          cliente: cliente(r.id_cliente).nome,
        };
      })
      .filter(o => !q.cliente || o.cliente.toLowerCase().includes(q.cliente.toLowerCase()))
      .filter(o => !q.peca || o.descricao.toLowerCase().includes(q.peca.toLowerCase()))
      .sort((a, b) => Number(a.resolvida) - Number(b.resolvida) || b.data_registro.localeCompare(a.data_registro))],

    ["POST", /^\/ocorrencias\/(\d+)\/resolver$/, (q, b, id) => {
      const o = db.ocorrencia.find(x => x.id_ocorrencia === id);
      if (!o) throw erro(404, "Ocorrência não encontrada.");
      const forma = String(b.forma || "").trim();
      if (!FORMAS_RESOLUCAO.has(forma)) throw erro(400, "Informe a forma de resolução: CONSERTADA ou REPOSTA.");
      if (o.resolvida) throw erro(409, "Essa ocorrência já foi encerrada.");
      if (forma === "CONSERTADA" && o.tipo !== "QUEBRADA") {
        throw erro(400, "Só peça quebrada pode ser consertada; peça que faltou precisa ser reposta.");
      }
      o.resolvida = true;
      o.data_resolucao = hoje();
      o.forma_resolucao = forma;
      return { ok: true };
    }],
  ];

  window.demoApi = async function (caminho, opcoes = {}) {
    const metodo = opcoes.method || "GET";
    const [rota, qs] = caminho.split("?");
    const q = Object.fromEntries(new URLSearchParams(qs || ""));
    const corpo = opcoes.body ? JSON.parse(JSON.stringify(opcoes.body)) : {};
    for (const [m, re, fn] of rotas) {
      const achou = m === metodo && rota.match(re);
      if (achou) {
        const r = fn(q, corpo, achou[1] ? Number(achou[1]) : undefined);
        if (metodo !== "GET") salvar();
        return copia(r);
      }
    }
    throw erro(404, "Rota não encontrada: " + caminho);
  };

  window.demoReset = function () {
    db = copia(SEED);
    salvar();
  };
})();
