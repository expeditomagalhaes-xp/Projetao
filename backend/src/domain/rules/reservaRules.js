import { ConflictError, ValidationError } from "../errors/AppError.js";
import { MOMENTO_OBSERVACAO, STATUS_RESERVA } from "../enums/domainEnums.js";

/**
 * Valida regras temporais da reserva (data da festa, retirada e devolução).
 */
export function validarPeriodoReserva({ dataFesta, retirada, devolucao, hoje }) {
  if (devolucao <= retirada) {
    throw new ValidationError("A devolução precisa ser depois da retirada.");
  }

  const diaRetirada = retirada.slice(0, 10);
  const diaDevolucao = devolucao.slice(0, 10);

  if (dataFesta < diaRetirada || dataFesta > diaDevolucao) {
    throw new ValidationError("A data da festa precisa estar entre a retirada e a devolução.");
  }

  if (dataFesta < hoje) {
    throw new ValidationError("A data da festa não pode ser anterior a hoje.");
  }

  if (diaRetirada < hoje) {
    throw new ValidationError("A retirada não pode ser marcada para um dia que já passou.");
  }
}

/**
 * Verifica se o momento da observação é compatível com o status atual da reserva (RF06 / RN03).
 */
export function validarMomentoObservacaoParaStatus(momento, statusReserva) {
  if (momento === MOMENTO_OBSERVACAO.RETIRADA && statusReserva === STATUS_RESERVA.RESERVADA) {
    throw new ConflictError("A retirada ainda não aconteceu; use o momento Atendimento.");
  }

  if (
    momento === MOMENTO_OBSERVACAO.DEVOLUCAO &&
    (statusReserva === STATUS_RESERVA.RESERVADA || statusReserva === STATUS_RESERVA.RETIRADA)
  ) {
    throw new ConflictError("A devolução ainda não aconteceu; use outro momento.");
  }
}

/**
 * Garante que apenas reservas em status RESERVADA podem ser retiradas (RN03 / RN04).
 */
export function validarPodeRetirar(statusReserva) {
  if (statusReserva !== STATUS_RESERVA.RESERVADA) {
    throw new ConflictError(`A reserva está ${statusReserva} e não pode ser retirada.`);
  }
}

/**
 * Garante que apenas reservas em status RETIRADA podem ser devolvidas (RN03 / RN05).
 */
export function validarPodeDevolver(statusReserva) {
  if (statusReserva !== STATUS_RESERVA.RETIRADA) {
    throw new ConflictError(
      `A reserva está ${statusReserva}; só reservas retiradas podem ser devolvidas.`
    );
  }
}

/**
 * Valida que as ocorrências informadas na devolução não excedem as peças retiradas (RF12 / RN05).
 */
export function validarOcorrenciasDevolucao(ocorrencias, quantidadesRetiradasPorPeca) {
  const acumuladoPorPeca = new Map();

  for (const ocorrencia of ocorrencias) {
    const acumuladoAtual = acumuladoPorPeca.get(ocorrencia.id_peca) || 0;
    const novoAcumulado = acumuladoAtual + ocorrencia.quantidade;
    acumuladoPorPeca.set(ocorrencia.id_peca, novoAcumulado);

    const totalSaiu = quantidadesRetiradasPorPeca.get(ocorrencia.id_peca) || 0;
    if (totalSaiu === 0 || novoAcumulado > totalSaiu) {
      throw new ValidationError(
        "Ocorrência com peça ou quantidade maior do que saiu na lista de reserva."
      );
    }
  }
}

/**
 * Define o novo status da reserva após conferência da devolução (RN03 / RN05).
 */
export function definirStatusAposDevolucao(quantidadeOcorrencias) {
  if (quantidadeOcorrencias > 0) {
    return STATUS_RESERVA.DEVOLVIDA_COM_OCORRENCIA;
  }
  return STATUS_RESERVA.DEVOLVIDA;
}
