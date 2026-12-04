export class ResumoService {
  constructor(reservaRepository, ocorrenciaRepository) {
    this.reservaRepository = reservaRepository;
    this.ocorrenciaRepository = ocorrenciaRepository;
  }

  async obterResumo() {
    const [status, proximas, devolucoes, ocorrenciasAbertas] = await Promise.all([
      this.reservaRepository.obterContagemPorStatus(),
      this.reservaRepository.listarProximasRetiradas(5),
      this.reservaRepository.listarProximasDevolucoes(5),
      this.ocorrenciaRepository.contarAbertas(),
    ]);

    return {
      status,
      proximas,
      devolucoes,
      ocorrenciasAbertas,
    };
  }
}
