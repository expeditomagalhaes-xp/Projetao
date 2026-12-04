import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createDemoAdapter } from "../public/src/shared/api/demoAdapter.js";
import { AgendaViewModel } from "../public/src/features/agenda/agenda.viewmodel.js";
import { OcorrenciasViewModel } from "../public/src/features/ocorrencias/ocorrencias.viewmodel.js";
import { ConferenciaViewModel } from "../public/src/features/reservas/conferencia.viewmodel.js";

describe("ViewModels e DemoAdapter (MVVM)", () => {
  it("AgendaViewModel agrupa eventos e identifica pendências em atraso", async () => {
    const demo = createDemoAdapter();
    const vm = new AgendaViewModel({
      carregarDados: async () => {
        const [resumo, reservas] = await Promise.all([
          demo.request("/resumo"),
          demo.request("/reservas"),
        ]);
        return { resumo, reservas };
      },
    });

    const dados = await vm.carregar(new Date("2026-12-06T12:00:00"));
    assert.equal(dados.qtdReservadas, 4);
    assert.equal(dados.qtdRetiradas, 2);
    assert.equal(dados.qtdAbertas, 2);

    const grupos = vm.obterEventosAgrupados(new Date("2026-12-06T12:00:00"));
    assert.ok(grupos.length > 0);
  });

  it("OcorrenciasViewModel filtra abertas e aplica RN06", async () => {
    const demo = createDemoAdapter();
    const vm = new OcorrenciasViewModel({
      listar: () => demo.request("/ocorrencias"),
      resolver: (id, forma) =>
        demo.request(`/ocorrencias/${id}/resolver`, { method: "POST", body: { forma } }),
    });

    const contagens = await vm.carregar();
    assert.equal(contagens.qtdAbertas, 2);
    assert.equal(vm.filtrar().length, 2);

    await vm.resolver(3, "CONSERTADA");
    const apos = await vm.carregar();
    assert.equal(apos.qtdAbertas, 1);
  });

  it("ConferenciaViewModel valida limites de peças quebradas/faltando na devolução", () => {
    const vm = new ConferenciaViewModel({});
    const resultado = vm.validarEstadoDevolucao(
      [{ id_peca: 5, descricao: "Bandeja", quantidade: 2 }],
      { 5: { problema: true, quebradas: 2, faltando: 1, vQ: "50", vF: "30" } }
    );
    assert.match(resultado.erro, /total com problema passa do que saiu/);
  });
});
