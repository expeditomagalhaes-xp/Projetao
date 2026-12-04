import { dataCurta } from "./dateUtils.js";
import { escapeHtml } from "../security/sanitizer.js";

export const STATUS = Object.freeze({
  RESERVADA: "Reservada",
  RETIRADA: "Retirada",
  DEVOLVIDA: "Devolvida",
  DEVOLVIDA_COM_OCORRENCIA: "Com ocorrência",
});

export const MOMENTO = Object.freeze({
  ATENDIMENTO: "Atendimento",
  RETIRADA: "Retirada",
  DEVOLUCAO: "Devolução",
});

export const FORMA_RESOLUCAO = Object.freeze({
  CONSERTADA: "consertada",
  REPOSTA: "reposta",
});

export const CONDICOES_CONTRATO_PADRAO =
  "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.";

export function textoResolucao(ocorrencia) {
  let rotulo = "resolvida";
  if (FORMA_RESOLUCAO[ocorrencia.forma_resolucao]) {
    rotulo = FORMA_RESOLUCAO[ocorrencia.forma_resolucao];
  }
  return `${rotulo} em ${dataCurta(ocorrencia.data_resolucao)}`;
}

export function dinheiro(valor) {
  let numero = 0;
  if (valor !== null && valor !== undefined) {
    numero = Number(valor);
  }
  return numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function plural(quantidade, singular, pluralTexto) {
  let termo = pluralTexto;
  if (quantidade === 1) {
    termo = singular;
  }
  return `${quantidade} ${termo}`;
}

export function tagStatus(status) {
  let rotulo = status;
  if (STATUS[status]) {
    rotulo = STATUS[status];
  }
  return `<span class="tag ${escapeHtml(status)}">${escapeHtml(rotulo)}</span>`;
}
