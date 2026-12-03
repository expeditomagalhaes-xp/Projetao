import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { createHttpServer } from "../../src/presentation/http/httpServer.js";
import { createRoutes } from "../../src/presentation/http/router.js";
import { HealthController } from "../../src/presentation/controllers/healthController.js";
import { ClienteController } from "../../src/presentation/controllers/clienteController.js";
import { DisponibilidadeController } from "../../src/presentation/controllers/disponibilidadeController.js";
import { ResumoController } from "../../src/presentation/controllers/resumoController.js";
import { PecaController } from "../../src/presentation/controllers/pecaController.js";
import { KitController } from "../../src/presentation/controllers/kitController.js";
import { ReservaController } from "../../src/presentation/controllers/reservaController.js";
import { OcorrenciaController } from "../../src/presentation/controllers/ocorrenciaController.js";
import { HealthService } from "../../src/application/services/healthService.js";
import { ClienteService } from "../../src/application/services/clienteService.js";
import { OcorrenciaService } from "../../src/application/services/ocorrenciaService.js";

function criarServidorTeste(overrides = {}) {
  const clientes = [
    {
      id_cliente: 1,
      nome: "Mariana Souza",
      telefone: "(81) 99812-4501",
      instagram: "@mari.souza",
      reservas: 2,
    },
  ];

  const clienteRepoMock = {
    listarComTotalReservas: async () => clientes,
    buscarNomePorDigitosTelefone: async (digitos) => {
      const achado = clientes.find((c) => c.telefone.replace(/\D/g, "") === digitos);
      if (achado) {
        return achado.nome;
      }
      return null;
    },
    criar: async (dados) => {
      const novoId = clientes.length + 1;
      clientes.push({ id_cliente: novoId, ...dados, reservas: 0 });
      return novoId;
    },
    atualizar: async () => true,
  };

  const ocorrenciaRepoMock = {
    listar: async () => [],
    buscarPorIdParaAtualizacao: async () => ({
      id_ocorrencia: 2,
      tipo: "FALTANDO",
      resolvida: false,
    }),
    marcarComoResolvida: async () => {},
  };

  const healthRepoMock = { ping: async () => {} };
  const fakeTx = async (work) => work({});

  const noop = async () => ({});
  const emptyService = {
    consultar: noop,
    obterResumo: noop,
    listar: async () => [],
    criar: noop,
    atualizar: noop,
    buscarDetalhe: noop,
    adicionarObservacao: noop,
    registrarRetirada: noop,
    registrarDevolucao: noop,
  };

  const routes = createRoutes({
    healthController: new HealthController(new HealthService(healthRepoMock, "pegue_e_monte")),
    disponibilidadeController: new DisponibilidadeController(emptyService),
    resumoController: new ResumoController(emptyService),
    clienteController: new ClienteController(new ClienteService(clienteRepoMock)),
    pecaController: new PecaController(emptyService),
    kitController: new KitController(emptyService),
    reservaController: new ReservaController(emptyService),
    ocorrenciaController: new OcorrenciaController(new OcorrenciaService(ocorrenciaRepoMock, fakeTx)),
  });

  const config = {
    isProduction: true,
    corsOrigins: ["https://pegue-e-monte-web.onrender.com"],
    rateLimitMax: overrides.rateLimitMax || 100,
    rateLimitWindowMs: 60000,
    maxBodyBytes: 1024 * 1024,
  };

  return createHttpServer({
    routes,
    config,
    logger: { error: () => {} },
  });
}

function executarRequisicao(server, { method = "GET", url, headers = {}, body = null }) {
  return new Promise((resolve) => {
    const req = new PassThrough();
    req.method = method;
    req.url = url;
    req.headers = { host: "localhost", ...headers };
    req.socket = { remoteAddress: "127.0.0.1" };

    const responseHeaders = {};
    const chunks = [];
    let statusCode = 200;

    const res = {
      setHeader(name, value) {
        responseHeaders[name.toLowerCase()] = value;
      },
      writeHead(status, extraHeaders = {}) {
        statusCode = status;
        for (const [key, val] of Object.entries(extraHeaders)) {
          responseHeaders[key.toLowerCase()] = val;
        }
      },
      end(chunk) {
        if (chunk) {
          chunks.push(Buffer.from(chunk));
        }
        const rawBody = Buffer.concat(chunks).toString("utf8");
        let json = null;
        if (rawBody) {
          json = JSON.parse(rawBody);
        }
        resolve({
          status: statusCode,
          headers: responseHeaders,
          body: json,
        });
      },
    };

    server.emit("request", req, res);

    if (body !== null) {
      req.end(body);
    } else {
      req.end();
    }
  });
}

describe("Integração HTTP e Security by Design", () => {
  it("responde /health com status ok e cabeçalhos de segurança", async () => {
    const server = criarServidorTeste();
    const resp = await executarRequisicao(server, { url: "/health" });
    assert.equal(resp.status, 200);
    assert.equal(resp.headers["x-content-type-options"], "nosniff");
    assert.equal(resp.headers["x-frame-options"], "DENY");
    assert.equal(resp.body.status, "ok");
  });

  it("cria cliente válido e bloqueia telefone duplicado com 409", async () => {
    const server = criarServidorTeste();
    const okResp = await executarRequisicao(server, {
      method: "POST",
      url: "/api/clientes",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nome: "Carla Mendes", telefone: "(81) 98845-9012" }),
    });
    assert.equal(okResp.status, 201);

    const dupResp = await executarRequisicao(server, {
      method: "POST",
      url: "/api/clientes",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nome: "Outra", telefone: "81998124501" }),
    });
    assert.equal(dupResp.status, 409);
  });

  it("rejeita payload com prototype pollution e aplica RN06 na API", async () => {
    const server = criarServidorTeste();
    const protoResp = await executarRequisicao(server, {
      method: "POST",
      url: "/api/clientes",
      headers: { "content-type": "application/json" },
      body: '{"__proto__":{"polluted":true},"nome":"Teste","telefone":"81999990000"}',
    });
    assert.equal(protoResp.status, 400);

    const rn06Resp = await executarRequisicao(server, {
      method: "POST",
      url: "/api/ocorrencias/2/resolver",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ forma: "CONSERTADA" }),
    });
    assert.equal(rn06Resp.status, 400);
  });

  it("aplica política CORS restrita em produção e bloqueia excesso de requisições", async () => {
    const server = criarServidorTeste({ rateLimitMax: 2 });
    const allowed = await executarRequisicao(server, {
      url: "/api/clientes",
      headers: { origin: "https://pegue-e-monte-web.onrender.com" },
    });
    assert.equal(
      allowed.headers["access-control-allow-origin"],
      "https://pegue-e-monte-web.onrender.com"
    );

    const blockedOrigin = await executarRequisicao(server, {
      url: "/api/clientes",
      headers: { origin: "https://evil.example.com" },
    });
    assert.equal(blockedOrigin.headers["access-control-allow-origin"], undefined);

    const rateLimited = await executarRequisicao(server, { url: "/api/clientes" });
    assert.equal(rateLimited.status, 429);
  });
});
