import { ValidationError } from "../../domain/errors/AppError.js";

const CHAVES_PROIBIDAS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Remove ou rejeita chaves associadas a prototype pollution em objetos JSON.
 */
export function sanitizarObjetoSeguro(valor) {
  if (Array.isArray(valor)) {
    return valor.map((item) => sanitizarObjetoSeguro(item));
  }
  if (valor === null || typeof valor !== "object") {
    return valor;
  }

  const seguro = {};
  for (const [chave, conteudo] of Object.entries(valor)) {
    if (CHAVES_PROIBIDAS.has(chave)) {
      throw new ValidationError("Campo não permitido no corpo da requisição.");
    }
    seguro[chave] = sanitizarObjetoSeguro(conteudo);
  }
  return seguro;
}

export function paraIntPositivo(valor) {
  const numero = Number(valor);
  if (Number.isInteger(numero) && numero > 0) {
    return numero;
  }
  return null;
}

export function paraIntNaoNegativo(valor) {
  if (valor === "" || valor === null || valor === undefined) {
    return null;
  }
  const numero = Number(valor);
  if (Number.isInteger(numero) && numero >= 0) {
    return numero;
  }
  return null;
}

export function dataReal(ano, mes, dia) {
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia
  );
}

export function paraData(valor) {
  let texto = "";
  if (valor !== null && valor !== undefined) {
    texto = String(valor).trim();
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!match) {
    return null;
  }
  if (!dataReal(Number(match[1]), Number(match[2]), Number(match[3]))) {
    return null;
  }
  return match[0];
}

export function paraDataHora(valor) {
  let texto = "";
  if (valor !== null && valor !== undefined) {
    texto = String(valor).trim();
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(texto);
  if (!match) {
    return null;
  }

  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  const hora = Number(match[4]);
  const minuto = Number(match[5]);
  let segundoTexto = "00";
  if (match[6]) {
    segundoTexto = match[6];
  }
  const segundo = Number(segundoTexto);

  if (!dataReal(ano, mes, dia) || hora > 23 || minuto > 59 || segundo > 59) {
    return null;
  }

  return `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}:${segundoTexto}`;
}

export function extrairDigitos(valor) {
  let texto = "";
  if (valor !== null && valor !== undefined) {
    texto = String(valor);
  }
  return texto.replace(/\D/g, "");
}

export function limparTexto(valor) {
  if (valor === null || valor === undefined) {
    return "";
  }
  return String(valor).trim();
}
