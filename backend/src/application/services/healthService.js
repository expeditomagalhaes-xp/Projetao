export class HealthService {
  constructor(healthRepository, databaseName) {
    this.healthRepository = healthRepository;
    this.databaseName = databaseName;
  }

  /**
   * Liveness check da aplicação HTTP (usado por Render e smoke test de container).
   */
  obterStatusAplicacao() {
    return {
      status: "ok",
      service: "pegue-e-monte-api",
    };
  }

  /**
   * Readiness check completo validando conectividade com o MySQL 8.
   */
  async verificarSaudeBanco() {
    await this.healthRepository.ping();
    return {
      ok: true,
      status: "ok",
      database: this.databaseName,
    };
  }
}
