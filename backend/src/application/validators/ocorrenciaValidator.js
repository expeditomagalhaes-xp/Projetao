import { ValidationError } from "../../domain/errors/AppError.js";
import { FORMAS_RESOLUCAO_VALIDAS } from "../../domain/enums/domainEnums.js";
import { limparTexto, paraIntPositivo } from "./commonValidators.js";

export function validarIdOcorrencia(idBruto) {
  const id = paraIntPositivo(idBruto);
  if (!id) {
    throw new ValidationError("Identificador de ocorrência inválido.");
  }
  return id;
}

export function validarPayloadResolucao(body) {
  const forma = limparTexto(body.forma);
  if (!FORMAS_RESOLUCAO_VALIDAS.has(forma)) {
    throw new ValidationError("Informe a forma de resolução: CONSERTADA ou REPOSTA.");
  }
  return { forma };
}
