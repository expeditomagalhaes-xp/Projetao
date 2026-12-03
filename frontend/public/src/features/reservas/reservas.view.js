import { ICONES, qs } from "../../shared/ui/dom.js";
import { abrirFolha, fecharFolha } from "../../shared/ui/modalSheet.js";
import { buscaHtml, ligarBusca } from "../../shared/ui/searchBox.js";
import { barra, obterTela } from "../../shared/ui/shell.js";
import { vazioHtml } from "../../shared/ui/vazio.js";
import { dataCurta, hojeSql, sqlData } from "../../shared/utils/dateUtils.js";
import { plural, STATUS } from "../../shared/utils/formatters.js";
import { renderCartaoReserva } from "./reservaCard.component.js";
import { ReservasModel } from "./reservas.model.js";
import { estadoReservas, ReservasViewModel } from "./reservas.viewmodel.js";

const viewModel = new ReservasViewModel(new ReservasModel());

function renderizarLista(tela) {
  const rows = viewModel.filtrar();
  const periodoEl = qs("#periodoAtivo", tela);

  if (estadoReservas.inicio || estadoReservas.fim) {
    let inicioTexto = "…";
    if (estadoReservas.inicio) {
      inicioTexto = dataCurta(estadoReservas.inicio);
    }
    let fimTexto = "…";
    if (estadoReservas.fim) {
      fimTexto = dataCurta(estadoReservas.fim);
    }
    periodoEl.innerHTML = `Festas de <strong>${inicioTexto}</strong> até <strong>${fimTexto}</strong> · <button type="button" class="link" id="limpaP" style="padding:0;min-height:auto">limpar filtro</button>`;
    const btnLimpar = qs("#limpaP", tela);
    if (btnLimpar) {
      btnLimpar.onclick = () => {
        estadoReservas.inicio = "";
        estadoReservas.fim = "";
        renderizarLista(tela);
      };
    }
  } else {
    periodoEl.textContent = plural(rows.length, "reserva encontrada", "reservas encontradas");
  }

  const listaEl = qs("#lista", tela);
  if (rows.length > 0) {
    listaEl.innerHTML = rows.map(renderCartaoReserva).join("");
  } else {
    listaEl.innerHTML = `<div style="grid-column:1/-1">${vazioHtml(
      ICONES.agenda,
      "Nenhuma reserva encontrada",
      "Tente limpar a busca ou escolher outro status."
    )}</div>`;
  }
}

export async function renderReservasView() {
  barra({
    titulo: "Reservas",
    acao: '<button type="button" class="barra-acao" id="bFiltro">Período</button>',
  });

  const contagens = await viewModel.carregar();
  const tela = obterTela();

  const opcoesStatus = [["", "Todas"], ...Object.entries(STATUS)];
  const chipsHtml = opcoesStatus
    .map(([chave, rotulo]) => {
      const ativo = estadoReservas.status === chave;
      const qtd = contagens[chave] || 0;
      return `<button type="button" class="chip" data-st="${chave}" aria-pressed="${ativo}">${rotulo}<span class="chip-qtd">${qtd}</span></button>`;
    })
    .join("");

  tela.innerHTML = `
    ${buscaHtml("q", "Buscar por cliente ou nº da reserva", estadoReservas.busca, "Buscar reserva")}
    <div class="chips" role="group" aria-label="Filtrar por status">${chipsHtml}</div>
    <p class="dica" id="periodoAtivo" style="margin-bottom:10px"></p>
    <div class="lista grade-2" id="lista"></div>
  `;

  ligarBusca("q", (valor) => {
    estadoReservas.busca = valor;
    renderizarLista(tela);
  });

  tela.querySelectorAll("[data-st]").forEach((btn) => {
    btn.onclick = () => {
      estadoReservas.status = btn.dataset.st;
      tela.querySelectorAll("[data-st]").forEach((outro) => {
        outro.setAttribute("aria-pressed", String(outro === btn));
      });
      renderizarLista(tela);
    };
  });

  qs("#bFiltro", tela).onclick = () => {};
  qs("#bFiltro").onclick = () => {
    const agora = new Date();
    const mais7 = sqlData(new Date(agora.getTime() + 7 * 864e5));
    const mais30 = sqlData(new Date(agora.getTime() + 30 * 864e5));
    const fimMes = sqlData(new Date(agora.getFullYear(), agora.getMonth() + 1, 0));

    abrirFolha(
      "Filtrar por data da festa",
      `
        <div class="atalhos-row">
          <button type="button" class="atalho-pill" data-atalho="7">Próximos 7 dias</button>
          <button type="button" class="atalho-pill" data-atalho="mes">Este mês</button>
          <button type="button" class="atalho-pill" data-atalho="30">Próximos 30 dias</button>
        </div>
        <div class="campo"><label for="pi">De</label><input id="pi" type="date" value="${estadoReservas.inicio}"></div>
        <div class="campo"><label for="pf">Até</label><input id="pf" type="date" value="${estadoReservas.fim}"></div>
        <div class="btns">
          <button type="button" class="btn sec" id="limparModal">Limpar</button>
          <button type="button" class="btn" id="aplicar">Aplicar</button>
        </div>
      `,
      (cx) => {
        cx.querySelectorAll("[data-atalho]").forEach((btn) => {
          btn.onclick = () => {
            cx.querySelector("#pi").value = hojeSql();
            let destino = mais30;
            if (btn.dataset.atalho === "7") {
              destino = mais7;
            } else if (btn.dataset.atalho === "mes") {
              destino = fimMes;
            }
            cx.querySelector("#pf").value = destino;
          };
        });

        cx.querySelector("#limparModal").onclick = () => {
          estadoReservas.inicio = "";
          estadoReservas.fim = "";
          fecharFolha();
          renderizarLista(tela);
        };

        cx.querySelector("#aplicar").onclick = () => {
          estadoReservas.inicio = cx.querySelector("#pi").value;
          estadoReservas.fim = cx.querySelector("#pf").value;
          fecharFolha();
          renderizarLista(tela);
        };
      }
    );
  };

  renderizarLista(tela);
}
