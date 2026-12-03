import { NotFoundError } from "../../domain/errors/AppError.js";
import { validarAjusteEstoque } from "../../domain/rules/disponibilidadeRules.js";
import { validarIdPeca, validarPayloadPeca } from "../validators/pecaValidator.js";

export class PecaService {
  constructor(pecaRepository) {
    this.pecaRepository = pecaRepository;
  }

  async listar() {
    return this.pecaRepository.listarTodasComOcorrencia();
  }

  async criar(body) {
    const dados = validarPayloadPeca(body);
    const idPeca = await this.pecaRepository.criar(dados);
    return { id_peca: idPeca };
  }

  async atualizar(idBruto, body) {
    const idPeca = validarIdPeca(idBruto);
    const dados = validarPayloadPeca(body);

    const pico = await this.pecaRepository.calcularPicoReservado(idPeca);
    const emOcorrencia = await this.pecaRepository.somarOcorrenciasAbertas(idPeca);
    validarAjusteEstoque(dados.quantidade_estoque, pico, emOcorrencia);

    const atualizada = await this.pecaRepository.atualizar(idPeca, dados);
    if (!atualizada) {
      throw new NotFoundError("Peça não encontrada.");
    }

    return { ok: true };
  }
}
