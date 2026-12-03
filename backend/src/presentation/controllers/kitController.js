export class KitController {
  constructor(kitService) {
    this.kitService = kitService;
  }

  async listar() {
    const data = await this.kitService.listar();
    return { status: 200, data };
  }

  async criar({ body }) {
    const data = await this.kitService.criar(body);
    return { status: 201, data };
  }

  async atualizar({ params, body }) {
    const data = await this.kitService.atualizar(params[0], body);
    return { status: 200, data };
  }
}
