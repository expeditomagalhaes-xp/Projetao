export class OcorrenciaController {
  constructor(ocorrenciaService) {
    this.ocorrenciaService = ocorrenciaService;
  }

  async listar({ query }) {
    const data = await this.ocorrenciaService.listar(query);
    return { status: 200, data };
  }

  async resolver({ params, body }) {
    const data = await this.ocorrenciaService.resolver(params[0], body);
    return { status: 200, data };
  }
}
