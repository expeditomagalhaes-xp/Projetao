import { ConflictError, ValidationError } from "../errors/AppError.js";
import { FORMA_RESOLUCAO, TIPO_OCORRENCIA } from "../enums/domainEnums.js";

/**
 * Aplica a regra RN06 ao encerramento de ocorrência:
 * - Ocorrência já resolvida não pode ser encerrada novamente.
 * - Apenas peças QUEBRADA podem ser encerradas como CONSERTADA; peças FALTANDO exigem REPOSTA.
 */
export function validarResolucaoOcorrencia(ocorrencia, formaResolucao) {
  if (ocorrencia.resolvida) {
    throw new ConflictError("Essa ocorrência já foi encerrada.");
  }

  if (formaResolucao === FORMA_RESOLUCAO.CONSERTADA && ocorrencia.tipo !== TIPO_OCORRENCIA.QUEBRADA) {
    throw new ValidationError(
      "Só peça quebrada pode ser consertada; peça que faltou precisa ser reposta."
    );
  }
}
