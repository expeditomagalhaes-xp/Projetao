import { ValidationError } from "../../domain/errors/AppError.js";
import {
  MOMENTOS_VALIDOS,
  TIPOS_OCORRENCIA_VALIDOS,
} from "../../domain/enums/domainEnums.js";
import {
  limparTexto,
  paraData,
  paraDataHora,
  paraIntPositivo,
} from "./commonValidators.js";

export function validarIdReserva(idBruto) {
  const id = paraIntPositivo(idBruto);
  if (!id) {
    throw new ValidationError("Número de reserva inválido.");
  }
  return id;
}

export function validarPeriodoConsulta(query) {
  const inicio = paraDataHora(query.inicio);
  const fim = paraDataHora(query.fim);
  if (!inicio || !fim) {
    throw new ValidationError("Informe início e fim do período (data e hora válidas).");
  }
  if (fim <= inicio) {
    throw new ValidationError("A devolução precisa ser depois da retirada.");
  }
  return { inicio, fim };
}

export function validarPayloadCriarReserva(body) {
  const idCliente = paraIntPositivo(body.id_cliente);
  if (!idCliente || !body.data_festa || !body.retirada || !body.devolucao) {
    throw new ValidationError("Preencha cliente, data da festa, retirada e devolução.");
  }

  const dataFesta = paraData(body.data_festa);
  const retirada = paraDataHora(body.retirada);
  const devolucao = paraDataHora(body.devolucao);
  if (!dataFesta || !retirada || !devolucao) {
    throw new ValidationError("Data ou horário inválido. Use AAAA-MM-DD e HH:MM.");
  }

  let kits = [];
  if (body.kits !== undefined) {
    kits = body.kits;
  }
  let pecas = [];
  if (body.pecas !== undefined) {
    pecas = body.pecas;
  }

  if (!Array.isArray(kits) || !Array.isArray(pecas)) {
    throw new ValidationError("Formato inválido para kits ou peças.");
  }

  const idsKits = [];
  for (const rawKit of kits) {
    const idKit = paraIntPositivo(rawKit);
    if (!idKit) {
      throw new ValidationError("Kit inválido na reserva.");
    }
    idsKits.push(idKit);
  }

  const pecasAvulsas = [];
  for (const peca of pecas) {
    let quantidadeBruta = 0;
    let idRaw = null;
    if (peca && typeof peca === "object") {
      quantidadeBruta = Number(peca.quantidade || 0);
      idRaw = peca.id_peca;
    }
    if (quantidadeBruta === 0) {
      continue;
    }
    const idPeca = paraIntPositivo(idRaw);
    const quantidade = paraIntPositivo(quantidadeBruta);
    if (!idPeca || !quantidade) {
      throw new ValidationError("Peça avulsa com identificador ou quantidade inválida.");
    }
    pecasAvulsas.push({ id_peca: idPeca, quantidade });
  }

  const observacao = limparTexto(body.observacao);
  if (observacao.length > 500) {
    throw new ValidationError("A observação pode ter no máximo 500 caracteres.");
  }

  return {
    idCliente,
    dataFesta,
    retirada,
    devolucao,
    idsKits,
    pecasAvulsas,
    observacao,
  };
}

export function validarPayloadObservacao(body) {
  const momento = limparTexto(body.momento);
  const texto = limparTexto(body.texto);

  if (!MOMENTOS_VALIDOS.has(momento)) {
    throw new ValidationError("Momento inválido. Use ATENDIMENTO, RETIRADA ou DEVOLUCAO.");
  }
  if (!texto) {
    throw new ValidationError("Escreva a observação.");
  }
  if (texto.length > 500) {
    throw new ValidationError("A observação pode ter no máximo 500 caracteres.");
  }

  return { momento, texto };
}

export function validarPayloadRetirada(body) {
  const condicoes = limparTexto(body.condicoes);
  const observacao = limparTexto(body.observacao);

  if (!condicoes) {
    throw new ValidationError("Informe as condições do contrato.");
  }
  if (condicoes.length > 5000) {
    throw new ValidationError("As condições do contrato excedem o tamanho permitido.");
  }
  if (observacao.length > 500) {
    throw new ValidationError("A observação pode ter no máximo 500 caracteres.");
  }

  return { condicoes, observacao };
}

export function validarPayloadDevolucao(body) {
  let ocorrenciasBrutas = [];
  if (body.ocorrencias !== undefined) {
    ocorrenciasBrutas = body.ocorrencias;
  }
  if (!Array.isArray(ocorrenciasBrutas)) {
    throw new ValidationError("Lista de ocorrências inválida.");
  }

  const observacao = limparTexto(body.observacao);
  if (observacao.length > 500) {
    throw new ValidationError("A observação pode ter no máximo 500 caracteres.");
  }

  const ocorrencias = [];
  for (const item of ocorrenciasBrutas) {
    let idRaw = null;
    let qtdRaw = null;
    let tipoRaw = "";
    let valorRaw = null;
    if (item && typeof item === "object") {
      idRaw = item.id_peca;
      qtdRaw = item.quantidade;
      tipoRaw = item.tipo;
      valorRaw = item.valor;
    }

    const idPeca = paraIntPositivo(idRaw);
    const quantidade = paraIntPositivo(qtdRaw);
    const tipo = limparTexto(tipoRaw);
    const valor = Number(valorRaw);

    if (!idPeca || !quantidade) {
      throw new ValidationError("Cada ocorrência precisa de peça válida e quantidade maior que zero.");
    }
    if (!TIPOS_OCORRENCIA_VALIDOS.has(tipo)) {
      throw new ValidationError("Tipo de ocorrência inválido. Use QUEBRADA ou FALTANDO.");
    }
    if (
      valorRaw === "" ||
      valorRaw === null ||
      valorRaw === undefined ||
      !Number.isFinite(valor) ||
      valor < 0
    ) {
      throw new ValidationError("Informe um valor válido (R$ 0 ou mais) passado ao cliente.");
    }

    ocorrencias.push({
      id_peca: idPeca,
      quantidade,
      tipo,
      valor,
    });
  }

  return { ocorrencias, observacao };
}
