import { ValidationError } from "../../domain/errors/AppError.js";
import { limparTexto, paraIntPositivo } from "./commonValidators.js";

export function validarIdKit(idBruto) {
  const id = paraIntPositivo(idBruto);
  if (!id) {
    throw new ValidationError("Identificador de kit inválido.");
  }
  return id;
}

export function validarPayloadKit(body) {
  const nome = limparTexto(body.nome);
  if (!nome) {
    throw new ValidationError("Informe o nome e ao menos uma peça.");
  }
  if (nome.length > 80) {
    throw new ValidationError("O nome do kit pode ter no máximo 80 caracteres.");
  }

  if (!Array.isArray(body.pecas) || body.pecas.length === 0) {
    throw new ValidationError("Informe o nome e ao menos uma peça.");
  }

  const vistos = new Set();
  const pecas = [];

  for (const item of body.pecas) {
    let idRaw = null;
    let qtdRaw = null;
    if (item && typeof item === "object") {
      idRaw = item.id_peca;
      qtdRaw = item.quantidade;
    }

    const idPeca = paraIntPositivo(idRaw);
    const quantidade = paraIntPositivo(qtdRaw);
    if (!idPeca || !quantidade) {
      throw new ValidationError(
        "Cada peça do kit precisa de identificador válido e quantidade maior que zero."
      );
    }
    if (vistos.has(idPeca)) {
      throw new ValidationError("Não repita a mesma peça na composição do kit.");
    }
    vistos.add(idPeca);
    pecas.push({ id_peca: idPeca, quantidade });
  }

  return { nome, pecas };
}
