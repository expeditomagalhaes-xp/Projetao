export class ReservaController {
  constructor(reservaService) {
    this.reservaService = reservaService;
  }

  async listar({ query }) {
    const data = await this.reservaService.listar(query);
    return { status: 200, data };
  }

  async buscarDetalhe({ params }) {
    const data = await this.reservaService.buscarDetalhe(params[0]);
    return { status: 200, data };
  }

  async criar({ body }) {
    const data = await this.reservaService.criar(body);
    return { status: 201, data };
  }

  async adicionarObservacao({ params, body }) {
    const data = await this.reservaService.adicionarObservacao(params[0], body);
    return { status: 201, data };
  }

  async registrarRetirada({ params, body }) {
    const data = await this.reservaService.registrarRetirada(params[0], body);
    return { status: 200, data };
  }

  async registrarDevolucao({ params, body }) {
    const data = await this.reservaService.registrarDevolucao(params[0], body);
    return { status: 200, data };
  }
}
