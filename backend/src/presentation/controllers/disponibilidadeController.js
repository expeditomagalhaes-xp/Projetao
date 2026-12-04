export class DisponibilidadeController {
  constructor(disponibilidadeService) {
    this.disponibilidadeService = disponibilidadeService;
  }

  async consultar({ query }) {
    const data = await this.disponibilidadeService.consultar(query);
    return { status: 200, data };
  }
}
