export class HealthController {
  constructor(healthService) {
    this.healthService = healthService;
  }

  async liveness() {
    const data = this.healthService.obterStatusAplicacao();
    return { status: 200, data };
  }

  async readiness() {
    const data = await this.healthService.verificarSaudeBanco();
    return { status: 200, data };
  }
}
