export class PecaController {
  constructor(pecaService) {
    this.pecaService = pecaService;
  }

  async listar() {
    const data = await this.pecaService.listar();
    return { status: 200, data };
  }

  async criar({ body }) {
    const data = await this.pecaService.criar(body);
    return { status: 201, data };
  }

  async atualizar({ params, body }) {
    const data = await this.pecaService.atualizar(params[0], body);
    return { status: 200, data };
  }
}
