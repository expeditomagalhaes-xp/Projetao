import { escapeHtml, sanitizeWhatsAppUrl } from "../../shared/security/sanitizer.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { atualizarContadorOcorrencias, barra, obterTela } from "../../shared/ui/shell.js";
import { vazioHtml } from "../../shared/ui/vazio.js";
import { hora } from "../../shared/utils/dateUtils.js";
import { plural } from "../../shared/utils/formatters.js";
import { AgendaModel } from "./agenda.model.js";
import { AgendaViewModel } from "./agenda.viewmodel.js";
import { definirFiltroStatusReservas } from "../reservas/reservas.viewmodel.js";

const agendaViewModel = new AgendaViewModel(new AgendaModel());

function renderizarGrupos(tela) {
  const grupos = agendaViewModel.obterEventosAgrupados();
  const container = qs("#listaAgenda", tela);

  if (grupos.length === 0) {
    container.innerHTML = vazioHtml(
      ICONES.agenda,
      "Nenhuma retirada ou devolução pendente",
      "Quando novas reservas forem registradas, os horários aparecerão organizados por dia.",
      '<a class="btn laranja peq" href="#nova">+ Nova reserva</a>'
    );
    return;
  }

  container.innerHTML = grupos
    .map((grupo) => {
      let classeTitulo = "dia";
      if (grupo.ehAtrasado) {
        classeTitulo = "dia atrasado-titulo";
      }

      const cardsHtml = grupo.itens
        .map((item) => {
          let classeWrap = "evento-wrap";
          if (item.atrasado) {
            classeWrap = "evento-wrap atrasado";
          }
          const urlZap = sanitizeWhatsAppUrl(item.reserva.telefone, item.mensagemZap);
          return `
            <div class="${classeWrap}">
              <a class="evento" href="#${item.rota}">
                <div class="hora">${hora(item.quando)}<small>${escapeHtml(item.subAcao)}</small></div>
                <div style="min-width:0">
                  <h3>${escapeHtml(item.reserva.cliente)}</h3>
                  <p>${escapeHtml(item.resumoItens)} · nº ${item.reserva.id_reserva}</p>
                </div>
                <span class="tag ${escapeHtml(item.classeTag)}">${escapeHtml(item.rotuloTag)}</span>
              </a>
              <a class="evento-zap" href="${escapeHtml(urlZap)}" target="_blank" rel="noopener" aria-label="Falar com ${escapeHtml(item.reserva.cliente)} no WhatsApp" title="WhatsApp">${ICONES.zap}</a>
            </div>
          `;
        })
        .join("");

      return `
        <p class="${classeTitulo}">${escapeHtml(grupo.rotuloDia)} · ${grupo.itens.length}</p>
        <div class="lista grade-2">${cardsHtml}</div>
      `;
    })
    .join("");
}

export async function renderAgendaView() {
  const hojeExtenso = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  barra({
    titulo: "Agenda",
    sub: hojeExtenso.charAt(0).toUpperCase() + hojeExtenso.slice(1),
  });

  const dados = await agendaViewModel.carregar();
  const tela = obterTela();

  let classeAlertaOc = "";
  if (dados.qtdAbertas > 0) {
    classeAlertaOc = "alerta";
  }

  let avisoAtrasoHtml = "";
  if (dados.atrasados > 0) {
    avisoAtrasoHtml = `<div class="aviso-atraso">${ICONES.alerta}<span>${plural(dados.atrasados, "pendência em atraso", "pendências em atraso")} — toque para conferir</span></div>`;
  }

  const chips = [
    ["todos", "Tudo", dados.todosEventos.length],
    ["retirada", "Retiradas", dados.qtdRetiradasEventos],
    ["devolucao", "Devoluções", dados.qtdDevolucoesEventos],
  ];

  const chipsHtml = chips
    .map(([chave, rotulo, qtd]) => {
      const ativo = agendaViewModel.filtro === chave;
      return `<button type="button" class="chip" data-ag="${chave}" aria-pressed="${ativo}">${rotulo}<span class="chip-qtd">${qtd}</span></button>`;
    })
    .join("");

  tela.innerHTML = `
    <div class="resumo">
      <a href="#reservas" class="kpi-retirar" data-filtro="RESERVADA"><b>${dados.qtdReservadas}</b><span>A retirar</span></a>
      <a href="#reservas" class="kpi-festa" data-filtro="RETIRADA"><b>${dados.qtdRetiradas}</b><span>Em festa</span></a>
      <a href="#ocorrencias" class="${classeAlertaOc}"><b>${dados.qtdAbertas}</b><span>Ocorrências</span></a>
    </div>
    ${avisoAtrasoHtml}
    <div class="chips" style="margin-top:14px" role="group" aria-label="Filtrar agenda">
      ${chipsHtml}
    </div>
    <div id="listaAgenda"></div>
  `;

  tela.querySelectorAll("[data-filtro]").forEach((link) => {
    link.addEventListener("click", () => {
      definirFiltroStatusReservas(link.dataset.filtro);
    });
  });

  tela.querySelectorAll("[data-ag]").forEach((btn) => {
    btn.onclick = () => {
      agendaViewModel.definirFiltro(btn.dataset.ag);
      tela.querySelectorAll("[data-ag]").forEach((outro) => {
        outro.setAttribute("aria-pressed", String(outro === btn));
      });
      renderizarGrupos(tela);
    };
  });

  renderizarGrupos(tela);
  atualizarContadorOcorrencias();
}
