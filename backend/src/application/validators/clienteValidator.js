import { ValidationError } from "../../domain/errors/AppError.js";
import { extrairDigitos, limparTexto, paraIntPositivo } from "./commonValidators.js";

export function validarIdCliente(idBruto) {
  const id = paraIntPositivo(idBruto);
  if (!id) {
    throw new ValidationError("Identificador de cliente inválido.");
  }
  return id;
}

export function validarPayloadCliente(body) {
  const nome = limparTexto(body.nome);
  const telefone = limparTexto(body.telefone);
  const instagramBruto = limparTexto(body.instagram);

  if (!nome || !telefone) {
    throw new ValidationError("Nome e telefone são obrigatórios.");
  }
  if (nome.length > 100) {
    throw new ValidationError("O nome do cliente pode ter no máximo 100 caracteres.");
  }
  if (telefone.length > 20) {
    throw new ValidationError("O telefone pode ter no máximo 20 caracteres.");
  }
  if (extrairDigitos(telefone).length < 10) {
    throw new ValidationError("Informe um telefone válido, com DDD (10 ou 11 dígitos).");
  }
  if (instagramBruto.length > 60) {
    throw new ValidationError("O perfil do Instagram pode ter no máximo 60 caracteres.");
  }

  let instagram = null;
  if (instagramBruto) {
    instagram = instagramBruto;
  }

  return { nome, telefone, instagram };
}
