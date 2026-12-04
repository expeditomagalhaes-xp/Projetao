import { createRouter } from "./shared/router.js";
import { qs } from "./shared/ui/dom.js";
import { inicializarFolha } from "./shared/ui/modalSheet.js";
import {
  atualizarContadorOcorrencias,
  atualizarStatusAmbiente,
  confirmarResetDemo,
} from "./shared/ui/shell.js";
import { renderAgendaView } from "./features/agenda/agenda.view.js";
import { renderCadastrosView } from "./features/cadastros/cadastros.view.js";
import {
  renderClientesView,
  renderDetalheClienteView,
} from "./features/clientes/clientes.view.js";
import { renderDisponibilidadeView } from "./features/disponibilidade/disponibilidade.view.js";
import { renderKitsView } from "./features/kits/kits.view.js";
import { renderOcorrenciasView } from "./features/ocorrencias/ocorrencias.view.js";
import { renderPecasView } from "./features/pecas/pecas.view.js";
import { renderDetalheReservaView } from "./features/reservas/detalheReserva.view.js";
import { renderDevolucaoView } from "./features/reservas/devolucao.view.js";
import { limparRascunho } from "./features/reservas/novaReserva.store.js";
import { renderNovaReservaView } from "./features/reservas/novaReserva.view.js";
import { renderReservasView } from "./features/reservas/reservas.view.js";
import { renderRetiradaView } from "./features/reservas/retirada.view.js";

let routerInstance;

const aoResetarDemo = () => {
  limparRascunho();
  if (routerInstance) {
    routerInstance.navegar();
  }
};

routerInstance = createRouter([
  { pattern: /^agenda$/, handler: renderAgendaView, aba: "agenda", estreita: false },
  { pattern: /^reservas$/, handler: renderReservasView, aba: "reservas", estreita: false },
  { pattern: /^reserva-(\d+)$/, handler: renderDetalheReservaView, aba: "reservas", estreita: false },
  { pattern: /^retirada-(\d+)$/, handler: renderRetiradaView, aba: null, estreita: true },
  { pattern: /^devolucao-(\d+)$/, handler: renderDevolucaoView, aba: null, estreita: true },
  { pattern: /^nova$/, handler: renderNovaReservaView, aba: "nova", estreita: true },
  { pattern: /^ocorrencias$/, handler: renderOcorrenciasView, aba: "ocorrencias", estreita: false },
  {
    pattern: /^mais$/,
    handler: () => renderCadastrosView(aoResetarDemo),
    aba: "mais",
    estreita: false,
  },
  { pattern: /^clientes$/, handler: renderClientesView, aba: "mais", estreita: false },
  { pattern: /^cliente-(\d+)$/, handler: renderDetalheClienteView, aba: "mais", estreita: false },
  { pattern: /^pecas$/, handler: renderPecasView, aba: "mais", estreita: false },
  { pattern: /^kits$/, handler: renderKitsView, aba: "mais", estreita: false },
  {
    pattern: /^disponibilidade$/,
    handler: renderDisponibilidadeView,
    aba: "disponibilidade",
    estreita: false,
  },
]);

inicializarFolha();

const btnBannerReset = qs("#bannerReset");
if (btnBannerReset) {
  btnBannerReset.onclick = () => confirmarResetDemo(aoResetarDemo);
}

const btnAtualizar = qs("#atualizar");
if (btnAtualizar) {
  btnAtualizar.onclick = async () => {
    btnAtualizar.classList.add("girando");
    await routerInstance.navegar();
    await atualizarContadorOcorrencias();
    setTimeout(() => btnAtualizar.classList.remove("girando"), 250);
  };
}

window.addEventListener("hashchange", routerInstance.navegar);

atualizarStatusAmbiente(aoResetarDemo);
routerInstance.navegar();
atualizarContadorOcorrencias();
