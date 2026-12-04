import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  avaliarDisponibilidadeKits,
  calcularEstoqueMinimoPermitido,
  calcularSaldoLivre,
  validarAjusteEstoque,
  verificarDisponibilidadeItens,
} from "../../src/domain/rules/disponibilidadeRules.js";
import {
  definirStatusAposDevolucao,
  validarMomentoObservacaoParaStatus,
  validarOcorrenciasDevolucao,
  validarPeriodoReserva,
  validarPodeDevolver,
  validarPodeRetirar,
} from "../../src/domain/rules/reservaRules.js";
import { validarResolucaoOcorrencia } from "../../src/domain/rules/ocorrenciaRules.js";
import { ConflictError, ValidationError } from "../../src/domain/errors/AppError.js";

describe("Regras de Disponibilidade (RN01)", () => {
  it("calcula saldo livre descontando reservadas e ocorrencias", () => {
    assert.equal(calcularSaldoLivre(10, 4, 2), 4);
    assert.equal(calcularSaldoLivre(1, 1, 0), 0);
  });

  it("impede ajuste de estoque abaixo do pico reservado mais ocorrencias", () => {
    assert.equal(calcularEstoqueMinimoPermitido(3, 2), 5);
    assert.throws(() => validarAjusteEstoque(4, 3, 2), ConflictError);
    assert.doesNotThrow(() => validarAjusteEstoque(5, 3, 2));
  });

  it("bloqueia reserva quando falta saldo para algum item", () => {
    const saldos = new Map([
      [1, { id_peca: 1, descricao: "Castelo de MDF", livre: 0 }],
      [2, { id_peca: 2, descricao: "Boleira", livre: 4 }],
    ]);

    assert.throws(
      () => verificarDisponibilidadeItens([{ id_peca: 1, quantidade: 1 }], saldos),
      ConflictError
    );

    assert.doesNotThrow(() =>
      verificarDisponibilidadeItens([{ id_peca: 2, quantidade: 2 }], saldos)
    );
  });

  it("avalia kits disponíveis e lista motivos dos indisponíveis", () => {
    const saldos = new Map([
      [1, { id_peca: 1, descricao: "Castelo de MDF", livre: 0 }],
      [2, { id_peca: 2, descricao: "Boleira", livre: 3 }],
    ]);

    const kits = avaliarDisponibilidadeKits(
      [
        { id_kit: 1, nome: "Kit Jardim", id_peca: 2, quantidade: 2 },
        { id_kit: 2, nome: "Kit Princesa", id_peca: 1, quantidade: 1 },
      ],
      saldos
    );

    assert.equal(kits[0].disponivel, true);
    assert.equal(kits[1].disponivel, false);
    assert.match(kits[1].faltam[0], /Castelo de MDF/);
  });
});

describe("Regras de Reserva (RN03, RN04, RN05)", () => {
  it("valida período da reserva e datas relativas a hoje", () => {
    assert.doesNotThrow(() =>
      validarPeriodoReserva({
        dataFesta: "2026-12-13",
        retirada: "2026-12-12 15:00:00",
        devolucao: "2026-12-14 17:00:00",
        hoje: "2026-12-06",
      })
    );

    assert.throws(
      () =>
        validarPeriodoReserva({
          dataFesta: "2026-12-13",
          retirada: "2026-12-14 15:00:00",
          devolucao: "2026-12-12 17:00:00",
          hoje: "2026-12-06",
        }),
      ValidationError
    );
  });

  it("impede observação de retirada ou devolução antes do momento ocorrer", () => {
    assert.throws(
      () => validarMomentoObservacaoParaStatus("RETIRADA", "RESERVADA"),
      ConflictError
    );
    assert.throws(
      () => validarMomentoObservacaoParaStatus("DEVOLUCAO", "RETIRADA"),
      ConflictError
    );
    assert.doesNotThrow(() => validarMomentoObservacaoParaStatus("ATENDIMENTO", "RESERVADA"));
  });

  it("controla transições válidas de retirada e devolução", () => {
    assert.doesNotThrow(() => validarPodeRetirar("RESERVADA"));
    assert.throws(() => validarPodeRetirar("RETIRADA"), ConflictError);

    assert.doesNotThrow(() => validarPodeDevolver("RETIRADA"));
    assert.throws(() => validarPodeDevolver("RESERVADA"), ConflictError);

    assert.equal(definirStatusAposDevolucao(0), "DEVOLVIDA");
    assert.equal(definirStatusAposDevolucao(2), "DEVOLVIDA_COM_OCORRENCIA");
  });

  it("impede ocorrências com quantidade maior que a retirada", () => {
    const retiradas = new Map([[5, 2]]);
    assert.throws(
      () =>
        validarOcorrenciasDevolucao(
          [
            { id_peca: 5, quantidade: 2, tipo: "QUEBRADA", valor: 20 },
            { id_peca: 5, quantidade: 1, tipo: "FALTANDO", valor: 10 },
          ],
          retiradas
        ),
      ValidationError
    );
  });
});

describe("Regras de Ocorrência (RN06)", () => {
  it("impede encerrar peça FALTANDO como CONSERTADA", () => {
    assert.throws(
      () => validarResolucaoOcorrencia({ tipo: "FALTANDO", resolvida: false }, "CONSERTADA"),
      ValidationError
    );
    assert.doesNotThrow(() =>
      validarResolucaoOcorrencia({ tipo: "FALTANDO", resolvida: false }, "REPOSTA")
    );
    assert.doesNotThrow(() =>
      validarResolucaoOcorrencia({ tipo: "QUEBRADA", resolvida: false }, "CONSERTADA")
    );
  });

  it("impede encerrar ocorrência já resolvida", () => {
    assert.throws(
      () => validarResolucaoOcorrencia({ tipo: "QUEBRADA", resolvida: true }, "CONSERTADA"),
      ConflictError
    );
  });
});
