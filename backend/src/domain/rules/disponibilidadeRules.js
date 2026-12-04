import { ConflictError } from "../errors/AppError.js";

/**
 * Calcula o saldo livre de uma peça pela regra RN01:
 * livre = estoque - reservada no período - presa em ocorrências em aberto.
 */
export function calcularSaldoLivre(estoque, reservada, emOcorrencia) {
  return Number(estoque) - Number(reservada) - Number(emOcorrencia);
}

/**
 * Calcula o mínimo de estoque permitido sem violar reservas ativas nem ocorrências abertas.
 */
export function calcularEstoqueMinimoPermitido(picoReservado, emOcorrencia) {
  return Number(picoReservado) + Number(emOcorrencia);
}

/**
 * Valida se o novo estoque informado atende ao mínimo comprometido (RN01).
 */
export function validarAjusteEstoque(novaQuantidade, picoReservado, emOcorrencia) {
  const minimo = calcularEstoqueMinimoPermitido(picoReservado, emOcorrencia);
  if (novaQuantidade < minimo) {
    throw new ConflictError(
      `O estoque não pode ficar abaixo de ${minimo}: há ${picoReservado} em reservas ativas no mesmo período e ${emOcorrencia} em ocorrências em aberto.`
    );
  }
}

/**
 * Confere se todos os itens solicitados possuem saldo livre suficiente no período (RF04 / RN01).
 */
export function verificarDisponibilidadeItens(itensSolicitados, saldosPorPeca) {
  const necessidadePorPeca = new Map();

  for (const item of itensSolicitados) {
    const atual = necessidadePorPeca.get(item.id_peca) || 0;
    necessidadePorPeca.set(item.id_peca, atual + item.quantidade);
  }

  const faltas = [];
  for (const [idPeca, quantidadeNecessaria] of necessidadePorPeca.entries()) {
    const registro = saldosPorPeca.get(idPeca);
    if (!registro || registro.livre < quantidadeNecessaria) {
      let descricao = `Peça #${idPeca}`;
      let livre = 0;
      if (registro) {
        descricao = registro.descricao;
        livre = registro.livre;
      }
      faltas.push(`${descricao} (precisa ${quantidadeNecessaria}, livre ${livre})`);
    }
  }

  if (faltas.length > 0) {
    throw new ConflictError(`Itens indisponíveis no período: ${faltas.join("; ")}`);
  }
}

/**
 * Avalia quais kits têm todas as peças livres no período solicitado (RF04 / RN01).
 */
export function avaliarDisponibilidadeKits(composicoesKit, saldosPorPeca) {
  const mapaKits = new Map();

  for (const linha of composicoesKit) {
    const idKit = Number(linha.id_kit);
    if (!mapaKits.has(idKit)) {
      mapaKits.set(idKit, {
        id_kit: idKit,
        nome: linha.nome,
        faltam: [],
        disponivel: true,
      });
    }

    if (!linha.id_peca) {
      continue;
    }

    const kitAtual = mapaKits.get(idKit);
    const pecaSaldo = saldosPorPeca.get(Number(linha.id_peca));
    const quantidadeNecessaria = Number(linha.quantidade);

    if (pecaSaldo && pecaSaldo.livre < quantidadeNecessaria) {
      kitAtual.faltam.push(
        `${pecaSaldo.descricao} (precisa ${quantidadeNecessaria}, livre ${pecaSaldo.livre})`
      );
      kitAtual.disponivel = false;
    }
  }

  return Array.from(mapaKits.values());
}
