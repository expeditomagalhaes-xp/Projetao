import { avaliarDisponibilidadeKits } from "../../domain/rules/disponibilidadeRules.js";
import { validarPeriodoConsulta } from "../validators/reservaValidator.js";

export class DisponibilidadeService {
  constructor(pecaRepository, kitRepository) {
    this.pecaRepository = pecaRepository;
    this.kitRepository = kitRepository;
  }

  async consultar(query) {
    const { inicio, fim } = validarPeriodoConsulta(query);
    const pecas = await this.pecaRepository.calcularSaldoPeriodo(inicio, fim);

    const saldosPorPeca = new Map();
    for (const peca of pecas) {
      saldosPorPeca.set(peca.id_peca, peca);
    }

    const composicoesKit = await this.kitRepository.listarComposicoesDisponibilidade();
    const kits = avaliarDisponibilidadeKits(composicoesKit, saldosPorPeca);

    return { pecas, kits };
  }
}
