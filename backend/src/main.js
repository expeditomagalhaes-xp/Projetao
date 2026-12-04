import { loadConfig } from "./config/env.js";
import { createDatabasePool, withTransaction } from "./config/database.js";
import { HealthRepository } from "./infrastructure/repositories/healthRepository.js";
import { ClienteRepository } from "./infrastructure/repositories/clienteRepository.js";
import { PecaRepository } from "./infrastructure/repositories/pecaRepository.js";
import { KitRepository } from "./infrastructure/repositories/kitRepository.js";
import { ReservaRepository } from "./infrastructure/repositories/reservaRepository.js";
import { ContratoRepository } from "./infrastructure/repositories/contratoRepository.js";
import { ObservacaoRepository } from "./infrastructure/repositories/observacaoRepository.js";
import { OcorrenciaRepository } from "./infrastructure/repositories/ocorrenciaRepository.js";
import { HealthService } from "./application/services/healthService.js";
import { DisponibilidadeService } from "./application/services/disponibilidadeService.js";
import { ResumoService } from "./application/services/resumoService.js";
import { ClienteService } from "./application/services/clienteService.js";
import { PecaService } from "./application/services/pecaService.js";
import { KitService } from "./application/services/kitService.js";
import { ReservaService } from "./application/services/reservaService.js";
import { OcorrenciaService } from "./application/services/ocorrenciaService.js";
import { HealthController } from "./presentation/controllers/healthController.js";
import { DisponibilidadeController } from "./presentation/controllers/disponibilidadeController.js";
import { ResumoController } from "./presentation/controllers/resumoController.js";
import { ClienteController } from "./presentation/controllers/clienteController.js";
import { PecaController } from "./presentation/controllers/pecaController.js";
import { KitController } from "./presentation/controllers/kitController.js";
import { ReservaController } from "./presentation/controllers/reservaController.js";
import { OcorrenciaController } from "./presentation/controllers/ocorrenciaController.js";
import { createRoutes } from "./presentation/http/router.js";
import { createHttpServer } from "./presentation/http/httpServer.js";

/**
 * Composition root da aplicação: monta todas as camadas sem frameworks.
 */
export function buildApplication(config, pool) {
  const runInTransaction = (work, isolationLevel = null) => {
    return withTransaction(pool, work, isolationLevel);
  };

  const healthRepository = new HealthRepository(pool);
  const clienteRepository = new ClienteRepository(pool);
  const pecaRepository = new PecaRepository(pool);
  const kitRepository = new KitRepository(pool);
  const reservaRepository = new ReservaRepository(pool);
  const contratoRepository = new ContratoRepository(pool);
  const observacaoRepository = new ObservacaoRepository(pool);
  const ocorrenciaRepository = new OcorrenciaRepository(pool);

  const healthService = new HealthService(healthRepository, config.db.database);
  const disponibilidadeService = new DisponibilidadeService(pecaRepository, kitRepository);
  const resumoService = new ResumoService(reservaRepository, ocorrenciaRepository);
  const clienteService = new ClienteService(clienteRepository);
  const pecaService = new PecaService(pecaRepository);
  const kitService = new KitService(kitRepository, runInTransaction);
  const reservaService = new ReservaService({
    reservaRepository,
    clienteRepository,
    kitRepository,
    pecaRepository,
    contratoRepository,
    observacaoRepository,
    ocorrenciaRepository,
    runInTransaction,
  });
  const ocorrenciaService = new OcorrenciaService(ocorrenciaRepository, runInTransaction);

  const routes = createRoutes({
    healthController: new HealthController(healthService),
    disponibilidadeController: new DisponibilidadeController(disponibilidadeService),
    resumoController: new ResumoController(resumoService),
    clienteController: new ClienteController(clienteService),
    pecaController: new PecaController(pecaService),
    kitController: new KitController(kitService),
    reservaController: new ReservaController(reservaService),
    ocorrenciaController: new OcorrenciaController(ocorrenciaService),
  });

  return createHttpServer({ routes, config });
}

function startServer() {
  const config = loadConfig();
  const pool = createDatabasePool(config.db);
  const server = buildApplication(config, pool);

  server.listen(config.port, "0.0.0.0", () => {
    console.log(
      `Pegue e Monte API rodando em http://0.0.0.0:${config.port} (Node.js puro, ambiente: ${config.nodeEnv})`
    );
  });

  const encerrar = async (sinal) => {
    console.log(`Recebido ${sinal}, encerrando servidor com segurança...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => encerrar("SIGINT"));
  process.on("SIGTERM", () => encerrar("SIGTERM"));
}

startServer();
