import { ValidationError } from "../../domain/errors/AppError.js";
import { limparTexto, paraIntNaoNegativo, paraIntPositivo } from "./commonValidators.js";

export function validarIdPeca(idBruto) {
  const id = paraIntPositivo(idBruto);
  if (!id) {
    throw new ValidationError("Identificador de peça inválido.");
  }
  return id;
}

export function validarPayloadPeca(body) {
  const descricao = limparTexto(body.descricao);
  const quantidadeEstoque = paraIntNaoNegativo(body.quantidade_estoque);

  if (!descricao || quantidadeEstoque === null) {
    throw new ValidationError("Informe descrição e estoque inteiro (0 ou mais).");
  }
  if (descricao.length > 150) {
    throw new ValidationError("A descrição da peça pode ter no máximo 150 caracteres.");
  }

  return {
    descricao,
    quantidade_estoque: quantidadeEstoque,
  };
}
