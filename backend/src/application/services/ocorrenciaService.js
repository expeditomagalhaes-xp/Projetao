import { NotFoundError } from "../../domain/errors/AppError.js";
import { validarResolucaoOcorrencia } from "../../domain/rules/ocorrenciaRules.js";
import {
  validarIdOcorrencia,
  validarPayloadResolucao,
} from "../validators/ocorrenciaValidator.js";

export class OcorrenciaService {
  constructor(ocorrenciaRepository, runInTransaction) {
    this.ocorrenciaRepository = ocorrenciaRepository;
    this.runInTransaction = runInTransaction;
  }

  async listar(query) {
    return this.ocorrenciaRepository.listar({
      situacao: query.situacao,
      cliente: query.cliente,
      peca: query.peca,
    });
  }

  async resolver(idBruto, body) {
    const idOcorrencia = validarIdOcorrencia(idBruto);
    const { forma } = validarPayloadResolucao(body);

    return this.runInTransaction(async (conn) => {
      const ocorrencia = await this.ocorrenciaRepository.buscarPorIdParaAtualizacao(
        idOcorrencia,
        conn
      );
      if (!ocorrencia) {
        throw new NotFoundError("Ocorrência não encontrada.");
      }

      validarResolucaoOcorrencia(ocorrencia, forma);
      await this.ocorrenciaRepository.marcarComoResolvida(idOcorrencia, forma, conn);
      return { ok: true };
    });
  }
}
