import { NotFoundError, ValidationError } from "../../domain/errors/AppError.js";
import { MOMENTO_OBSERVACAO } from "../../domain/enums/domainEnums.js";
import { verificarDisponibilidadeItens } from "../../domain/rules/disponibilidadeRules.js";
import {
  definirStatusAposDevolucao,
  validarMomentoObservacaoParaStatus,
  validarOcorrenciasDevolucao,
  validarPeriodoReserva,
  validarPodeDevolver,
  validarPodeRetirar,
} from "../../domain/rules/reservaRules.js";
import {
  validarIdReserva,
  validarPayloadCriarReserva,
  validarPayloadDevolucao,
  validarPayloadObservacao,
  validarPayloadRetirada,
} from "../validators/reservaValidator.js";

export class ReservaService {
  constructor({
    reservaRepository,
    clienteRepository,
    kitRepository,
    pecaRepository,
    contratoRepository,
    observacaoRepository,
    ocorrenciaRepository,
    runInTransaction,
  }) {
    this.reservaRepository = reservaRepository;
    this.clienteRepository = clienteRepository;
    this.kitRepository = kitRepository;
    this.pecaRepository = pecaRepository;
    this.contratoRepository = contratoRepository;
    this.observacaoRepository = observacaoRepository;
    this.ocorrenciaRepository = ocorrenciaRepository;
    this.runInTransaction = runInTransaction;
  }

  async listar(query) {
    return this.reservaRepository.listar({
      status: query.status,
      idCliente: query.id_cliente,
      cliente: query.cliente,
      inicio: query.inicio,
      fim: query.fim,
    });
  }

  async buscarDetalhe(idBruto) {
    const idReserva = validarIdReserva(idBruto);
    const reserva = await this.reservaRepository.buscarCabecalhoPorId(idReserva);
    if (!reserva) {
      throw new NotFoundError("Reserva não encontrada.");
    }

    const [itens, contrato, observacoes, ocorrencias] = await Promise.all([
      this.reservaRepository.listarItensDaReserva(idReserva),
      this.contratoRepository.buscarPorReserva(idReserva),
      this.observacaoRepository.listarPorReserva(idReserva),
      this.ocorrenciaRepository.listarPorReserva(idReserva),
    ]);

    return {
      reserva,
      itens,
      contrato,
      observacoes,
      ocorrencias,
    };
  }

  async criar(body) {
    const payload = validarPayloadCriarReserva(body);

    return this.runInTransaction(async (conn) => {
      const cliente = await this.clienteRepository.buscarPorId(payload.idCliente, conn);
      if (!cliente) {
        throw new NotFoundError("Cliente não encontrado.");
      }

      const hoje = await this.reservaRepository.obterDataAtualBanco(conn);
      validarPeriodoReserva({
        dataFesta: payload.dataFesta,
        retirada: payload.retirada,
        devolucao: payload.devolucao,
        hoje,
      });

      const itens = await this.#montarItensReserva(payload.idsKits, payload.pecasAvulsas, conn);

      const idsUnicosPecas = [...new Set(itens.map((item) => item.id_peca))];
      const pecasTravadas = await this.pecaRepository.travarPecasParaAtualizacao(
        idsUnicosPecas,
        conn
      );
      if (pecasTravadas.length !== idsUnicosPecas.length) {
        throw new NotFoundError("Uma ou mais peças selecionadas não foram encontradas no cadastro.");
      }

      const saldos = await this.pecaRepository.calcularSaldoPeriodo(
        payload.retirada,
        payload.devolucao,
        conn
      );
      const saldosPorPeca = new Map();
      for (const saldoPeca of saldos) {
        saldosPorPeca.set(saldoPeca.id_peca, saldoPeca);
      }

      verificarDisponibilidadeItens(itens, saldosPorPeca);

      const idReserva = await this.reservaRepository.criarReservaComItens(
        {
          idCliente: payload.idCliente,
          dataFesta: payload.dataFesta,
          retirada: payload.retirada,
          devolucao: payload.devolucao,
          itens,
        },
        conn
      );

      if (payload.observacao) {
        await this.observacaoRepository.criar(
          idReserva,
          MOMENTO_OBSERVACAO.ATENDIMENTO,
          payload.observacao,
          conn
        );
      }

      return { id_reserva: idReserva };
    }, "READ COMMITTED");
  }

  async adicionarObservacao(idBruto, body) {
    const idReserva = validarIdReserva(idBruto);
    const { momento, texto } = validarPayloadObservacao(body);

    const statusAtual = await this.reservaRepository.buscarStatus(idReserva);
    if (!statusAtual) {
      throw new NotFoundError("Reserva não encontrada.");
    }

    validarMomentoObservacaoParaStatus(momento, statusAtual);
    await this.observacaoRepository.criar(idReserva, momento, texto);
    return { ok: true };
  }

  async registrarRetirada(idBruto, body) {
    const idReserva = validarIdReserva(idBruto);
    const { condicoes, observacao } = validarPayloadRetirada(body);

    return this.runInTransaction(async (conn) => {
      const statusAtual = await this.reservaRepository.buscarStatusParaAtualizacao(idReserva, conn);
      if (!statusAtual) {
        throw new NotFoundError("Reserva não encontrada.");
      }

      validarPodeRetirar(statusAtual);

      await this.contratoRepository.criar(idReserva, condicoes, conn);
      await this.reservaRepository.atualizarStatus(idReserva, "RETIRADA", conn);

      if (observacao) {
        await this.observacaoRepository.criar(
          idReserva,
          MOMENTO_OBSERVACAO.RETIRADA,
          observacao,
          conn
        );
      }

      return { ok: true };
    });
  }

  async registrarDevolucao(idBruto, body) {
    const idReserva = validarIdReserva(idBruto);
    const { ocorrencias, observacao } = validarPayloadDevolucao(body);

    return this.runInTransaction(async (conn) => {
      const statusAtual = await this.reservaRepository.buscarStatusParaAtualizacao(idReserva, conn);
      if (!statusAtual) {
        throw new NotFoundError("Reserva não encontrada.");
      }

      validarPodeDevolver(statusAtual);

      const quantidadesRetiradas = await this.reservaRepository.somarQuantidadesPorPeca(
        idReserva,
        conn
      );
      validarOcorrenciasDevolucao(ocorrencias, quantidadesRetiradas);

      for (const ocorrencia of ocorrencias) {
        await this.ocorrenciaRepository.criar(idReserva, ocorrencia, conn);
      }

      const novoStatus = definirStatusAposDevolucao(ocorrencias.length);
      await this.reservaRepository.atualizarStatus(idReserva, novoStatus, conn);

      if (observacao) {
        await this.observacaoRepository.criar(
          idReserva,
          MOMENTO_OBSERVACAO.DEVOLUCAO,
          observacao,
          conn
        );
      }

      return { ok: true, status: novoStatus };
    });
  }

  async #montarItensReserva(idsKits, pecasAvulsas, conn) {
    const itens = [];

    for (const idKit of idsKits) {
      const composicao = await this.kitRepository.buscarComposicaoPorId(idKit, conn);
      if (!composicao) {
        throw new NotFoundError(`Kit nº ${idKit} não encontrado.`);
      }
      for (const itemKit of composicao) {
        itens.push({
          id_peca: itemKit.id_peca,
          id_kit: idKit,
          quantidade: itemKit.quantidade,
        });
      }
    }

    for (const pecaAvulsa of pecasAvulsas) {
      itens.push({
        id_peca: pecaAvulsa.id_peca,
        id_kit: null,
        quantidade: pecaAvulsa.quantidade,
      });
    }

    if (itens.length === 0) {
      throw new ValidationError("Escolha ao menos um kit ou uma peça.");
    }

    return itens;
  }
}
