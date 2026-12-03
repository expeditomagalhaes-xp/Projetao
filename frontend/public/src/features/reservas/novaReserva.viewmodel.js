import { hojeSql } from "../../shared/utils/dateUtils.js";

export function formatarRetirada(rascunho) {
  return `${rascunho.retData} ${rascunho.retHora}:00`;
}

export function formatarDevolucao(rascunho) {
  return `${rascunho.devData} ${rascunho.devHora}:00`;
}

export class NovaReservaViewModel {
  constructor(model) {
    this.model = model;
  }

  validarPeriodo(rascunho) {
    const hoje = hojeSql();
    const ret = formatarRetirada(rascunho);
    const dev = formatarDevolucao(rascunho);

    if (
      !rascunho.festa ||
      !rascunho.retData ||
      !rascunho.devData ||
      !rascunho.retHora ||
      !rascunho.devHora
    ) {
      return "Preencha a data da festa, a retirada e a devolução.";
    }
    if (rascunho.festa < hoje) {
      return "A data da festa não pode ser anterior a hoje.";
    }
    if (rascunho.retData < hoje) {
      return "A retirada não pode ser marcada para um dia que já passou.";
    }
    if (dev <= ret) {
      return "A devolução precisa ser depois da retirada.";
    }
    if (rascunho.festa < rascunho.retData || rascunho.festa > rascunho.devData) {
      return "A data da festa precisa estar entre a retirada e a devolução.";
    }
    return "";
  }

  async carregarItens(rascunho) {
    const { disponibilidade, kits } = await this.model.carregarDadosSelecaoItens(
      formatarRetirada(rascunho),
      formatarDevolucao(rascunho)
    );
    rascunho.disp = disponibilidade;
    return { disponibilidade, kits };
  }

  async carregarClientes() {
    return this.model.carregarClientes();
  }

  async carregarRevisao() {
    return this.model.carregarRevisao();
  }

  async registrarReserva(rascunho) {
    const pecas = Object.entries(rascunho.pecas).map(([idPeca, quantidade]) => ({
      id_peca: Number(idPeca),
      quantidade,
    }));

    return this.model.criar({
      id_cliente: rascunho.id_cliente,
      data_festa: rascunho.festa,
      retirada: formatarRetirada(rascunho),
      devolucao: formatarDevolucao(rascunho),
      kits: rascunho.kits,
      pecas,
      observacao: rascunho.observacao.trim(),
    });
  }
}
