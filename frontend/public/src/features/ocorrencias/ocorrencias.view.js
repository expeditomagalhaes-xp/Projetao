import { escapeHtml } from "../../shared/security/sanitizer.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { confirmar } from "../../shared/ui/modalSheet.js";
import { buscaHtml, ligarBusca } from "../../shared/ui/searchBox.js";
import { atualizarContadorOcorrencias, barra, obterTela } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { vazioHtml } from "../../shared/ui/vazio.js";
import { dataCurta } from "../../shared/utils/dateUtils.js";
import { dinheiro, plural, textoResolucao } from "../../shared/utils/formatters.js";
import { OcorrenciasModel } from "./ocorrencias.model.js";
import { OcorrenciasViewModel } from "./ocorrencias.viewmodel.js";

const viewModel = new OcorrenciasViewModel(new OcorrenciasModel());

function renderizarLista(tela) {
  const rows = viewModel.filtrar();
  const totalValor = rows.reduce((soma, o) => soma + Number(o.valor_informado), 0);

  let textoTot = "";
  if (rows.length > 0) {
    textoTot = `${plural(rows.length, "ocorrência", "ocorrências")} · ${dinheiro(totalValor)} informados`;
  }
  qs("#totOc", tela).textContent = textoTot;

  const listaEl = qs("#listaOc", tela);
  if (rows.length === 0) {
    let tituloVazio = "Nenhuma ocorrência encontrada";
    let subVazio = "Tente outro filtro ou termo de busca.";
    if (viewModel.situacao === "abertas") {
      tituloVazio = "Nenhuma ocorrência em aberto";
      subVazio = "Todas as peças estão livres para novas reservas.";
    }
    listaEl.innerHTML = `<div style="grid-column:1/-1">${vazioHtml(ICONES.ok, tituloVazio, subVazio)}</div>`;
    return;
  }

  listaEl.innerHTML = rows
    .map((o) => {
      let classeTag = "erro";
      let rotuloTag = "Faltando";
      if (o.tipo === "QUEBRADA") {
        classeTag = "aviso";
        rotuloTag = "Quebrada";
      }

      let resolucaoHtml = "";
      if (o.resolvida) {
        resolucaoHtml = ` · <span style="color:var(--ok);font-weight:600">${escapeHtml(textoResolucao(o))}</span>`;
      }

      let acoesHtml = "";
      if (!o.resolvida) {
        let btnConserto = "";
        if (o.tipo === "QUEBRADA") {
          btnConserto = `<button type="button" class="btn peq" data-res="${o.id_ocorrencia}" data-forma="CONSERTADA">Peça consertada</button>`;
        }
        acoesHtml = `
          <div class="btns" style="margin-top:12px">
            ${btnConserto}
            <button type="button" class="btn sec peq" data-res="${o.id_ocorrencia}" data-forma="REPOSTA">Peça reposta</button>
          </div>
        `;
      }

      return `
        <div class="cartao">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
            <div>
              <h3 style="font-size:1rem">${o.quantidade}× ${escapeHtml(o.descricao)}</h3>
              <p class="dica">${escapeHtml(o.cliente)} · <a class="link" style="padding:0;min-height:auto" href="#reserva-${o.id_reserva}">reserva nº ${o.id_reserva}</a></p>
            </div>
            <span class="tag ${classeTag}">${rotuloTag}</span>
          </div>
          <p class="dica" style="margin-top:8px">
            <strong>${dinheiro(o.valor_informado)}</strong> · registrada ${dataCurta(o.data_registro)}${resolucaoHtml}
          </p>
          ${acoesHtml}
        </div>
      `;
    })
    .join("");

  listaEl.querySelectorAll("[data-res]").forEach((btn) => {
    btn.onclick = () => {
      const ocorrencia = viewModel.todas.find((x) => x.id_ocorrencia === Number(btn.dataset.res));
      if (!ocorrencia) {
        return;
      }
      const forma = btn.dataset.forma;
      let titulo = "Marcar peça como reposta?";
      if (forma === "CONSERTADA") {
        titulo = "Marcar peça como consertada?";
      }

      confirmar(
        titulo,
        `<strong>${ocorrencia.quantidade}× ${escapeHtml(ocorrencia.descricao)}</strong> voltará a ficar disponível imediatamente para novas reservas e a ocorrência será encerrada.`,
        "Confirmar",
        async () => {
          try {
            await viewModel.resolver(ocorrencia.id_ocorrencia, forma);
            toast("Ocorrência encerrada. Peça liberada no estoque.", "ok");
            await renderOcorrenciasView();
            atualizarContadorOcorrencias();
          } catch (erro) {
            toast(erro.message, "erro");
          }
        }
      );
    };
  });
}

export async function renderOcorrenciasView() {
  barra({ titulo: "Ocorrências", sub: "Peças quebradas ou faltando" });
  const contagens = await viewModel.carregar();
  const tela = obterTela();

  const filtros = [
    ["abertas", "Em aberto", contagens.qtdAbertas],
    ["resolvidas", "Resolvidas", contagens.qtdResolvidas],
    ["", "Todas", contagens.total],
  ];

  const chipsHtml = filtros
    .map(([chave, rotulo, qtd]) => {
      const ativo = viewModel.situacao === chave;
      return `<button type="button" class="chip" data-s="${chave}" aria-pressed="${ativo}">${rotulo}<span class="chip-qtd">${qtd}</span></button>`;
    })
    .join("");

  tela.innerHTML = `
    <div class="chips" role="group" aria-label="Situação">${chipsHtml}</div>
    ${buscaHtml("qOc", "Buscar por cliente ou peça", viewModel.busca, "Buscar ocorrência")}
    <p class="dica" id="totOc" style="margin-bottom:10px"></p>
    <div class="lista grade-2" id="listaOc"></div>
  `;

  tela.querySelectorAll("[data-s]").forEach((btn) => {
    btn.onclick = () => {
      viewModel.situacao = btn.dataset.s;
      tela.querySelectorAll("[data-s]").forEach((outro) => {
        outro.setAttribute("aria-pressed", String(outro === btn));
      });
      renderizarLista(tela);
    };
  });

  ligarBusca("qOc", (valor) => {
    viewModel.busca = valor;
    renderizarLista(tela);
  });

  renderizarLista(tela);
}
