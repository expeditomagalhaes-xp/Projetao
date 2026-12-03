export function criarRascunhoVazio() {
  return {
    etapa: 1,
    festa: "",
    retData: "",
    retHora: "15:00",
    devData: "",
    devHora: "17:00",
    kits: [],
    pecas: {},
    id_cliente: null,
    observacao: "",
    disp: null,
  };
}

let rascunhoAtual = null;

export function obterRascunho() {
  if (!rascunhoAtual) {
    rascunhoAtual = criarRascunhoVazio();
  }
  return rascunhoAtual;
}

export function definirRascunho(novoRascunho) {
  rascunhoAtual = novoRascunho;
}

export function limparRascunho() {
  rascunhoAtual = null;
}
