import { escapeHtml } from "../../shared/security/sanitizer.js";
import { qs } from "../../shared/ui/dom.js";
import { barra, obterTela } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { sqlData } from "../../shared/utils/dateUtils.js";
import { plural } from "../../shared/utils/formatters.js";
import { criarRascunhoVazio, definirRascunho } from "../reservas/novaReserva.store.js";
import { DisponibilidadeModel } from "./disponibilidade.model.js";
import { DisponibilidadeViewModel } from "./disponibilidade.viewmodel.js";

const viewModel = new DisponibilidadeViewModel(new DisponibilidadeModel());

function renderizarPecas(tela) {
  const lista = viewModel.filtrarPecas();
  const container = qs("#dispPecas", tela);

  if (lista.length === 0) {
    container.innerHTML = '<p class="dica">Nenhuma peça livre neste período.</p>';
    return;
  }

  container.innerHTML = lista
    .map((p) => {
      const detalhes = [];
      if (p.livre <= 0) {
        detalhes.push('<span style="color:var(--erro)">Sem saldo no período</span>');
      }
      if (p.reservada > 0) {
        detalhes.push(plural(p.reservada, "reservada", "reservadas"));
      }
      if (p.em_ocorrencia > 0) {
        detalhes.push(`${p.em_ocorrencia} em ocorrência`);
      }

      let corSaldo = "var(--ok)";
      if (p.livre <= 0) {
        corSaldo = "var(--erro)";
      } else if (p.livre === 1) {
        corSaldo = "var(--aviso)";
      }

      let detalhesHtml = "";
      if (detalhes.length > 0) {
        detalhesHtml = `<p>${detalhes.join(" · ")}</p>`;
      }

      const base = Math.max(1, p.estoque);
      const pctLivre = (100 * Math.max(0, p.livre)) / base;
      const pctReservada = (100 * p.reservada) / base;
      const pctOcorrencia = (100 * p.em_ocorrencia) / base;

      return `
        <div class="item" style="grid-template-columns:1fr">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
            <h4>${escapeHtml(p.descricao)}</h4>
            <b style="color:${corSaldo}">${Math.max(0, p.livre)} de ${p.estoque}</b>
          </div>
          ${detalhesHtml}
          <div class="medidor">
            <i class="m-livre" style="width:${pctLivre}%"></i>
            <i class="m-res" style="width:${pctReservada}%"></i>
            <i class="m-oc" style="width:${pctOcorrencia}%"></i>
          </div>
        </div>
      `;
    })
    .join("");
}

export async function renderDisponibilidadeView() {
  barra({
    titulo: "Disponibilidade",
    sub: "Consulte o que está livre no período",
    voltar: "mais",
  });

  const amanha = new Date(Date.now() + 864e5);
  const depois = new Date(Date.now() + 3 * 864e5);
  viewModel.soLivres = false;

  const tela = obterTela();
  tela.innerHTML = `
    <div class="cartao">
      <p class="rotulo" style="margin-bottom:6px">Retirada</p>
      <div class="dupla">
        <div class="campo"><input id="dI" type="date" value="${sqlData(amanha)}" aria-label="Data da retirada"></div>
        <div class="campo"><input id="hI" type="time" value="15:00" aria-label="Hora da retirada"></div>
      </div>
      <p class="rotulo" style="margin-bottom:6px">Devolução</p>
      <div class="dupla">
        <div class="campo"><input id="dF" type="date" value="${sqlData(depois)}" aria-label="Data da devolução"></div>
        <div class="campo"><input id="hF" type="time" value="17:00" aria-label="Hora da devolução"></div>
      </div>
      <div class="btns">
        <button type="button" class="btn" id="consultar">Consultar período</button>
        <button type="button" class="btn sec" id="usarNaReserva">Reservar neste período</button>
      </div>
    </div>
    <div id="resDisp"></div>
  `;

  const consultar = async () => {
    const ini = `${qs("#dI", tela).value} ${qs("#hI", tela).value}:00`;
    const fim = `${qs("#dF", tela).value} ${qs("#hF", tela).value}:00`;

    let dados;
    try {
      dados = await viewModel.consultar(ini, fim);
    } catch (erro) {
      toast(erro.message, "erro");
      return;
    }

    const kitsHtml = dados.kits
      .map((k) => {
        let tagHtml = '<span class="tag erro">Indisponível</span>';
        let motivoHtml = `<p class="dica" style="margin-top:6px;color:var(--erro)">Falta: ${escapeHtml(k.faltam.join("; "))}</p>`;
        if (k.disponivel) {
          tagHtml = '<span class="tag ok">Pode oferecer</span>';
          motivoHtml = '<p class="dica" style="margin-top:6px">Todas as peças livres neste período.</p>';
        }
        return `
          <div class="cartao">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <h3 style="font-size:1rem">${escapeHtml(k.nome)}</h3>
              ${tagHtml}
            </div>
            ${motivoHtml}
          </div>
        `;
      })
      .join("");

    let rotuloToggle = "Mostrar só livres";
    if (viewModel.soLivres) {
      rotuloToggle = "Mostrar todas";
    }

    qs("#resDisp", tela).innerHTML = `
      <div class="secao">
        <div class="secao-topo"><h2>Kits no período</h2></div>
        <div class="lista grade-2">${kitsHtml}</div>
      </div>
      <div class="secao">
        <div class="secao-topo">
          <h2>Peças</h2>
          <button type="button" class="link" id="toggleDispLivres">${rotuloToggle}</button>
        </div>
        <p class="legenda">
          <span><i style="background:var(--ok)"></i>Livre</span>
          <span><i style="background:#6b8fd4"></i>Reservada no período</span>
          <span><i style="background:var(--erro)"></i>Em ocorrência</span>
        </p>
        <div class="cartao" id="dispPecas" style="margin-top:8px"></div>
      </div>
    `;

    qs("#toggleDispLivres", tela).onclick = () => {
      viewModel.soLivres = !viewModel.soLivres;
      if (viewModel.soLivres) {
        qs("#toggleDispLivres", tela).textContent = "Mostrar todas";
      } else {
        qs("#toggleDispLivres", tela).textContent = "Mostrar só livres";
      }
      renderizarPecas(tela);
    };

    renderizarPecas(tela);
  };

  qs("#consultar", tela).onclick = consultar;
  qs("#usarNaReserva", tela).onclick = () => {
    const retData = qs("#dI", tela).value;
    const retHora = qs("#hI", tela).value;
    const devData = qs("#dF", tela).value;
    const devHora = qs("#hF", tela).value;

    const ini = `${retData} ${retHora}:00`;
    const fim = `${devData} ${devHora}:00`;
    if (fim <= ini) {
      toast("A devolução precisa ser depois da retirada.", "erro");
      return;
    }

    const sugestao = viewModel.montarRascunhoParaPeriodo(retData, retHora, devData, devHora);
    const novo = criarRascunhoVazio();
    novo.etapa = sugestao.etapa;
    novo.festa = sugestao.festa;
    novo.retData = sugestao.retData;
    novo.retHora = sugestao.retHora;
    novo.devData = sugestao.devData;
    novo.devHora = sugestao.devHora;
    definirRascunho(novo);

    if (!sugestao.periodoValido) {
      toast("Ajuste a data da festa para continuar a reserva.", "info");
    }
    window.location.hash = "nova";
  };

  await consultar();
}
