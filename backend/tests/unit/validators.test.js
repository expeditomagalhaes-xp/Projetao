import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extrairDigitos,
  paraData,
  paraDataHora,
  paraIntNaoNegativo,
  paraIntPositivo,
  sanitizarObjetoSeguro,
} from "../../src/application/validators/commonValidators.js";
import { validarPayloadCliente } from "../../src/application/validators/clienteValidator.js";
import { validarPayloadKit } from "../../src/application/validators/kitValidator.js";
import { ValidationError } from "../../src/domain/errors/AppError.js";

describe("Validadores Comuns e Segurança de Entrada", () => {
  it("rejeita datas inexistentes no calendário", () => {
    assert.equal(paraData("2026-02-30"), null);
    assert.equal(paraData("2026-12-13"), "2026-12-13");
    assert.equal(paraDataHora("2026-12-12 25:00"), null);
    assert.equal(paraDataHora("2026-12-12 15:00"), "2026-12-12 15:00:00");
  });

  it("valida inteiros positivos e não negativos", () => {
    assert.equal(paraIntPositivo(0), null);
    assert.equal(paraIntPositivo(3), 3);
    assert.equal(paraIntNaoNegativo(0), 0);
    assert.equal(paraIntNaoNegativo(-1), null);
  });

  it("bloqueia chaves de prototype pollution em JSON", () => {
    const malicioso = JSON.parse('{"__proto__":{"admin":true},"nome":"Teste"}');
    assert.throws(() => sanitizarObjetoSeguro(malicioso), ValidationError);

    const seguro = sanitizarObjetoSeguro({ nome: "Mariana", itens: [{ id_peca: 1 }] });
    assert.equal(seguro.nome, "Mariana");
  });
});

describe("Validadores de Cliente e Kit", () => {
  it("valida cliente exigindo DDD e tamanho máximo", () => {
    assert.throws(
      () => validarPayloadCliente({ nome: "Ana", telefone: "99999" }),
      ValidationError
    );

    const cliente = validarPayloadCliente({
      nome: "  Mariana Souza ",
      telefone: "(81) 99812-4501",
      instagram: " ",
    });

    assert.equal(cliente.nome, "Mariana Souza");
    assert.equal(extrairDigitos(cliente.telefone), "81998124501");
    assert.equal(cliente.instagram, null);
  });

  it("impede peça duplicada na composição do kit", () => {
    assert.throws(
      () =>
        validarPayloadKit({
          nome: "Kit Teste",
          pecas: [
            { id_peca: 1, quantidade: 1 },
            { id_peca: 1, quantidade: 2 },
          ],
        }),
      ValidationError
    );
  });
});
