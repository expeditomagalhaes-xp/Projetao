import http from "node:http";
import { AppError } from "../../domain/errors/AppError.js";
import { traduzirErroSql } from "../../infrastructure/errors/sqlErrorTranslator.js";
import { lerJsonSeguro } from "./jsonBodyParser.js";
import { matchRoute } from "./router.js";
import { aplicarPoliticaCors } from "../security/corsPolicy.js";
import { RateLimiter } from "../security/rateLimiter.js";
import { aplicarCabecalhosSeguranca } from "../security/securityHeaders.js";

function enviarJson(res, status, dados) {
  const payload = JSON.stringify(dados);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function extrairIpCliente(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (req.socket && req.socket.remoteAddress) {
    return req.socket.remoteAddress;
  }
  return "unknown";
}

function formatarRespostaErro(rawError, isProduction) {
  const err = traduzirErroSql(rawError);
  if (err instanceof AppError || (err && err.status && err.status < 500)) {
    return {
      status: err.status,
      body: { erro: err.message },
      interno: false,
    };
  }

  let status = 500;
  if (err && err.status) {
    status = err.status;
  }

  let mensagem = "Erro interno no servidor.";
  if (!isProduction && err && err.message) {
    mensagem = `Erro interno no servidor: ${err.message}`;
  }

  return {
    status,
    body: { erro: mensagem },
    interno: true,
  };
}

/**
 * Cria o servidor HTTP nativo (node:http) aplicando camadas de segurança e roteamento.
 */
export function createHttpServer({ routes, config, logger = console }) {
  const rateLimiter = new RateLimiter({
    maxRequests: config.rateLimitMax,
    windowMs: config.rateLimitWindowMs,
  });

  return http.createServer(async (req, res) => {
    aplicarCabecalhosSeguranca(res, config.isProduction);
    aplicarPoliticaCors(req, res, config.corsOrigins, config.isProduction);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    let parsedUrl;
    try {
      const host = req.headers.host || "localhost";
      parsedUrl = new URL(req.url, `http://${host}`);
    } catch {
      enviarJson(res, 400, { erro: "URL inválida." });
      return;
    }

    const pathname = parsedUrl.pathname;

    if (pathname === "/" && req.method === "GET") {
      enviarJson(res, 200, {
        service: "Pegue e Monte API",
        status: "ok",
        health: "/health",
        apiHealth: "/api/health",
      });
      return;
    }

    try {
      if (pathname !== "/health") {
        rateLimiter.verificar(extrairIpCliente(req));
      }

      const matched = matchRoute(routes, req.method, pathname);
      if (!matched) {
        enviarJson(res, 404, { erro: "Rota da API não encontrada." });
        return;
      }

      let body = {};
      if (req.method === "POST" || req.method === "PUT") {
        body = await lerJsonSeguro(req, config.maxBodyBytes);
      }

      const query = Object.fromEntries(parsedUrl.searchParams.entries());
      const resultado = await matched.handler({
        req,
        res,
        query,
        body,
        params: matched.params,
      });

      enviarJson(res, resultado.status, resultado.data);
    } catch (rawError) {
      const respostaErro = formatarRespostaErro(rawError, config.isProduction);
      if (respostaErro.interno) {
        logger.error("Erro inesperado na API:", rawError);
      }
      enviarJson(res, respostaErro.status, respostaErro.body);
    }
  });
}
