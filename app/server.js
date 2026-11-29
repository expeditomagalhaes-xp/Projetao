// =====================================================================
// Pegue e Monte · Sistema de controle de reservas
// Back-end em Node.js (Express) + MySQL (mysql2)
// =====================================================================
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

// Ajuste aqui (ou por variáveis de ambiente) os dados do seu MySQL
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "pegue_e_monte",
  dateStrings: true,
  connectionLimit: 5,
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Envolve as rotas para devolver erros como JSON
const rota = fn => (req, res) => fn(req, res).catch(err => {
  console.error(err);
  res.status(err.status || 500).json({ erro: err.status ? err.message : "Erro no servidor: " + err.message });
});
const falha = (status, msg) => Object.assign(new Error(msg), { status });

// ---------------------------------------------------------------------
// Disponibilidade (RN01): estoque - reservado no período - ocorrências abertas
// ---------------------------------------------------------------------
const SQL_SALDO = `
  SELECT p.id_peca, p.descricao, p.quantidade_estoque AS estoque,
         COALESCE((SELECT SUM(ir.quantidade)
                   FROM item_reserva ir JOIN reserva r ON r.id_reserva = ir.id_reserva
                   WHERE ir.id_peca = p.id_peca
                     AND r.status IN ('RESERVADA','RETIRADA')
                     AND r.data_hora_retirada < ? AND r.data_hora_devolucao > ?), 0) AS reservada,
         COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
  FROM peca p LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
  ORDER BY p.descricao`;

async function saldo(conn, inicio, fim) {
  const [rows] = await conn.query(SQL_SALDO, [fim, inicio]);
  return rows.map(r => ({ ...r, reservada: Number(r.reservada), em_ocorrencia: Number(r.em_ocorrencia),
    livre: r.estoque - Number(r.reservada) - Number(r.em_ocorrencia) }));
}

app.get("/api/disponibilidade", rota(async (req, res) => {
  const { inicio, fim } = req.query;
  if (!inicio || !fim) throw falha(400, "Informe início e fim do período.");
  const pecas = await saldo(db, inicio, fim);
  const livre = Object.fromEntries(pecas.map(p => [p.id_peca, p]));
  const [comp] = await db.query(`SELECT k.id_kit, k.nome, ik.id_peca, ik.quantidade
                                 FROM kit k JOIN item_kit ik ON ik.id_kit = k.id_kit ORDER BY k.nome`);
  const kits = {};
  for (const c of comp) {
    kits[c.id_kit] ??= { id_kit: c.id_kit, nome: c.nome, faltam: [] };
    const p = livre[c.id_peca];
    if (p.livre < c.quantidade) kits[c.id_kit].faltam.push(`${p.descricao} (precisa ${c.quantidade}, livre ${p.livre})`);
  }
  res.json({ pecas, kits: Object.values(kits).map(k => ({ ...k, disponivel: k.faltam.length === 0 })) });
}));

// ---------------------------------------------------------------------
// Resumo para a tela inicial
// ---------------------------------------------------------------------
app.get("/api/resumo", rota(async (req, res) => {
  const [status] = await db.query("SELECT status, COUNT(*) AS qtd FROM reserva GROUP BY status");
  const [proximas] = await db.query(`
    SELECT r.id_reserva, c.nome, r.data_hora_retirada, r.status
    FROM reserva r JOIN cliente c ON c.id_cliente = r.id_cliente
    WHERE r.status = 'RESERVADA' ORDER BY r.data_hora_retirada LIMIT 5`);
  const [devolucoes] = await db.query(`
    SELECT r.id_reserva, c.nome, r.data_hora_devolucao
    FROM reserva r JOIN cliente c ON c.id_cliente = r.id_cliente
    WHERE r.status = 'RETIRADA' ORDER BY r.data_hora_devolucao LIMIT 5`);
  const [[abertas]] = await db.query("SELECT COUNT(*) AS qtd FROM ocorrencia WHERE resolvida = FALSE");
  res.json({ status, proximas, devolucoes, ocorrenciasAbertas: abertas.qtd });
}));

// ---------------------------------------------------------------------
// Clientes (RF01)
// ---------------------------------------------------------------------
app.get("/api/clientes", rota(async (req, res) => {
  const [rows] = await db.query(`
    SELECT c.*, COUNT(r.id_reserva) AS reservas
    FROM cliente c LEFT JOIN reserva r ON r.id_cliente = c.id_cliente
    GROUP BY c.id_cliente ORDER BY c.nome`);
  res.json(rows);
}));
app.post("/api/clientes", rota(async (req, res) => {
  const { nome, telefone, instagram } = req.body;
  if (!nome || !telefone) throw falha(400, "Nome e telefone são obrigatórios.");
  try {
    const [r] = await db.query("INSERT INTO cliente (nome, telefone, instagram) VALUES (?, ?, ?)", [nome, telefone, instagram || null]);
    res.status(201).json({ id_cliente: r.insertId });
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe cliente com esse telefone.");
    throw e;
  }
}));
app.put("/api/clientes/:id", rota(async (req, res) => {
  const { nome, telefone, instagram } = req.body;
  if (!nome || !telefone) throw falha(400, "Nome e telefone são obrigatórios.");
  try {
    await db.query("UPDATE cliente SET nome = ?, telefone = ?, instagram = ? WHERE id_cliente = ?",
      [nome, telefone, instagram || null, req.params.id]);
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe cliente com esse telefone.");
    throw e;
  }
  res.json({ ok: true });
}));

// ---------------------------------------------------------------------
// Peças (RF02) e kits (RF03)
// ---------------------------------------------------------------------
app.get("/api/pecas", rota(async (req, res) => {
  const [rows] = await db.query(`
    SELECT p.*, COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
    FROM peca p LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca ORDER BY p.descricao`);
  res.json(rows);
}));
app.post("/api/pecas", rota(async (req, res) => {
  const { descricao, quantidade_estoque } = req.body;
  if (!descricao || !(quantidade_estoque >= 0)) throw falha(400, "Informe descrição e estoque (0 ou mais).");
  try {
    const [r] = await db.query("INSERT INTO peca (descricao, quantidade_estoque) VALUES (?, ?)", [descricao, quantidade_estoque]);
    res.status(201).json({ id_peca: r.insertId });
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe peça com essa descrição.");
    throw e;
  }
}));
app.put("/api/pecas/:id", rota(async (req, res) => {
  const { descricao, quantidade_estoque } = req.body;
  if (!descricao || !(quantidade_estoque >= 0)) throw falha(400, "Informe descrição e estoque (0 ou mais).");
  await db.query("UPDATE peca SET descricao = ?, quantidade_estoque = ? WHERE id_peca = ?", [descricao, quantidade_estoque, req.params.id]);
  res.json({ ok: true });
}));

app.get("/api/kits", rota(async (req, res) => {
  const [rows] = await db.query(`
    SELECT k.id_kit, k.nome, p.id_peca, p.descricao, ik.quantidade
    FROM kit k LEFT JOIN item_kit ik ON ik.id_kit = k.id_kit LEFT JOIN peca p ON p.id_peca = ik.id_peca
    ORDER BY k.nome, p.descricao`);
  const kits = {};
  for (const r of rows) {
    kits[r.id_kit] ??= { id_kit: r.id_kit, nome: r.nome, pecas: [] };
    if (r.id_peca) kits[r.id_kit].pecas.push({ id_peca: r.id_peca, descricao: r.descricao, quantidade: r.quantidade });
  }
  res.json(Object.values(kits));
}));
app.post("/api/kits", rota(async (req, res) => {
  const { nome, pecas } = req.body;
  if (!nome || !pecas?.length) throw falha(400, "Informe o nome e ao menos uma peça.");
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [dup] = await conn.query("SELECT 1 FROM kit WHERE nome = ?", [nome]);
    if (dup.length) throw falha(409, "Já existe kit com esse nome.");
    const [k] = await conn.query("INSERT INTO kit (nome) VALUES (?)", [nome]);
    for (const p of pecas) await conn.query("INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES (?, ?, ?)", [k.insertId, p.id_peca, p.quantidade]);
    await conn.commit();
    res.status(201).json({ id_kit: k.insertId });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

// RF03: alterar kit (nome e composição). RN02: reservas já feitas não mudam,
// porque guardam as peças em item_reserva.
app.put("/api/kits/:id", rota(async (req, res) => {
  const { nome, pecas } = req.body;
  if (!nome || !pecas?.length) throw falha(400, "Informe o nome e ao menos uma peça.");
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("UPDATE kit SET nome = ? WHERE id_kit = ?", [nome, req.params.id]);
    await conn.query("DELETE FROM item_kit WHERE id_kit = ?", [req.params.id]);
    for (const p of pecas) await conn.query("INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES (?, ?, ?)", [req.params.id, p.id_peca, p.quantidade]);
    await conn.commit();
    res.json({ ok: true });
  } catch (e) {
    await conn.rollback();
    if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe kit com esse nome.");
    throw e;
  } finally { conn.release(); }
}));

// ---------------------------------------------------------------------
// Reservas (RF05, RF07, RF08)
// ---------------------------------------------------------------------
app.get("/api/reservas", rota(async (req, res) => {
  const { status, cliente, inicio, fim, id_cliente } = req.query;
  const where = [], args = [];
  if (status) { where.push("r.status = ?"); args.push(status); }
  if (id_cliente) { where.push("r.id_cliente = ?"); args.push(id_cliente); }
  if (cliente) { where.push("c.nome LIKE ?"); args.push(`%${cliente}%`); }
  if (inicio) { where.push("r.data_festa >= ?"); args.push(inicio); }
  if (fim) { where.push("r.data_festa <= ?"); args.push(fim); }
  const [rows] = await db.query(`
    SELECT r.*, c.nome AS cliente, c.telefone,
           (SELECT COALESCE(SUM(ir.quantidade), 0) FROM item_reserva ir WHERE ir.id_reserva = r.id_reserva) AS total_pecas,
           (SELECT GROUP_CONCAT(DISTINCT k.nome SEPARATOR ', ') FROM item_reserva ir JOIN kit k ON k.id_kit = ir.id_kit
            WHERE ir.id_reserva = r.id_reserva) AS kits,
           (SELECT COUNT(*) FROM item_reserva ir WHERE ir.id_reserva = r.id_reserva AND ir.id_kit IS NULL) AS avulsas
    FROM reserva r JOIN cliente c ON c.id_cliente = r.id_cliente
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY r.data_hora_retirada DESC`, args);
  res.json(rows);
}));

app.get("/api/reservas/:id", rota(async (req, res) => {
  const id = req.params.id;
  const [[reserva]] = await db.query(`SELECT r.*, c.nome AS cliente, c.telefone FROM reserva r
                                      JOIN cliente c ON c.id_cliente = r.id_cliente WHERE r.id_reserva = ?`, [id]);
  if (!reserva) throw falha(404, "Reserva não encontrada.");
  const [itens] = await db.query(`SELECT ir.id_peca, p.descricao, COALESCE(k.nome, 'Avulsa') AS origem, ir.quantidade
                                  FROM item_reserva ir JOIN peca p ON p.id_peca = ir.id_peca LEFT JOIN kit k ON k.id_kit = ir.id_kit
                                  WHERE ir.id_reserva = ? ORDER BY origem, p.descricao`, [id]);
  const [[contrato]] = await db.query("SELECT * FROM contrato WHERE id_reserva = ?", [id]);
  const [observacoes] = await db.query("SELECT * FROM observacao WHERE id_reserva = ? ORDER BY data_hora", [id]);
  const [ocorrencias] = await db.query(`SELECT o.*, p.descricao FROM ocorrencia o JOIN peca p ON p.id_peca = o.id_peca
                                        WHERE o.id_reserva = ?`, [id]);
  res.json({ reserva, itens, contrato: contrato || null, observacoes, ocorrencias });
}));

app.post("/api/reservas", rota(async (req, res) => {
  const { id_cliente, data_festa, retirada, devolucao, kits = [], pecas = [], observacao } = req.body;
  if (!id_cliente || !data_festa || !retirada || !devolucao) throw falha(400, "Preencha cliente, data da festa, retirada e devolução.");
  if (devolucao <= retirada) throw falha(400, "A devolução precisa ser depois da retirada.");
  if (!kits.length && !pecas.length) throw falha(400, "Escolha ao menos um kit ou uma peça.");

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // RN02: desmembra os kits nas peças, guardando o kit de origem
    const itens = [];
    for (const id_kit of kits) {
      const [comp] = await conn.query("SELECT id_peca, quantidade FROM item_kit WHERE id_kit = ?", [id_kit]);
      comp.forEach(c => itens.push({ id_peca: c.id_peca, id_kit, quantidade: c.quantidade }));
    }
    pecas.filter(p => p.quantidade > 0).forEach(p => itens.push({ id_peca: Number(p.id_peca), id_kit: null, quantidade: Number(p.quantidade) }));

    // RF04 / RN01: confere a disponibilidade de tudo antes de gravar
    const livres = Object.fromEntries((await saldo(conn, retirada, devolucao)).map(p => [p.id_peca, p]));
    const precisa = {};
    itens.forEach(i => { precisa[i.id_peca] = (precisa[i.id_peca] || 0) + i.quantidade; });
    const faltam = Object.entries(precisa).filter(([id, q]) => livres[id].livre < q)
      .map(([id, q]) => `${livres[id].descricao} (precisa ${q}, livre ${livres[id].livre})`);
    if (faltam.length) throw falha(409, "Itens indisponíveis no período: " + faltam.join("; "));

    const [r] = await conn.query(`INSERT INTO reserva (id_cliente, data_pedido, data_festa, data_hora_retirada, data_hora_devolucao)
                                  VALUES (?, CURDATE(), ?, ?, ?)`, [id_cliente, data_festa, retirada, devolucao]);
    for (const i of itens)
      await conn.query("INSERT INTO item_reserva (id_reserva, id_peca, id_kit, quantidade) VALUES (?, ?, ?, ?)",
        [r.insertId, i.id_peca, i.id_kit, i.quantidade]);
    if (observacao) await conn.query("INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, 'ATENDIMENTO', ?)", [r.insertId, observacao]);
    await conn.commit();
    res.status(201).json({ id_reserva: r.insertId });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

// RF06
app.post("/api/reservas/:id/observacoes", rota(async (req, res) => {
  const { momento, texto } = req.body;
  if (!texto) throw falha(400, "Escreva a observação.");
  await db.query("INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, ?, ?)", [req.params.id, momento, texto]);
  res.status(201).json({ ok: true });
}));

// RF09 + RF10 (RN04): contrato firmado e status RETIRADA
app.post("/api/reservas/:id/retirada", rota(async (req, res) => {
  const { condicoes, observacao } = req.body;
  if (!condicoes) throw falha(400, "Informe as condições do contrato.");
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[r]] = await conn.query("SELECT status FROM reserva WHERE id_reserva = ? FOR UPDATE", [req.params.id]);
    if (!r) throw falha(404, "Reserva não encontrada.");
    if (r.status !== "RESERVADA") throw falha(409, `A reserva está ${r.status} e não pode ser retirada.`);
    await conn.query("INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes) VALUES (?, NOW(), ?)", [req.params.id, condicoes]);
    await conn.query("UPDATE reserva SET status = 'RETIRADA' WHERE id_reserva = ?", [req.params.id]);
    if (observacao) await conn.query("INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, 'RETIRADA', ?)", [req.params.id, observacao]);
    await conn.commit();
    res.json({ ok: true });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

// RF11 + RF12 (RN05): devolução, com ou sem ocorrências
app.post("/api/reservas/:id/devolucao", rota(async (req, res) => {
  const { ocorrencias = [], observacao } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[r]] = await conn.query("SELECT status FROM reserva WHERE id_reserva = ? FOR UPDATE", [req.params.id]);
    if (!r) throw falha(404, "Reserva não encontrada.");
    if (r.status !== "RETIRADA") throw falha(409, `A reserva está ${r.status}; só reservas retiradas podem ser devolvidas.`);
    const [itens] = await conn.query("SELECT id_peca, SUM(quantidade) AS qtd FROM item_reserva WHERE id_reserva = ? GROUP BY id_peca", [req.params.id]);
    const saiu = Object.fromEntries(itens.map(i => [i.id_peca, Number(i.qtd)]));
    for (const o of ocorrencias) {
      if (!saiu[o.id_peca] || o.quantidade > saiu[o.id_peca]) throw falha(400, "Ocorrência com peça ou quantidade que não está na lista de reserva.");
      if (!(o.valor >= 0)) throw falha(400, "Informe o valor passado ao cliente.");
      await conn.query(`INSERT INTO ocorrencia (id_reserva, id_peca, quantidade, tipo, valor_informado, data_registro)
                        VALUES (?, ?, ?, ?, ?, CURDATE())`, [req.params.id, o.id_peca, o.quantidade, o.tipo, o.valor]);
    }
    const novo = ocorrencias.length ? "DEVOLVIDA_COM_OCORRENCIA" : "DEVOLVIDA";
    await conn.query("UPDATE reserva SET status = ? WHERE id_reserva = ?", [novo, req.params.id]);
    if (observacao) await conn.query("INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, 'DEVOLUCAO', ?)", [req.params.id, observacao]);
    await conn.commit();
    res.json({ ok: true, status: novo });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

// ---------------------------------------------------------------------
// Ocorrências (RF13, RF14, RF15)
// ---------------------------------------------------------------------
app.get("/api/ocorrencias", rota(async (req, res) => {
  const { situacao, cliente, peca } = req.query;
  const where = [], args = [];
  if (situacao === "abertas") where.push("o.resolvida = FALSE");
  if (situacao === "resolvidas") where.push("o.resolvida = TRUE");
  if (cliente) { where.push("c.nome LIKE ?"); args.push(`%${cliente}%`); }
  if (peca) { where.push("p.descricao LIKE ?"); args.push(`%${peca}%`); }
  const [rows] = await db.query(`
    SELECT o.*, p.descricao, c.nome AS cliente
    FROM ocorrencia o JOIN peca p ON p.id_peca = o.id_peca
    JOIN reserva r ON r.id_reserva = o.id_reserva JOIN cliente c ON c.id_cliente = r.id_cliente
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY o.resolvida, o.data_registro DESC`, args);
  res.json(rows);
}));

app.post("/api/ocorrencias/:id/resolver", rota(async (req, res) => {
  const { forma } = req.body; // CONSERTADA (RF14) ou REPOSTA (RF15)
  const [[o]] = await db.query("SELECT tipo, resolvida FROM ocorrencia WHERE id_ocorrencia = ?", [req.params.id]);
  if (!o) throw falha(404, "Ocorrência não encontrada.");
  if (o.resolvida) throw falha(409, "Essa ocorrência já foi encerrada.");
  if (forma === "CONSERTADA" && o.tipo !== "QUEBRADA") throw falha(400, "Só peça quebrada pode ser consertada; peça que faltou é reposta.");
  await db.query("UPDATE ocorrencia SET resolvida = TRUE, data_resolucao = CURDATE() WHERE id_ocorrencia = ?", [req.params.id]);
  res.json({ ok: true });
}));

const PORTA = process.env.PORT || 3000;
app.listen(PORTA, () => console.log(`Pegue e Monte rodando em http://localhost:${PORTA}`));
