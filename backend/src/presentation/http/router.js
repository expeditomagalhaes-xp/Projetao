/**
 * Cria a tabela declarativa de rotas da API REST em Node.js puro.
 */
export function createRoutes(controllers) {
  const {
    healthController,
    disponibilidadeController,
    resumoController,
    clienteController,
    pecaController,
    kitController,
    reservaController,
    ocorrenciaController,
  } = controllers;

  return [
    {
      method: "GET",
      pattern: /^\/health$/,
      handler: (ctx) => healthController.liveness(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/health$/,
      handler: (ctx) => healthController.readiness(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/disponibilidade$/,
      handler: (ctx) => disponibilidadeController.consultar(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/resumo$/,
      handler: (ctx) => resumoController.obter(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/clientes$/,
      handler: (ctx) => clienteController.listar(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/clientes$/,
      handler: (ctx) => clienteController.criar(ctx),
    },
    {
      method: "PUT",
      pattern: /^\/api\/clientes\/([^/]+)$/,
      handler: (ctx) => clienteController.atualizar(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/pecas$/,
      handler: (ctx) => pecaController.listar(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/pecas$/,
      handler: (ctx) => pecaController.criar(ctx),
    },
    {
      method: "PUT",
      pattern: /^\/api\/pecas\/([^/]+)$/,
      handler: (ctx) => pecaController.atualizar(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/kits$/,
      handler: (ctx) => kitController.listar(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/kits$/,
      handler: (ctx) => kitController.criar(ctx),
    },
    {
      method: "PUT",
      pattern: /^\/api\/kits\/([^/]+)$/,
      handler: (ctx) => kitController.atualizar(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/reservas$/,
      handler: (ctx) => reservaController.listar(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/reservas\/([^/]+)$/,
      handler: (ctx) => reservaController.buscarDetalhe(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/reservas$/,
      handler: (ctx) => reservaController.criar(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/reservas\/([^/]+)\/observacoes$/,
      handler: (ctx) => reservaController.adicionarObservacao(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/reservas\/([^/]+)\/retirada$/,
      handler: (ctx) => reservaController.registrarRetirada(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/reservas\/([^/]+)\/devolucao$/,
      handler: (ctx) => reservaController.registrarDevolucao(ctx),
    },
    {
      method: "GET",
      pattern: /^\/api\/ocorrencias$/,
      handler: (ctx) => ocorrenciaController.listar(ctx),
    },
    {
      method: "POST",
      pattern: /^\/api\/ocorrencias\/([^/]+)\/resolver$/,
      handler: (ctx) => ocorrenciaController.resolver(ctx),
    },
  ];
}

export function matchRoute(routes, method, pathname) {
  for (const route of routes) {
    if (route.method !== method) {
      continue;
    }
    const match = pathname.match(route.pattern);
    if (match) {
      return {
        handler: route.handler,
        params: match.slice(1),
      };
    }
  }
  return null;
}
