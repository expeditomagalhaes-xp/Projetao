export class ResumoController {
  constructor(resumoService) {
    this.resumoService = resumoService;
  }

  async obter() {
    const data = await this.resumoService.obterResumo();
    return { status: 200, data };
  }
}
