import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");

const PORT = Number(process.env.PORT || 8080);
const NODE_ENV = process.env.NODE_ENV || "development";
const API_BASE_URL = String(process.env.API_BASE_URL || "").trim().replace(/\/+$/, "");
const BACKEND_INTERNAL_URL = String(process.env.BACKEND_INTERNAL_URL || "").trim().replace(/\/+$/, "");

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

function construirCsp() {
  let connectSrc = "'self'";
  if (API_BASE_URL) {
    connectSrc = `'self' ${API_BASE_URL}`;
  }
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

function aplicarCabecalhosSeguranca(res) {
  res.setHeader("Content-Security-Policy", construirCsp());
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("X-XSS-Protection", "0");
  if (NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
}

function enviarJson(res, status, dados) {
  const payload = JSON.stringify(dados);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function enviarTexto(res, status, texto) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(texto);
}

function encaminharParaBackend(req, res, pathnameAndQuery) {
  if (!BACKEND_INTERNAL_URL) {
    enviarJson(res, 502, { erro: "Backend não configurado no proxy." });
    return;
  }

  let targetUrl;
  try {
    targetUrl = new URL(pathnameAndQuery, BACKEND_INTERNAL_URL);
  } catch {
    enviarJson(res, 502, { erro: "URL de backend inválida." });
    return;
  }

  let client = http;
  if (targetUrl.protocol === "https:") {
    client = https;
  }

  const proxyReq = client.request(
    targetUrl,
    {
      method: req.method,
      headers: {
        "content-type": req.headers["content-type"] || "application/json",
        "x-forwarded-for": req.socket.remoteAddress || "",
      },
    },
    (proxyRes) => {
      const headers = { ...proxyRes.headers };
      let status = 502;
      if (proxyRes.statusCode) {
        status = proxyRes.statusCode;
      }
      res.writeHead(status, headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on("error", () => {
    enviarJson(res, 503, { erro: "Serviço de back-end temporariamente indisponível." });
  });

  req.pipe(proxyReq);
}

function servirArquivoEstatico(pathname, res) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    enviarTexto(res, 400, "Caminho inválido.");
    return;
  }

  let relativo = decoded.replace(/^\/+/, "");
  if (decoded === "/") {
    relativo = "index.html";
  }

  const caminhoAbsoluto = path.resolve(PUBLIC_DIR, relativo);
  let prefixoPublic = PUBLIC_DIR + path.sep;
  if (PUBLIC_DIR.endsWith(path.sep)) {
    prefixoPublic = PUBLIC_DIR;
  }

  if (caminhoAbsoluto !== PUBLIC_DIR && !caminhoAbsoluto.startsWith(prefixoPublic)) {
    enviarTexto(res, 403, "Acesso negado.");
    return;
  }

  fs.stat(caminhoAbsoluto, (err, stat) => {
    if (err) {
      enviarTexto(res, 404, "Arquivo não encontrado.");
      return;
    }

    let alvo = caminhoAbsoluto;
    if (stat.isDirectory()) {
      alvo = path.join(caminhoAbsoluto, "index.html");
    }

    fs.readFile(alvo, (readErr, conteudo) => {
      if (readErr) {
        enviarTexto(res, 404, "Arquivo não encontrado.");
        return;
      }

      const ext = path.extname(alvo).toLowerCase();
      let contentType = "application/octet-stream";
      if (MIME_TYPES[ext]) {
        contentType = MIME_TYPES[ext];
      }

      let cacheControl = "public, max-age=300";
      if (ext === ".html") {
        cacheControl = "no-cache";
      }

      res.writeHead(200, {
        "Content-Type": contentType,
        "Content-Length": conteudo.length,
        "Cache-Control": cacheControl,
      });
      res.end(conteudo);
    });
  });
}

export function createFrontendServer() {
  return http.createServer((req, res) => {
    aplicarCabecalhosSeguranca(res);

    let parsedUrl;
    try {
      const host = req.headers.host || "localhost";
      parsedUrl = new URL(req.url, `http://${host}`);
    } catch {
      enviarTexto(res, 400, "URL inválida.");
      return;
    }

    const pathname = parsedUrl.pathname;

    if (pathname === "/health" && req.method === "GET") {
      enviarJson(res, 200, { status: "ok", service: "pegue-e-monte-web" });
      return;
    }

    if (pathname === "/config.js" && req.method === "GET") {
      const configScript = `window.APP_CONFIG = Object.freeze({ apiBaseUrl: ${JSON.stringify(API_BASE_URL)} });\n`;
      res.writeHead(200, {
        "Content-Type": "application/javascript; charset=utf-8",
        "Content-Length": Buffer.byteLength(configScript),
        "Cache-Control": "no-store",
      });
      res.end(configScript);
      return;
    }

    if (pathname.startsWith("/api/")) {
      encaminharParaBackend(req, res, `${pathname}${parsedUrl.search}`);
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      enviarTexto(res, 405, "Método não permitido.");
      return;
    }

    servirArquivoEstatico(pathname, res);
  });
}

const ehModuloPrincipal = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (ehModuloPrincipal) {
  const server = createFrontendServer();
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Pegue e Monte Web rodando em http://0.0.0.0:${PORT} (Node.js puro)`);
  });

  const encerrar = () => {
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", encerrar);
  process.on("SIGTERM", encerrar);
}
