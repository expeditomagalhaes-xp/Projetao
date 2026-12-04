import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Carrega variáveis de ambiente de um arquivo .env local sem sobrescrever variáveis já definidas.
 */
export function carregarArquivoEnv(envPath = path.resolve(__dirname, "../../.env")) {
  if (!fs.existsSync(envPath)) {
    return;
  }

  const conteudo = fs.readFileSync(envPath, "utf8");
  for (const linha of conteudo.split(/\r?\n/)) {
    const correspondencia = linha.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!correspondencia) {
      continue;
    }

    const chave = correspondencia[1];
    if (process.env[chave] !== undefined) {
      continue;
    }

    const valorLimpo = correspondencia[2].replace(/^["']|["']$/g, "");
    process.env[chave] = valorLimpo;
  }
}

function parseDatabaseUrl(rawUrl) {
  if (!rawUrl) {
    return null;
  }
  const url = new URL(rawUrl);
  let port = 3306;
  if (url.port) {
    port = Number(url.port);
  }
  const database = url.pathname.replace(/^\/+/, "") || "pegue_e_monte";
  return {
    host: url.hostname,
    port,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  };
}

function parseCorsOrigins(rawCors) {
  if (!rawCors) {
    return [];
  }
  return rawCors
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parsePositiveNumber(rawValue, fallback) {
  const parsed = Number(rawValue);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return fallback;
}

/**
 * Constrói e congela o objeto de configuração da aplicação a partir do ambiente.
 */
export function loadConfig() {
  carregarArquivoEnv();

  const fromUrl = parseDatabaseUrl(process.env.DATABASE_URL);
  let dbHost = process.env.DB_HOST || "localhost";
  let dbPort = parsePositiveNumber(process.env.DB_PORT, 3306);
  let dbUser = process.env.DB_USER || "root";
  let dbPassword = "";
  if (process.env.DB_PASSWORD !== undefined) {
    dbPassword = process.env.DB_PASSWORD;
  }
  let dbName = process.env.DB_NAME || "pegue_e_monte";

  if (fromUrl) {
    dbHost = fromUrl.host;
    dbPort = fromUrl.port;
    dbUser = fromUrl.user;
    dbPassword = fromUrl.password;
    dbName = fromUrl.database;
  }

  const nodeEnv = process.env.NODE_ENV || "development";
  const dbSslEnabled = String(process.env.DB_SSL || "").toLowerCase() === "true";

  return Object.freeze({
    nodeEnv,
    isProduction: nodeEnv === "production",
    port: parsePositiveNumber(process.env.PORT, 3000),
    corsOrigins: Object.freeze(parseCorsOrigins(process.env.CORS_ORIGIN)),
    rateLimitMax: parsePositiveNumber(process.env.RATE_LIMIT_MAX, 300),
    rateLimitWindowMs: parsePositiveNumber(process.env.RATE_LIMIT_WINDOW_MS, 60000),
    maxBodyBytes: 1024 * 1024,
    db: Object.freeze({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      database: dbName,
      ssl: dbSslEnabled,
    }),
  });
}
