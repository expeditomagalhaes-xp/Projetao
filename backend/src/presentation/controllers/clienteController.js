export class ClienteController {
  constructor(clienteService) {
    this.clienteService = clienteService;
  }

  async listar() {
    const data = await this.clienteService.listar();
    return { status: 200, data };
  }

  async criar({ body }) {
    const data = await this.clienteService.criar(body);
    return { status: 201, data };
  }

  async atualizar({ params, body }) {
    const data = await this.clienteService.atualizar(params[0], body);
    return { status: 200, data };
  }
}
