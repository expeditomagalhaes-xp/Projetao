import { dataCurta, dataHora } from "../../shared/utils/dateUtils.js";

const ETAPA_POR_STATUS = Object.freeze({
  RESERVADA: 1,
  RETIRADA: 2,
  DEVOLVIDA: 3,
  DEVOLVIDA_COM_OCORRENCIA: 3,
});

export function gerarTextoListaReserva(reserva, itens) {
  const grupos = {};
  for (const item of itens) {
    if (!grupos[item.origem]) {
      grupos[item.origem] = [];
    }
    grupos[item.origem].push(item);
  }

  const cabecalho = [
    `Pegue e Monte · Reserva nº ${reserva.id_reserva}`,
    `Cliente: ${reserva.cliente}`,
    `Festa: ${dataCurta(reserva.data_festa)}`,
    `Retirada: ${dataHora(reserva.data_hora_retirada)}`,
    `Devolução: ${dataHora(reserva.data_hora_devolucao)}`,
  ].join("\n");

  const blocos = Object.entries(grupos)
    .map(([origem, lista]) => {
      const linhas = lista.map((i) => `- ${i.quantidade}x ${i.descricao}`).join("\n");
      return `${origem}:\n${linhas}`;
    })
    .join("\n\n");

  return `${cabecalho}\n\n${blocos}`;
}

export class DetalheReservaViewModel {
  constructor(model) {
    this.model = model;
  }

  async carregar(idReserva) {
    const detalhe = await this.model.buscarDetalhe(idReserva);
    const r = detalhe.reserva;

    const etapa = ETAPA_POR_STATUS[r.status] || 1;
    const grupos = {};
    for (const item of detalhe.itens) {
      if (!grupos[item.origem]) {
        grupos[item.origem] = [];
      }
      grupos[item.origem].push(item);
    }

    const totalPecas = detalhe.itens.reduce((soma, item) => soma + item.quantidade, 0);

    let momentoPadrao = "DEVOLUCAO";
    if (r.status === "RESERVADA") {
      momentoPadrao = "ATENDIMENTO";
    } else if (r.status === "RETIRADA") {
      momentoPadrao = "RETIRADA";
    }

    const momentoPermitido = (momento) => {
      if (momento === "ATENDIMENTO") {
        return true;
      }
      if (momento === "RETIRADA") {
        return r.status !== "RESERVADA";
      }
      if (momento === "DEVOLUCAO") {
        return r.status.startsWith("DEVOLVIDA");
      }
      return false;
    };

    return {
      detalhe,
      etapa,
      grupos,
      totalPecas,
      momentoPadrao,
      momentoPermitido,
    };
  }

  async salvarObservacao(idReserva, momento, texto) {
    return this.model.adicionarObservacao(idReserva, { momento, texto });
  }
}
