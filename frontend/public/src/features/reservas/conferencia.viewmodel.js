export function consolidarPecasPorItem(itens) {
  const mapa = {};
  for (const item of itens) {
    if (!mapa[item.id_peca]) {
      mapa[item.id_peca] = {
        id_peca: item.id_peca,
        descricao: item.descricao,
        quantidade: 0,
      };
    }
    mapa[item.id_peca].quantidade += item.quantidade;
  }
  return Object.values(mapa).sort((a, b) => a.descricao.localeCompare(b.descricao));
}

export function converterNumeroDecimal(valor) {
  const limpo = String(valor ?? "")
    .trim()
    .replace(/[^\d,.-]/g, "")
    .replace(/\.(?=\d{3})/g, "")
    .replace(",", ".");
  if (limpo === "") {
    return NaN;
  }
  return Number(limpo);
}

export class ConferenciaViewModel {
  constructor(model) {
    this.model = model;
  }

  async carregarReserva(idReserva) {
    return this.model.buscarDetalhe(idReserva);
  }

  async registrarRetirada(idReserva, condicoes, observacao) {
    return this.model.registrarRetirada(idReserva, { condicoes, observacao });
  }

  async registrarDevolucao(idReserva, ocorrencias, observacao) {
    return this.model.registrarDevolucao(idReserva, { ocorrencias, observacao });
  }

  validarEstadoDevolucao(listaPecas, estadoPorPeca) {
    const ocorrencias = [];
    let erro = "";

    for (const peca of listaPecas) {
      const e = estadoPorPeca[peca.id_peca];
      if (!e || !e.problema) {
        continue;
      }

      if (e.quebradas + e.faltando > peca.quantidade) {
        erro = `${peca.descricao}: total com problema passa do que saiu`;
      }

      if (e.quebradas > 0) {
        const valorQuebradas = converterNumeroDecimal(e.vQ);
        if (!Number.isFinite(valorQuebradas) || valorQuebradas < 0) {
          if (!erro) {
            erro = `Informe o valor das quebradas de ${peca.descricao}`;
          }
        }
        ocorrencias.push({
          id_peca: peca.id_peca,
          tipo: "QUEBRADA",
          quantidade: e.quebradas,
          valor: valorQuebradas,
        });
      }

      if (e.faltando > 0) {
        const valorFaltando = converterNumeroDecimal(e.vF);
        if (!Number.isFinite(valorFaltando) || valorFaltando < 0) {
          if (!erro) {
            erro = `Informe o valor das que faltaram de ${peca.descricao}`;
          }
        }
        ocorrencias.push({
          id_peca: peca.id_peca,
          tipo: "FALTANDO",
          quantidade: e.faltando,
          valor: valorFaltando,
        });
      }

      if (e.quebradas === 0 && e.faltando === 0 && !erro) {
        erro = `Informe quantas unidades de ${peca.descricao} tiveram problema`;
      }
    }

    const valorTotal = ocorrencias.reduce((soma, item) => {
      if (Number.isFinite(item.valor)) {
        return soma + item.valor;
      }
      return soma;
    }, 0);

    return { ocorrencias, erro, valorTotal };
  }
}
