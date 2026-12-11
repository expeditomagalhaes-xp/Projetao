// =====================================================================
// Pegue e Monte · Sistema de controle de reservas
// Back-end em Node.js puro (node:http + mysql2/promise) — sem frameworks
// =====================================================================
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");

// Carrega app/.env localmente se existir (suporta aspas e comentários inline)
function limparValorEnv(bruto) {
  const s = String(bruto ?? "").trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  const idxHash = s.search(/\s+#/);
  return (idxHash >= 0 ? s.slice(0, idxHash) : s).trim();
}

const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  for (const linha of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = linha.trim();
    if (!t || t.startsWith("#")) continue;
    const m = t.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = limparValorEnv(m[2]);
  }
}

const portaValida = (v, padrao) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? n : padrao;
};

// Ajuste aqui (ou por variáveis de ambiente / app/.env) os dados do seu MySQL
const DB_NAME = process.env.DB_NAME || "pegue_e_monte";
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: portaValida(process.env.DB_PORT, 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD ?? "",
  database: DB_NAME,
  dateStrings: true,
  connectionLimit: 10,
});

const PUBLIC_DIR = path.join(__dirname, "public");
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB
const MAX_VALOR_OCORRENCIA = 99999999.99; // DECIMAL(10,2)
const STATUS_VALIDOS = new Set(["RESERVADA", "RETIRADA", "DEVOLVIDA", "DEVOLVIDA_COM_OCORRENCIA"]);
const MOMENTOS_VALIDOS = new Set(["ATENDIMENTO", "RETIRADA", "DEVOLUCAO"]);
const TIPOS_OCORRENCIA = new Set(["QUEBRADA", "FALTANDO"]);
const FORMAS_RESOLUCAO = new Set(["CONSERTADA", "REPOSTA"]);
const TIPOS_CLIENTE = new Set(["PF", "PJ"]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

// ---------------------------------------------------------------------
// Utilitários HTTP e validação (Node.js puro)
// ---------------------------------------------------------------------
const falha = (status, msg) => Object.assign(new Error(msg), { status });

const paraIntPositivo = v => {
  if (v === "" || v === null || v === undefined || typeof v === "boolean") return null;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const paraIntNaoNegativo = v => {
  if (v === "" || v === null || v === undefined || typeof v === "boolean") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

function paraValorMonetario(v) {
  if (v === "" || v === null || v === undefined || typeof v === "boolean") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > MAX_VALOR_OCORRENCIA) return null;
  const centavos = Math.round(n * 100);
  if (Math.abs(n * 100 - centavos) > 1e-6) return null;
  return centavos / 100;
}

// Datas chegam como texto; normaliza para o formato do MySQL e recusa datas inexistentes
function dataReal(ano, mes, dia) {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

function paraData(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v ?? "").trim());
  if (!m || !dataReal(+m[1], +m[2], +m[3])) return null;
  return m[0];
}

function paraDataHora(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(v ?? "").trim());
  if (!m || !dataReal(+m[1], +m[2], +m[3]) || +m[4] > 23 || +m[5] > 59 || +(m[6] || 0) > 59) return null;
  return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6] || "00"}`;
}

// Normaliza dígitos de telefone BR (remove +55 se vier colado do WhatsApp com 12/13 dígitos)
const digitosBr = v => {
  const s = String(v || "").trim();
  const d = s.replace(/\D/g, "");
  if ((s.startsWith("+55") || d.startsWith("55")) && (d.length === 12 || d.length === 13)) {
    return d.slice(2);
  }
  return d;
};

const formatarTelefoneBr = d =>
  d.length === 11
    ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    : d.length === 10
      ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
      : d;

const formatarCpf = d => `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
const formatarCnpj = d => `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`;

function validarDadosCliente(body) {
  const tipo_cliente = String(body?.tipo_cliente || "PF").trim().toUpperCase();
  if (!TIPOS_CLIENTE.has(tipo_cliente)) {
    throw falha(400, "Tipo de cliente inválido. Use PF ou PJ.");
  }
  const nome = String(body?.nome || "").trim();
  const telBruto = String(body?.telefone || "").trim();
  const instagram = String(body?.instagram || "").trim() || null;
  if (!nome || !telBruto) throw falha(400, "Nome e telefone são obrigatórios.");
  if (nome.length > 100) throw falha(400, "O nome pode ter no máximo 100 caracteres.");
  if (instagram && instagram.length > 60) throw falha(400, "O Instagram pode ter no máximo 60 caracteres.");
  const dig = digitosBr(telBruto);
  if (dig.length < 10 || dig.length > 11) {
    throw falha(400, "Informe um telefone válido, com DDD (10 ou 11 dígitos).");
  }
  const telefone = telBruto.length <= 20 && !telBruto.startsWith("+55") ? telBruto : formatarTelefoneBr(dig);
  if (telefone.length > 20) throw falha(400, "O telefone pode ter no máximo 20 caracteres.");

  if (tipo_cliente === "PF") {
    const cpfDig = String(body?.cpf || "").replace(/\D/g, "");
    if (cpfDig.length !== 11) {
      throw falha(400, "Informe um CPF válido com 11 dígitos.");
    }
    const cpf = formatarCpf(cpfDig);
    let data_nascimento = null;
    if (body?.data_nascimento !== undefined && body?.data_nascimento !== null && String(body.data_nascimento).trim() !== "") {
      data_nascimento = paraData(body.data_nascimento);
      if (!data_nascimento || data_nascimento < "1900-01-01") {
        throw falha(400, "Informe uma data de nascimento válida (AAAA-MM-DD, a partir de 1900).");
      }
    }
    return {
      tipo_cliente,
      nome,
      telefone,
      instagram,
      dig,
      documento: cpf,
      cpf,
      data_nascimento,
      cnpj: null,
      razao_social: null,
      nome_responsavel: null,
    };
  }

  const cnpjDig = String(body?.cnpj || "").replace(/\D/g, "");
  if (cnpjDig.length !== 14) {
    throw falha(400, "Informe um CNPJ válido com 14 dígitos.");
  }
  const cnpj = formatarCnpj(cnpjDig);
  const razao_social = String(body?.razao_social || "").trim();
  const nome_responsavel = String(body?.nome_responsavel || "").trim();
  if (!razao_social) throw falha(400, "A razão social é obrigatória para Pessoa Jurídica.");
  if (razao_social.length > 120) throw falha(400, "A razão social pode ter no máximo 120 caracteres.");
  if (!nome_responsavel) throw falha(400, "O nome do responsável é obrigatório para Pessoa Jurídica.");
  if (nome_responsavel.length > 100) throw falha(400, "O nome do responsável pode ter no máximo 100 caracteres.");

  return {
    tipo_cliente,
    nome,
    telefone,
    instagram,
    dig,
    documento: cnpj,
    cpf: null,
    data_nascimento: null,
    cnpj,
    razao_social,
    nome_responsavel,
  };
}

function extrairNumeroBusca(texto) {
  const limpo = String(texto || "").trim();
  const m = /^(?:n[º°o]?\s*|#\s*)?0*(\d+)$/i.exec(limpo);
  return m ? Number(m[1]) : null;
}

function aplicarCors(req, res) {
  const origemReq = req.headers.origin;
  const permitidas = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map(s => s.trim()).filter(Boolean)
    : null;

  if (permitidas) {
    if (origemReq && permitidas.includes(origemReq)) {
      res.setHeader("Access-Control-Allow-Origin", origemReq);
      res.setHeader("Vary", "Origin");
    }
  } else if (origemReq && (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origemReq) || origemReq === "null")) {
    res.setHeader("Access-Control-Allow-Origin", origemReq);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, PUT, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function enviarJson(res, status, dados, omitirCorpo = false, cabecalhosExtras = {}) {
  const payload = JSON.stringify(dados);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...cabecalhosExtras,
  });
  res.end(omitirCorpo ? undefined : payload);
}

function lerJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(falha(413, "Corpo da requisição excedeu o limite permitido."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        const texto = Buffer.concat(chunks).toString("utf8").trim();
        const dados = texto ? JSON.parse(texto) : {};
        if (dados === null || typeof dados !== "object" || Array.isArray(dados)) {
          return reject(falha(400, "O corpo da requisição precisa ser um objeto JSON."));
        }
        resolve(dados);
      } catch {
        reject(falha(400, "JSON inválido no corpo da requisição."));
      }
    });
    req.on("error", err => reject(err));
  });
}

function servirArquivoEstatico(pathname, res, isHead = false) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(isHead ? undefined : "Caminho inválido.");
    return;
  }

  const relativo = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const caminhoAbsoluto = path.resolve(PUBLIC_DIR, relativo);

  // Proteção contra path traversal fora de app/public
  const prefixoPublic = PUBLIC_DIR.endsWith(path.sep) ? PUBLIC_DIR : PUBLIC_DIR + path.sep;
  if (
    caminhoAbsoluto.toLowerCase() !== PUBLIC_DIR.toLowerCase() &&
    !caminhoAbsoluto.toLowerCase().startsWith(prefixoPublic.toLowerCase())
  ) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(isHead ? undefined : "Acesso negado.");
    return;
  }

  fs.stat(caminhoAbsoluto, (err, stat) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(isHead ? undefined : "Arquivo não encontrado.");
      return;
    }
    const alvo = stat.isDirectory() ? path.join(caminhoAbsoluto, "index.html") : caminhoAbsoluto;
    if (isHead) {
      fs.stat(alvo, (stErr, alvoStat) => {
        if (stErr) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          res.end();
          return;
        }
        const ext = path.extname(alvo).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Content-Length": alvoStat.size,
          "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=300",
        });
        res.end();
      });
      return;
    }
    fs.readFile(alvo, (readErr, conteudo) => {
      if (readErr) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Arquivo não encontrado.");
        return;
      }
      const ext = path.extname(alvo).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Content-Length": conteudo.length,
        "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=300",
      });
      res.end(conteudo);
    });
  });
}

function traduzirErroSql(err) {
  if (err.status) return err;
  if (err.code === "ER_DUP_ENTRY") return falha(409, "Já existe um registro com esses dados.");
  if (err.code === "ER_CHECK_CONSTRAINT_VIOLATED") return falha(400, "Os dados informados violam uma regra de validação.");
  if (err.code === "ER_NO_REFERENCED_ROW_2" || err.code === "ER_NO_REFERENCED_ROW") {
    return falha(400, "Registro relacionado não encontrado.");
  }
  if (err.code === "ER_ROW_IS_REFERENCED_2" || err.code === "ER_ROW_IS_REFERENCED") {
    return falha(409, "Este registro possui vínculo histórico e não pode ser removido.");
  }
  if (err.code === "ER_DATA_TOO_LONG") return falha(400, "Um dos campos excedeu o tamanho máximo permitido.");
  if (err.code === "ER_WARN_DATA_OUT_OF_RANGE") {
    return falha(400, "Um dos valores numéricos excedeu o limite permitido.");
  }
  if (err.code === "ER_TRUNCATED_WRONG_VALUE" || err.code === "ER_WRONG_VALUE") {
    return falha(400, "Um dos valores informados está em formato inválido.");
  }
  if (err.code === "ER_LOCK_DEADLOCK" || err.code === "ER_LOCK_WAIT_TIMEOUT") {
    return falha(503, "Outra operação está atualizando os mesmos itens no momento. Tente novamente.");
  }
  if (["ECONNREFUSED", "ER_ACCESS_DENIED_ERROR", "ER_ACCESS_DENIED_NO_PASSWORD_ERROR", "ER_BAD_DB_ERROR"].includes(err.code)) {
    return falha(503, "Não foi possível conectar ao banco de dados MySQL.");
  }
  return err;
}

async function telefoneEmUso(conn, dig, ignorarId = 0) {
  const [rows] = await conn.query(
    `SELECT nome, telefone FROM cliente WHERE id_cliente <> ?`,
    [ignorarId]
  );
  const conflito = rows.find(r => digitosBr(r.telefone) === dig);
  return conflito?.nome || null;
}

async function documentoEmUso(conn, tipo_cliente, documento, ignorarId = 0) {
  if (tipo_cliente === "PF") {
    const [[row]] = await conn.query(
      `SELECT c.nome FROM cliente_pf pf JOIN cliente c ON c.id_cliente = pf.id_cliente
       WHERE pf.cpf = ? AND pf.id_cliente <> ?`,
      [documento, ignorarId]
    );
    return row?.nome || null;
  }
  const [[row]] = await conn.query(
    `SELECT c.nome FROM cliente_pj pj JOIN cliente c ON c.id_cliente = pj.id_cliente
     WHERE pj.cnpj = ? AND pj.id_cliente <> ?`,
    [documento, ignorarId]
  );
  return row?.nome || null;
}

// Maior quantidade da peça comprometida ao mesmo tempo em reservas ativas.
async function picoReservado(conn, id_peca) {
  const [[r]] = await conn.query(`
    SELECT COALESCE(MAX(t.total), 0) AS pico FROM (
      SELECT r1.id_reserva, SUM(ir2.quantidade) AS total
      FROM reserva r1
      JOIN reserva r2 ON r2.status IN ('RESERVADA','RETIRADA')
                     AND r2.data_hora_retirada <= r1.data_hora_retirada
                     AND r2.data_hora_devolucao > r1.data_hora_retirada
      JOIN item_reserva ir2 ON ir2.id_reserva = r2.id_reserva AND ir2.id_peca = ?
      WHERE r1.status IN ('RESERVADA','RETIRADA')
        AND EXISTS (SELECT 1 FROM item_reserva ir1 WHERE ir1.id_reserva = r1.id_reserva AND ir1.id_peca = ?)
      GROUP BY r1.id_reserva
    ) AS t`, [id_peca, id_peca]);
  return Number(r.pico);
}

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
  return rows.map(r => {
    const estoque = Number(r.estoque);
    const reservada = Number(r.reservada);
    const em_ocorrencia = Number(r.em_ocorrencia);
    return {
      id_peca: Number(r.id_peca),
      descricao: r.descricao,
      estoque,
      reservada,
      em_ocorrencia,
      livre: estoque - reservada - em_ocorrencia,
    };
  });
}

// Identifica reservas RESERVADA cujo saldo de alguma peça ficou comprometido (< 0)
// porque outra festa devolveu peça quebrada/faltando após o agendamento (RN01)
async function detectarReservasComprometidas(conn, filtroPecas = null) {
  const [ativas] = await conn.query(`
    SELECT r.id_reserva, r.data_festa, r.data_hora_retirada, r.data_hora_devolucao, r.status,
           c.nome AS cliente, c.telefone
    FROM reserva r JOIN cliente c ON c.id_cliente = r.id_cliente
    WHERE r.status IN ('RESERVADA','RETIRADA')
    ORDER BY r.data_hora_retirada`);
  if (!ativas.length) return [];

  const idsAtivas = ativas.map(a => Number(a.id_reserva));
  const [itens] = await conn.query(`
    SELECT ir.id_reserva, ir.id_peca, SUM(ir.quantidade) AS qtd, p.descricao, p.quantidade_estoque AS estoque,
           COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
    FROM item_reserva ir
    JOIN peca p ON p.id_peca = ir.id_peca
    LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
    WHERE ir.id_reserva IN (?)
    GROUP BY ir.id_reserva, ir.id_peca, p.descricao, p.quantidade_estoque, v.qtd_em_ocorrencia`, [idsAtivas]);

  const porReserva = {};
  for (const it of itens) {
    (porReserva[it.id_reserva] ??= []).push({
      id_peca: Number(it.id_peca),
      qtd: Number(it.qtd),
      descricao: it.descricao,
      estoque: Number(it.estoque),
      em_ocorrencia: Number(it.em_ocorrencia),
    });
  }

  const filtroSet = filtroPecas?.length ? new Set(filtroPecas.map(Number)) : null;
  const conflitos = [];

  for (const r of ativas) {
    if (r.status !== "RESERVADA") continue;
    const meusItens = porReserva[r.id_reserva] || [];
    const sobrepostas = ativas.filter(o =>
      o.data_hora_retirada < r.data_hora_devolucao && o.data_hora_devolucao > r.data_hora_retirada
    );
    const instantes = [...new Set(sobrepostas.map(o =>
      o.data_hora_retirada < r.data_hora_retirada ? r.data_hora_retirada : o.data_hora_retirada
    ))];

    const pecasEmRisco = [];
    for (const item of meusItens) {
      if (filtroSet && !filtroSet.has(item.id_peca)) continue;
      let pico = 0;
      for (const inst of instantes) {
        const soma = sobrepostas
          .filter(o => o.data_hora_retirada <= inst && o.data_hora_devolucao > inst)
          .reduce((acc, o) => {
            const achou = (porReserva[o.id_reserva] || []).find(x => x.id_peca === item.id_peca);
            return acc + (achou ? achou.qtd : 0);
          }, 0);
        if (soma > pico) pico = soma;
      }
      const faltamUnidades = pico + item.em_ocorrencia - item.estoque;
      if (faltamUnidades > 0) {
        pecasEmRisco.push({
          id_peca: item.id_peca,
          descricao: item.descricao,
          faltam: faltamUnidades,
          em_ocorrencia: item.em_ocorrencia,
        });
      }
    }
    if (pecasEmRisco.length) {
      conflitos.push({
        id_reserva: Number(r.id_reserva),
        cliente: r.cliente,
        telefone: r.telefone,
        data_festa: r.data_festa,
        data_hora_retirada: r.data_hora_retirada,
        pecas: pecasEmRisco,
      });
    }
  }
  return conflitos;
}

function normalizarPecasKit(pecas) {
  if (!Array.isArray(pecas) || pecas.length === 0) {
    throw falha(400, "Informe o nome e ao menos uma peça.");
  }
  const vistos = new Set();
  const lista = [];
  for (const item of pecas) {
    const id_peca = paraIntPositivo(item?.id_peca);
    const quantidade = paraIntPositivo(item?.quantidade);
    if (!id_peca || !quantidade) {
      throw falha(400, "Cada peça do kit precisa de identificador válido e quantidade maior que zero.");
    }
    if (vistos.has(id_peca)) {
      throw falha(400, "Não repita a mesma peça na composição do kit.");
    }
    vistos.add(id_peca);
    lista.push({ id_peca, quantidade });
  }
  return lista;
}

async function validarEstoquePecasKit(conn, pecas) {
  const ids = pecas.map(p => p.id_peca);
  const [rows] = await conn.query(
    "SELECT id_peca, descricao, quantidade_estoque FROM peca WHERE id_peca IN (?)",
    [ids]
  );
  if (rows.length !== ids.length) {
    throw falha(400, "Peça não encontrada no cadastro.");
  }
  const mapa = Object.fromEntries(rows.map(r => [Number(r.id_peca), r]));
  const avisos = [];
  for (const p of pecas) {
    const est = Number(mapa[p.id_peca].quantidade_estoque);
    if (p.quantidade > est) {
      avisos.push(`${mapa[p.id_peca].descricao} pede ${p.quantidade}× no kit, mas o estoque total atual é ${est}×.`);
    }
  }
  return avisos;
}

// ---------------------------------------------------------------------
// Tabela de rotas REST (Node.js puro)
// ---------------------------------------------------------------------
const rotas = [
  // Health check
  ["GET", /^\/api\/health$/, async () => {
    await db.query("SELECT 1");
    return { status: 200, data: { ok: true, database: DB_NAME } };
  }],

  // Disponibilidade (RF04 / RN01)
  ["GET", /^\/api\/disponibilidade$/, async ({ query }) => {
    const inicio = paraDataHora(query.inicio);
    const fim = paraDataHora(query.fim);
    if (!inicio || !fim) throw falha(400, "Informe início e fim do período (data e hora válidas).");
    if (fim <= inicio) throw falha(400, "A devolução precisa ser depois da retirada.");
    const pecas = await saldo(db, inicio, fim);
    const livre = Object.fromEntries(pecas.map(p => [p.id_peca, p]));
    const [comp] = await db.query(`
      SELECT k.id_kit, k.nome, ik.id_peca, ik.quantidade
      FROM kit k LEFT JOIN item_kit ik ON ik.id_kit = k.id_kit
      ORDER BY k.nome, ik.id_peca`);
    const kits = {};
    for (const c of comp) {
      kits[c.id_kit] ??= { id_kit: Number(c.id_kit), nome: c.nome, faltam: [] };
      if (c.id_peca) {
        const p = livre[c.id_peca];
        const qtd = Number(c.quantidade);
        if (p && p.livre < qtd) {
          kits[c.id_kit].faltam.push(`${p.descricao} (precisa ${qtd}, livre ${Math.max(0, p.livre)})`);
        }
      }
    }
    return {
      status: 200,
      data: {
        pecas,
        kits: Object.values(kits).map(k => ({ ...k, disponivel: k.faltam.length === 0 })),
      },
    };
  }],

  // Resumo para a tela inicial
  ["GET", /^\/api\/resumo$/, async () => {
    const [statusRows] = await db.query("SELECT status, COUNT(*) AS qtd FROM reserva GROUP BY status");
    const [proximas] = await db.query(`
      SELECT r.id_reserva, c.nome, r.data_hora_retirada, r.status
      FROM reserva r JOIN cliente c ON c.id_cliente = r.id_cliente
      WHERE r.status = 'RESERVADA' ORDER BY r.data_hora_retirada LIMIT 5`);
    const [devolucoes] = await db.query(`
      SELECT r.id_reserva, c.nome, r.data_hora_devolucao
      FROM reserva r JOIN cliente c ON c.id_cliente = r.id_cliente
      WHERE r.status = 'RETIRADA' ORDER BY r.data_hora_devolucao LIMIT 5`);
    const [[abertas]] = await db.query("SELECT COUNT(*) AS qtd FROM ocorrencia WHERE resolvida = FALSE");
    const alertasConflito = await detectarReservasComprometidas(db);
    return {
      status: 200,
      data: {
        status: statusRows.map(s => ({ status: s.status, qtd: Number(s.qtd) })),
        proximas: proximas.map(p => ({ ...p, id_reserva: Number(p.id_reserva) })),
        devolucoes: devolucoes.map(d => ({ ...d, id_reserva: Number(d.id_reserva) })),
        ocorrenciasAbertas: Number(abertas.qtd),
        alertasConflito,
      },
    };
  }],

  // Clientes (RF01 + Especialização cliente_pf / cliente_pj via vw_cliente_completo)
  ["GET", /^\/api\/clientes$/, async () => {
    const [rows] = await db.query(`
      SELECT vc.*, COUNT(r.id_reserva) AS reservas
      FROM vw_cliente_completo vc
      LEFT JOIN reserva r ON r.id_cliente = vc.id_cliente
      GROUP BY vc.id_cliente, vc.tipo_cliente, vc.nome, vc.telefone, vc.instagram,
               vc.documento, vc.cpf, vc.data_nascimento, vc.cnpj, vc.razao_social, vc.nome_responsavel
      ORDER BY vc.nome`);
    return {
      status: 200,
      data: rows.map(c => ({
        ...c,
        id_cliente: Number(c.id_cliente),
        reservas: Number(c.reservas),
      })),
    };
  }],

  ["POST", /^\/api\/clientes$/, async ({ body }) => {
    const dados = validarDadosCliente(body);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query("SELECT id_cliente FROM cliente FOR UPDATE");
      const dono = await telefoneEmUso(conn, dados.dig);
      if (dono) throw falha(409, `Já existe cliente com esse telefone (${dono}).`);
      const donoDoc = await documentoEmUso(conn, dados.tipo_cliente, dados.documento);
      if (donoDoc) {
        throw falha(409, `Já existe cliente com esse ${dados.tipo_cliente === "PF" ? "CPF" : "CNPJ"} (${donoDoc}).`);
      }
      const [r] = await conn.query(
        "INSERT INTO cliente (tipo_cliente, nome, telefone, instagram) VALUES (?, ?, ?, ?)",
        [dados.tipo_cliente, dados.nome, dados.telefone, dados.instagram]
      );
      const id = Number(r.insertId);
      if (dados.tipo_cliente === "PF") {
        await conn.query(
          "INSERT INTO cliente_pf (id_cliente, cpf, data_nascimento) VALUES (?, ?, ?)",
          [id, dados.cpf, dados.data_nascimento]
        );
      } else {
        await conn.query(
          "INSERT INTO cliente_pj (id_cliente, cnpj, razao_social, nome_responsavel) VALUES (?, ?, ?, ?)",
          [id, dados.cnpj, dados.razao_social, dados.nome_responsavel]
        );
      }
      await conn.commit();
      return {
        status: 201,
        data: {
          id_cliente: id,
          tipo_cliente: dados.tipo_cliente,
          telefone: dados.telefone,
          documento: dados.documento,
          cpf: dados.cpf,
          data_nascimento: dados.data_nascimento,
          cnpj: dados.cnpj,
          razao_social: dados.razao_social,
          nome_responsavel: dados.nome_responsavel,
        },
      };
    } catch (e) {
      await conn.rollback();
      if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe cliente com esse telefone ou documento.");
      throw e;
    } finally {
      conn.release();
    }
  }],

  ["PUT", /^\/api\/clientes\/([^/]+)$/, async ({ params, body }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Identificador de cliente inválido.");
    const dados = validarDadosCliente(body);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [[existe]] = await conn.query("SELECT id_cliente FROM cliente WHERE id_cliente = ? FOR UPDATE", [id]);
      if (!existe) throw falha(404, "Cliente não encontrado.");
      const dono = await telefoneEmUso(conn, dados.dig, id);
      if (dono) throw falha(409, `Já existe cliente com esse telefone (${dono}).`);
      const donoDoc = await documentoEmUso(conn, dados.tipo_cliente, dados.documento, id);
      if (donoDoc) {
        throw falha(409, `Já existe cliente com esse ${dados.tipo_cliente === "PF" ? "CPF" : "CNPJ"} (${donoDoc}).`);
      }
      await conn.query(
        "UPDATE cliente SET tipo_cliente = ?, nome = ?, telefone = ?, instagram = ? WHERE id_cliente = ?",
        [dados.tipo_cliente, dados.nome, dados.telefone, dados.instagram, id]
      );
      if (dados.tipo_cliente === "PF") {
        await conn.query("DELETE FROM cliente_pj WHERE id_cliente = ?", [id]);
        await conn.query(
          `INSERT INTO cliente_pf (id_cliente, cpf, data_nascimento) VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE cpf = VALUES(cpf), data_nascimento = VALUES(data_nascimento)`,
          [id, dados.cpf, dados.data_nascimento]
        );
      } else {
        await conn.query("DELETE FROM cliente_pf WHERE id_cliente = ?", [id]);
        await conn.query(
          `INSERT INTO cliente_pj (id_cliente, cnpj, razao_social, nome_responsavel) VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE cnpj = VALUES(cnpj), razao_social = VALUES(razao_social), nome_responsavel = VALUES(nome_responsavel)`,
          [id, dados.cnpj, dados.razao_social, dados.nome_responsavel]
        );
      }
      await conn.commit();
      return {
        status: 200,
        data: {
          ok: true,
          tipo_cliente: dados.tipo_cliente,
          telefone: dados.telefone,
          documento: dados.documento,
          cpf: dados.cpf,
          data_nascimento: dados.data_nascimento,
          cnpj: dados.cnpj,
          razao_social: dados.razao_social,
          nome_responsavel: dados.nome_responsavel,
        },
      };
    } catch (e) {
      await conn.rollback();
      if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe cliente com esse telefone ou documento.");
      throw e;
    } finally {
      conn.release();
    }
  }],

  // Peças (RF02)
  ["GET", /^\/api\/pecas$/, async () => {
    const [rows] = await db.query(`
      SELECT p.*, COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
      FROM peca p LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca ORDER BY p.descricao`);
    return {
      status: 200,
      data: rows.map(p => ({
        ...p,
        id_peca: Number(p.id_peca),
        quantidade_estoque: Number(p.quantidade_estoque),
        em_ocorrencia: Number(p.em_ocorrencia),
      })),
    };
  }],

  ["POST", /^\/api\/pecas$/, async ({ body }) => {
    const descricao = String(body.descricao || "").trim();
    const qtd = paraIntNaoNegativo(body.quantidade_estoque);
    if (!descricao || qtd === null) throw falha(400, "Informe descrição e estoque inteiro (0 ou mais).");
    if (descricao.length > 150) throw falha(400, "A descrição da peça pode ter no máximo 150 caracteres.");
    try {
      const [r] = await db.query(
        "INSERT INTO peca (descricao, quantidade_estoque) VALUES (?, ?)",
        [descricao, qtd]
      );
      return { status: 201, data: { id_peca: Number(r.insertId) } };
    } catch (e) {
      if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe peça com essa descrição.");
      throw e;
    }
  }],

  ["PUT", /^\/api\/pecas\/([^/]+)$/, async ({ params, body }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Identificador de peça inválido.");
    const descricao = String(body.descricao || "").trim();
    const qtd = paraIntNaoNegativo(body.quantidade_estoque);
    if (!descricao || qtd === null) throw falha(400, "Informe descrição e estoque inteiro (0 ou mais).");
    if (descricao.length > 150) throw falha(400, "A descrição da peça pode ter no máximo 150 caracteres.");

    const conn = await db.getConnection();
    try {
      await conn.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
      await conn.beginTransaction();
      const [[existe]] = await conn.query("SELECT id_peca FROM peca WHERE id_peca = ? FOR UPDATE", [id]);
      if (!existe) throw falha(404, "Peça não encontrada.");

      // RN01: estoque não pode ficar abaixo do pico reservado + ocorrências em aberto
      const pico = await picoReservado(conn, id);
      const [[oc]] = await conn.query(
        "SELECT COALESCE(SUM(quantidade), 0) AS q FROM ocorrencia WHERE id_peca = ? AND resolvida = FALSE",
        [id]
      );
      const minimo = pico + Number(oc.q);
      if (qtd < minimo) {
        throw falha(409, `O estoque não pode ficar abaixo de ${minimo}: há ${pico} em reservas ativas no mesmo período e ${Number(oc.q)} em ocorrências em aberto.`);
      }

      await conn.query(
        "UPDATE peca SET descricao = ?, quantidade_estoque = ? WHERE id_peca = ?",
        [descricao, qtd, id]
      );
      const [kitsAfetados] = await conn.query(
        `SELECT k.nome, ik.quantidade FROM item_kit ik JOIN kit k ON k.id_kit = ik.id_kit
         WHERE ik.id_peca = ? AND ik.quantidade > ? ORDER BY k.nome`,
        [id, qtd]
      );
      await conn.commit();
      return {
        status: 200,
        data: {
          ok: true,
          avisos: kitsAfetados.map(k => `${k.nome} precisa de ${k.quantidade}× desta peça (estoque atual: ${qtd}×).`),
        },
      };
    } catch (e) {
      await conn.rollback();
      if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe peça com essa descrição.");
      throw e;
    } finally {
      conn.release();
    }
  }],

  // Kits (RF03 / RN02)
  ["GET", /^\/api\/kits$/, async () => {
    const [rows] = await db.query(`
      SELECT k.id_kit, k.nome, p.id_peca, p.descricao, p.quantidade_estoque, ik.quantidade
      FROM kit k LEFT JOIN item_kit ik ON ik.id_kit = k.id_kit LEFT JOIN peca p ON p.id_peca = ik.id_peca
      ORDER BY k.nome, p.descricao`);
    const kits = {};
    for (const r of rows) {
      kits[r.id_kit] ??= { id_kit: Number(r.id_kit), nome: r.nome, pecas: [] };
      if (r.id_peca) {
        kits[r.id_kit].pecas.push({
          id_peca: Number(r.id_peca),
          descricao: r.descricao,
          quantidade: Number(r.quantidade),
          estoque: Number(r.quantidade_estoque),
        });
      }
    }
    return { status: 200, data: Object.values(kits) };
  }],

  ["POST", /^\/api\/kits$/, async ({ body }) => {
    const nome = String(body.nome || "").trim();
    if (!nome) throw falha(400, "Informe o nome e ao menos uma peça.");
    if (nome.length > 80) throw falha(400, "O nome do kit pode ter no máximo 80 caracteres.");
    const pecas = normalizarPecasKit(body.pecas);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [dup] = await conn.query("SELECT 1 FROM kit WHERE nome = ?", [nome]);
      if (dup.length) throw falha(409, "Já existe kit com esse nome.");
      const avisos = await validarEstoquePecasKit(conn, pecas);
      const [k] = await conn.query("INSERT INTO kit (nome) VALUES (?)", [nome]);
      for (const p of pecas) {
        await conn.query(
          "INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES (?, ?, ?)",
          [k.insertId, p.id_peca, p.quantidade]
        );
      }
      await conn.commit();
      return { status: 201, data: { id_kit: Number(k.insertId), avisos } };
    } catch (e) {
      await conn.rollback();
      if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe kit com esse nome.");
      throw e;
    } finally {
      conn.release();
    }
  }],

  // RF03: alterar kit (nome e composição). RN02: reservas já feitas não mudam,
  // porque guardam o snapshot das peças em item_reserva.
  ["PUT", /^\/api\/kits\/([^/]+)$/, async ({ params, body }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Identificador de kit inválido.");
    const nome = String(body.nome || "").trim();
    if (!nome) throw falha(400, "Informe o nome e ao menos uma peça.");
    if (nome.length > 80) throw falha(400, "O nome do kit pode ter no máximo 80 caracteres.");
    const pecas = normalizarPecasKit(body.pecas);
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [[existe]] = await conn.query("SELECT id_kit FROM kit WHERE id_kit = ? FOR UPDATE", [id]);
      if (!existe) throw falha(404, "Kit não encontrado.");
      const avisos = await validarEstoquePecasKit(conn, pecas);
      await conn.query("UPDATE kit SET nome = ? WHERE id_kit = ?", [nome, id]);
      await conn.query("DELETE FROM item_kit WHERE id_kit = ?", [id]);
      for (const p of pecas) {
        await conn.query(
          "INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES (?, ?, ?)",
          [id, p.id_peca, p.quantidade]
        );
      }
      await conn.commit();
      return { status: 200, data: { ok: true, avisos } };
    } catch (e) {
      await conn.rollback();
      if (e.code === "ER_DUP_ENTRY") throw falha(409, "Já existe kit com esse nome.");
      throw e;
    } finally {
      conn.release();
    }
  }],

  // Reservas (RF05, RF07, RF08)
  ["GET", /^\/api\/reservas$/, async ({ query }) => {
    const { status, cliente, inicio, fim, id_cliente } = query;
    const where = [], args = [];
    if (status !== undefined && status !== "") {
      if (!STATUS_VALIDOS.has(status)) throw falha(400, "Status de filtro inválido.");
      where.push("r.status = ?");
      args.push(status);
    }
    if (id_cliente !== undefined && id_cliente !== "") {
      const cid = paraIntPositivo(id_cliente);
      if (!cid) throw falha(400, "Identificador de cliente inválido.");
      where.push("r.id_cliente = ?");
      args.push(cid);
    }
    if (cliente !== undefined && String(cliente).trim() !== "") {
      const termo = String(cliente).trim();
      const numReserva = extrairNumeroBusca(termo);
      if (numReserva) {
        where.push("(vc.nome LIKE ? OR vc.razao_social LIKE ? OR vc.documento LIKE ? OR r.id_reserva = ?)");
        args.push(`%${termo}%`, `%${termo}%`, `%${termo}%`, numReserva);
      } else {
        where.push("(vc.nome LIKE ? OR vc.razao_social LIKE ? OR vc.documento LIKE ?)");
        args.push(`%${termo}%`, `%${termo}%`, `%${termo}%`);
      }
    }
    let dtIni = null, dtFim = null;
    if (inicio !== undefined && inicio !== "") {
      dtIni = paraData(inicio);
      if (!dtIni) throw falha(400, "Data inicial inválida. Use AAAA-MM-DD.");
      where.push("r.data_festa >= ?");
      args.push(dtIni);
    }
    if (fim !== undefined && fim !== "") {
      dtFim = paraData(fim);
      if (!dtFim) throw falha(400, "Data final inválida. Use AAAA-MM-DD.");
      where.push("r.data_festa <= ?");
      args.push(dtFim);
    }
    if (dtIni && dtFim && dtFim < dtIni) {
      throw falha(400, "A data final do filtro não pode ser anterior à data inicial.");
    }

    const [rows] = await db.query(`
      SELECT r.*, vc.nome AS cliente, vc.tipo_cliente, vc.documento, vc.razao_social, vc.nome_responsavel,
             vc.telefone, vc.instagram,
             (SELECT COALESCE(SUM(ir.quantidade), 0) FROM item_reserva ir WHERE ir.id_reserva = r.id_reserva) AS total_pecas,
             (SELECT GROUP_CONCAT(DISTINCT k.nome SEPARATOR ', ') FROM item_reserva ir JOIN kit k ON k.id_kit = ir.id_kit
              WHERE ir.id_reserva = r.id_reserva) AS kits,
             (SELECT COUNT(*) FROM item_reserva ir WHERE ir.id_reserva = r.id_reserva AND ir.id_kit IS NULL) AS avulsas
      FROM reserva r JOIN vw_cliente_completo vc ON vc.id_cliente = r.id_cliente
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY r.data_hora_retirada DESC`, args);
    return {
      status: 200,
      data: rows.map(r => ({
        ...r,
        id_reserva: Number(r.id_reserva),
        id_cliente: Number(r.id_cliente),
        total_pecas: Number(r.total_pecas),
        avulsas: Number(r.avulsas),
      })),
    };
  }],

  ["GET", /^\/api\/reservas\/([^/]+)$/, async ({ params }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Número de reserva inválido.");
    const [[reserva]] = await db.query(`
      SELECT r.*, vc.nome AS cliente, vc.tipo_cliente, vc.documento, vc.cpf, vc.cnpj,
             vc.razao_social, vc.nome_responsavel, vc.telefone, vc.instagram
      FROM reserva r JOIN vw_cliente_completo vc ON vc.id_cliente = r.id_cliente
      WHERE r.id_reserva = ?`, [id]);
    if (!reserva) throw falha(404, "Reserva não encontrada.");
    const [itens] = await db.query(`
      SELECT ir.id_peca, p.descricao, COALESCE(k.nome, 'Avulsa') AS origem, ir.quantidade
      FROM item_reserva ir JOIN peca p ON p.id_peca = ir.id_peca LEFT JOIN kit k ON k.id_kit = ir.id_kit
      WHERE ir.id_reserva = ? ORDER BY origem, p.descricao`, [id]);
    const [[contrato]] = await db.query("SELECT * FROM contrato WHERE id_reserva = ?", [id]);
    const [observacoes] = await db.query("SELECT * FROM observacao WHERE id_reserva = ? ORDER BY data_hora", [id]);
    const [ocorrencias] = await db.query(`
      SELECT o.*, p.descricao
      FROM ocorrencia o JOIN peca p ON p.id_peca = o.id_peca
      WHERE o.id_reserva = ?`, [id]);
    return {
      status: 200,
      data: {
        reserva: {
          ...reserva,
          id_reserva: Number(reserva.id_reserva),
          id_cliente: Number(reserva.id_cliente),
        },
        itens: itens.map(i => ({
          ...i,
          id_peca: Number(i.id_peca),
          quantidade: Number(i.quantidade),
        })),
        contrato: contrato ? {
          ...contrato,
          id_contrato: Number(contrato.id_contrato),
          id_reserva: Number(contrato.id_reserva),
        } : null,
        observacoes: observacoes.map(o => ({
          ...o,
          id_observacao: Number(o.id_observacao),
          id_reserva: Number(o.id_reserva),
        })),
        ocorrencias: ocorrencias.map(o => ({
          ...o,
          id_ocorrencia: Number(o.id_ocorrencia),
          id_reserva: Number(o.id_reserva),
          id_peca: Number(o.id_peca),
          quantidade: Number(o.quantidade),
          valor_informado: Number(o.valor_informado),
          resolvida: Boolean(o.resolvida),
        })),
      },
    };
  }],

  ["POST", /^\/api\/reservas$/, async ({ body }) => {
    const { id_cliente, kits = [], pecas = [], observacao } = body;
    const clienteId = paraIntPositivo(id_cliente);
    if (!clienteId || !body.data_festa || !body.retirada || !body.devolucao) {
      throw falha(400, "Preencha cliente, data da festa, retirada e devolução.");
    }
    const data_festa = paraData(body.data_festa);
    const retirada = paraDataHora(body.retirada);
    const devolucao = paraDataHora(body.devolucao);
    if (!data_festa || !retirada || !devolucao) {
      throw falha(400, "Data ou horário inválido. Use AAAA-MM-DD e HH:MM.");
    }
    if (devolucao <= retirada) {
      throw falha(400, "A devolução precisa ser depois da retirada.");
    }
    if (data_festa < retirada.slice(0, 10) || data_festa > devolucao.slice(0, 10)) {
      throw falha(400, "A data da festa precisa estar entre a retirada e a devolução.");
    }
    if (!Array.isArray(kits) || !Array.isArray(pecas)) {
      throw falha(400, "Formato inválido para kits ou peças.");
    }
    const obsLimpa = observacao ? String(observacao).trim() : "";
    if (obsLimpa.length > 500) {
      throw falha(400, "A observação pode ter no máximo 500 caracteres.");
    }

    const conn = await db.getConnection();
    try {
      await conn.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
      await conn.beginTransaction();

      const [[cli]] = await conn.query("SELECT id_cliente FROM cliente WHERE id_cliente = ?", [clienteId]);
      if (!cli) throw falha(404, "Cliente não encontrado.");
      const [[{ hoje }]] = await conn.query("SELECT CURDATE() AS hoje");
      if (data_festa < String(hoje)) {
        throw falha(400, "A data da festa não pode ser anterior a hoje.");
      }
      if (retirada.slice(0, 10) < String(hoje)) {
        throw falha(400, "A retirada não pode ser marcada para um dia que já passou.");
      }

      // RN02: desmembra os kits nas peças sem duplicar o mesmo kit
      const itens = [];
      const kitsVistos = new Set();
      for (const rawKit of kits) {
        const id_kit = paraIntPositivo(rawKit);
        if (!id_kit) throw falha(400, "Kit inválido na reserva.");
        if (kitsVistos.has(id_kit)) {
          throw falha(400, "Não repita o mesmo kit na reserva; use peças avulsas para unidades extras.");
        }
        kitsVistos.add(id_kit);
        const [[kExiste]] = await conn.query("SELECT id_kit FROM kit WHERE id_kit = ?", [id_kit]);
        if (!kExiste) throw falha(404, `Kit nº ${id_kit} não encontrado.`);
        const [comp] = await conn.query("SELECT id_peca, quantidade FROM item_kit WHERE id_kit = ?", [id_kit]);
        comp.forEach(c => itens.push({ id_peca: Number(c.id_peca), id_kit, quantidade: Number(c.quantidade) }));
      }

      // Consolida peças avulsas caso a mesma peça venha repetida no array
      const avulsasMap = new Map();
      for (const p of pecas) {
        const q = Number(p?.quantidade || 0);
        if (q === 0) continue;
        const id_peca = paraIntPositivo(p?.id_peca);
        const quantidade = paraIntPositivo(q);
        if (!id_peca || !quantidade) throw falha(400, "Peça avulsa com identificador ou quantidade inválida.");
        avulsasMap.set(id_peca, (avulsasMap.get(id_peca) || 0) + quantidade);
      }
      for (const [id_peca, quantidade] of avulsasMap.entries()) {
        itens.push({ id_peca, id_kit: null, quantidade });
      }
      if (!itens.length) throw falha(400, "Escolha ao menos um kit ou uma peça.");

      // Bloqueia as peças envolvidas dentro da transação para proteger RN01 contra concorrência
      const idsPecas = [...new Set(itens.map(i => i.id_peca))];
      const [pecasTravadas] = await conn.query(
        "SELECT id_peca FROM peca WHERE id_peca IN (?) FOR UPDATE",
        [idsPecas]
      );
      if (pecasTravadas.length !== idsPecas.length) {
        throw falha(404, "Uma ou mais peças selecionadas não foram encontradas no cadastro.");
      }

      // RF04 / RN01: confere a disponibilidade de tudo antes de gravar
      const livres = Object.fromEntries((await saldo(conn, retirada, devolucao)).map(p => [p.id_peca, p]));
      const precisa = {};
      itens.forEach(i => { precisa[i.id_peca] = (precisa[i.id_peca] || 0) + i.quantidade; });
      const faltam = Object.entries(precisa)
        .filter(([id, q]) => livres[id].livre < q)
        .map(([id, q]) => `${livres[id].descricao} (precisa ${q}, livre ${Math.max(0, livres[id].livre)})`);
      if (faltam.length) throw falha(409, "Itens indisponíveis no período: " + faltam.join("; "));

      const [r] = await conn.query(
        `INSERT INTO reserva (id_cliente, data_pedido, data_festa, data_hora_retirada, data_hora_devolucao)
         VALUES (?, CURDATE(), ?, ?, ?)`,
        [clienteId, data_festa, retirada, devolucao]
      );
      for (const i of itens) {
        await conn.query(
          "INSERT INTO item_reserva (id_reserva, id_peca, id_kit, quantidade) VALUES (?, ?, ?, ?)",
          [r.insertId, i.id_peca, i.id_kit, i.quantidade]
        );
      }
      if (obsLimpa) {
        await conn.query(
          "INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, 'ATENDIMENTO', ?)",
          [r.insertId, obsLimpa]
        );
      }
      await conn.commit();
      return { status: 201, data: { id_reserva: Number(r.insertId) } };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }],

  // Observações por momento (RF06)
  ["POST", /^\/api\/reservas\/([^/]+)\/observacoes$/, async ({ params, body }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Número de reserva inválido.");
    const momento = String(body.momento || "").trim();
    const texto = String(body.texto || "").trim();
    if (!MOMENTOS_VALIDOS.has(momento)) throw falha(400, "Momento inválido. Use ATENDIMENTO, RETIRADA ou DEVOLUCAO.");
    if (!texto) throw falha(400, "Escreva a observação.");
    if (texto.length > 500) throw falha(400, "A observação pode ter no máximo 500 caracteres.");
    const [[existe]] = await db.query("SELECT status FROM reserva WHERE id_reserva = ?", [id]);
    if (!existe) throw falha(404, "Reserva não encontrada.");
    // RF06: a observação da retirada ou da devolução só existe depois desse momento (RN03)
    if (momento === "RETIRADA" && existe.status === "RESERVADA") {
      throw falha(409, "A retirada ainda não aconteceu; use o momento Atendimento.");
    }
    if (momento === "DEVOLUCAO" && ["RESERVADA", "RETIRADA"].includes(existe.status)) {
      throw falha(409, "A devolução ainda não aconteceu; use outro momento.");
    }
    await db.query("INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, ?, ?)", [id, momento, texto]);
    return { status: 201, data: { ok: true } };
  }],

  // Retirada com contrato obrigatório (RF09, RF10, RN04)
  ["POST", /^\/api\/reservas\/([^/]+)\/retirada$/, async ({ params, body }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Número de reserva inválido.");
    const condicoes = String(body.condicoes || "").trim();
    const obsLimpa = body.observacao ? String(body.observacao).trim() : "";
    if (!condicoes) throw falha(400, "Informe as condições do contrato.");
    if (obsLimpa.length > 500) throw falha(400, "A observação pode ter no máximo 500 caracteres.");

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [[r]] = await conn.query("SELECT status FROM reserva WHERE id_reserva = ? FOR UPDATE", [id]);
      if (!r) throw falha(404, "Reserva não encontrada.");
      if (r.status !== "RESERVADA") throw falha(409, `A reserva está ${r.status} e não pode ser retirada.`);
      await conn.query(
        "INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes) VALUES (?, NOW(), ?)",
        [id, condicoes]
      );
      await conn.query("UPDATE reserva SET status = 'RETIRADA' WHERE id_reserva = ?", [id]);
      if (obsLimpa) {
        await conn.query("INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, 'RETIRADA', ?)", [id, obsLimpa]);
      }
      await conn.commit();
      return { status: 200, data: { ok: true } };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }],

  // Devolução com ou sem ocorrências (RF11, RF12, RN05)
  ["POST", /^\/api\/reservas\/([^/]+)\/devolucao$/, async ({ params, body }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Número de reserva inválido.");
    const { ocorrencias = [], observacao } = body;
    if (!Array.isArray(ocorrencias)) throw falha(400, "Lista de ocorrências inválida.");
    const obsLimpa = observacao ? String(observacao).trim() : "";
    if (obsLimpa.length > 500) throw falha(400, "A observação pode ter no máximo 500 caracteres.");

    const conn = await db.getConnection();
    try {
      await conn.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
      await conn.beginTransaction();
      const [[r]] = await conn.query("SELECT status FROM reserva WHERE id_reserva = ? FOR UPDATE", [id]);
      if (!r) throw falha(404, "Reserva não encontrada.");
      if (r.status !== "RETIRADA") {
        throw falha(409, `A reserva está ${r.status}; só reservas retiradas podem ser devolvidas.`);
      }
      const [itens] = await conn.query(
        "SELECT id_peca, SUM(quantidade) AS qtd FROM item_reserva WHERE id_reserva = ? GROUP BY id_peca",
        [id]
      );
      const saiu = Object.fromEntries(itens.map(i => [Number(i.id_peca), Number(i.qtd)]));
      const acumulado = {};
      const pecasAfetadas = new Set();

      for (const o of ocorrencias) {
        const id_peca = paraIntPositivo(o?.id_peca);
        const quantidade = paraIntPositivo(o?.quantidade);
        const tipo = String(o?.tipo || "").trim();
        const valor = paraValorMonetario(o?.valor);
        if (!id_peca || !quantidade) {
          throw falha(400, "Cada ocorrência precisa de peça válida e quantidade maior que zero.");
        }
        if (!TIPOS_OCORRENCIA.has(tipo)) {
          throw falha(400, "Tipo de ocorrência inválido. Use QUEBRADA ou FALTANDO.");
        }
        if (valor === null) {
          throw falha(400, "Informe um valor válido em reais (até 2 casas decimais, entre R$ 0,00 e R$ 99.999.999,99).");
        }
        acumulado[id_peca] = (acumulado[id_peca] || 0) + quantidade;
        if (!saiu[id_peca] || acumulado[id_peca] > saiu[id_peca]) {
          throw falha(400, "Ocorrência com peça ou quantidade maior do que saiu na lista de reserva.");
        }
        pecasAfetadas.add(id_peca);
        await conn.query(
          `INSERT INTO ocorrencia (id_reserva, id_peca, quantidade, tipo, valor_informado, data_registro)
           VALUES (?, ?, ?, ?, ?, CURDATE())`,
          [id, id_peca, quantidade, tipo, valor]
        );
      }

      const novo = ocorrencias.length ? "DEVOLVIDA_COM_OCORRENCIA" : "DEVOLVIDA";
      await conn.query("UPDATE reserva SET status = ? WHERE id_reserva = ?", [novo, id]);
      if (obsLimpa) {
        await conn.query("INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, 'DEVOLUCAO', ?)", [id, obsLimpa]);
      }
      const conflitosFuturos = pecasAfetadas.size
        ? await detectarReservasComprometidas(conn, [...pecasAfetadas])
        : [];
      await conn.commit();
      return { status: 200, data: { ok: true, status: novo, conflitosFuturos } };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }],

  // Ocorrências (RF13, RF14, RF15, RN06)
  ["GET", /^\/api\/ocorrencias$/, async ({ query }) => {
    const { situacao, cliente, peca, id_reserva, reserva, id_cliente, id_peca } = query;
    const where = [], args = [];
    if (situacao === "abertas") where.push("o.resolvida = FALSE");
    else if (situacao === "resolvidas") where.push("o.resolvida = TRUE");
    else if (situacao !== undefined && situacao !== "") {
      throw falha(400, "Situação inválida. Use abertas, resolvidas ou vazio.");
    }

    const resParam = id_reserva ?? reserva;
    if (resParam !== undefined && String(resParam).trim() !== "") {
      const rid = extrairNumeroBusca(resParam) ?? paraIntPositivo(resParam);
      if (!rid) throw falha(400, "Número de reserva inválido.");
      where.push("o.id_reserva = ?");
      args.push(rid);
    }
    if (id_cliente !== undefined && id_cliente !== "") {
      const cid = paraIntPositivo(id_cliente);
      if (!cid) throw falha(400, "Identificador de cliente inválido.");
      where.push("r.id_cliente = ?");
      args.push(cid);
    }
    if (id_peca !== undefined && id_peca !== "") {
      const pid = paraIntPositivo(id_peca);
      if (!pid) throw falha(400, "Identificador de peça inválido.");
      where.push("o.id_peca = ?");
      args.push(pid);
    }
    if (cliente) { where.push("c.nome LIKE ?"); args.push(`%${cliente}%`); }
    if (peca) { where.push("p.descricao LIKE ?"); args.push(`%${peca}%`); }

    const [rows] = await db.query(`
      SELECT o.*, p.descricao, c.nome AS cliente, r.id_cliente, r.data_festa
      FROM ocorrencia o JOIN peca p ON p.id_peca = o.id_peca
      JOIN reserva r ON r.id_reserva = o.id_reserva JOIN cliente c ON c.id_cliente = r.id_cliente
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY o.resolvida, o.data_registro DESC, o.id_ocorrencia DESC`, args);

    const conflitos = await detectarReservasComprometidas(db);
    const pecasBloqueando = new Set(conflitos.flatMap(cf => cf.pecas.map(p => p.id_peca)));

    return {
      status: 200,
      data: rows.map(o => ({
        ...o,
        id_ocorrencia: Number(o.id_ocorrencia),
        id_reserva: Number(o.id_reserva),
        id_cliente: Number(o.id_cliente),
        id_peca: Number(o.id_peca),
        quantidade: Number(o.quantidade),
        valor_informado: Number(o.valor_informado),
        resolvida: Boolean(o.resolvida),
        bloqueando_futura: !o.resolvida && pecasBloqueando.has(Number(o.id_peca)),
      })),
    };
  }],

  ["POST", /^\/api\/ocorrencias\/([^/]+)\/resolver$/, async ({ params, body }) => {
    const id = paraIntPositivo(params[0]);
    if (!id) throw falha(400, "Identificador de ocorrência inválido.");
    const forma = String(body.forma || "").trim(); // CONSERTADA (RF14) ou REPOSTA (RF15)
    if (!FORMAS_RESOLUCAO.has(forma)) {
      throw falha(400, "Informe a forma de resolução: CONSERTADA ou REPOSTA.");
    }
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [[o]] = await conn.query("SELECT tipo, resolvida FROM ocorrencia WHERE id_ocorrencia = ? FOR UPDATE", [id]);
      if (!o) throw falha(404, "Ocorrência não encontrada.");
      if (o.resolvida) throw falha(409, "Essa ocorrência já foi encerrada.");
      if (forma === "CONSERTADA" && o.tipo !== "QUEBRADA") {
        throw falha(400, "Só peça quebrada pode ser consertada; peça que faltou precisa ser reposta.");
      }
      // RF14 / RF15: guarda como a ocorrência foi encerrada (consertada ou reposta)
      await conn.query(
        "UPDATE ocorrencia SET resolvida = TRUE, data_resolucao = CURDATE(), forma_resolucao = ? WHERE id_ocorrencia = ?",
        [forma, id]
      );
      await conn.commit();
      return { status: 200, data: { ok: true } };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }],
];

// ---------------------------------------------------------------------
// Servidor HTTP nativo do Node.js
// ---------------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  aplicarCors(req, res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  } catch {
    enviarJson(res, 400, { erro: "URL inválida." }, req.method === "HEAD");
    return;
  }

  const pathname = parsedUrl.pathname;
  const isHead = req.method === "HEAD";

  if (pathname.startsWith("/api/")) {
    const query = Object.fromEntries(parsedUrl.searchParams.entries());
    const metodoEfetivo = isHead ? "GET" : req.method;
    const metodosPermitidos = new Set();

    for (const [metodo, regex, handler] of rotas) {
      const match = pathname.match(regex);
      if (!match) continue;
      metodosPermitidos.add(metodo);
      if (metodo === "GET") metodosPermitidos.add("HEAD");
      if (metodoEfetivo !== metodo) continue;

      try {
        const body = metodo === "POST" || metodo === "PUT" ? await lerJson(req) : {};
        const resultado = await handler({ req, res, query, body, params: match.slice(1) });
        enviarJson(res, resultado.status, resultado.data, isHead);
      } catch (rawErr) {
        const err = traduzirErroSql(rawErr);
        if (!err.status || err.status >= 500) console.error(rawErr);
        enviarJson(
          res,
          err.status || 500,
          { erro: err.status ? err.message : "Erro interno no servidor. Tente novamente." },
          isHead
        );
      }
      return;
    }

    if (metodosPermitidos.size > 0) {
      metodosPermitidos.add("OPTIONS");
      enviarJson(
        res,
        405,
        { erro: "Método HTTP não permitido para esta rota." },
        isHead,
        { Allow: [...metodosPermitidos].join(", ") }
      );
      return;
    }
    enviarJson(res, 404, { erro: "Rota da API não encontrada." }, isHead);
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD, OPTIONS" });
    res.end("Método não permitido.");
    return;
  }

  servirArquivoEstatico(pathname, res, isHead);
});

const PORTA = portaValida(process.env.PORT, 3000);
server.listen(PORTA, () => {
  console.log(`Pegue e Monte rodando em http://localhost:${PORTA} (Node.js puro)`);
});
