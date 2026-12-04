import { escapeHtml } from "../../shared/security/sanitizer.js";
import { qs } from "../../shared/ui/dom.js";
import { abrirFolha, fecharFolha } from "../../shared/ui/modalSheet.js";
import { ligarPassos, passoHtml } from "../../shared/ui/quantityStepper.js";
import { buscaHtml, ligarBusca } from "../../shared/ui/searchBox.js";
import { barra, obterTela } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { PecasModel } from "./pecas.model.js";
import { PecasViewModel } from "./pecas.viewmodel.js";

const viewModel = new PecasViewModel(new PecasModel());

function abrirFormularioPeca(peca) {
  let titulo = "Nova peça";
  let descricaoAtual = "";
  let estoque = 1;
  let avisoOc = "";

  if (peca) {
    titulo = "Alterar peça";
    descricaoAtual = peca.descricao || "";
    estoque = peca.quantidade_estoque;
    if (peca.em_ocorrencia) {
      avisoOc = `<p class="dica" style="margin-bottom:14px">${peca.em_ocorrencia} unidade(s) em ocorrência aberta não contam como livres até o conserto ou a reposição.</p>`;
    }
  }

  abrirFolha(
    titulo,
    `
      <div class="campo"><label for="pDesc">Descrição da peça</label><input id="pDesc" maxlength="150" value="${escapeHtml(descricaoAtual)}" placeholder="Ex.: Bandeja espelhada"></div>
      <div class="campo"><span class="rotulo">Quantidade total em estoque</span>${passoHtml("est", estoque, 999, 0)}</div>
      ${avisoOc}
      <button type="button" class="btn" id="pSalvar">Salvar peça</button>
    `,
    (cx) => {
      ligarPassos(cx, (chave, valor) => {
        if (chave === "est") {
          estoque = valor;
        }
      });

      const salvarPeca = async () => {
        const body = {
          descricao: cx.querySelector("#pDesc").value.trim(),
          quantidade_estoque: estoque,
        };
        if (!body.descricao) {
          toast("Informe a descrição da peça.", "erro");
          return;
        }
        try {
          await viewModel.salvar(peca, body);
          fecharFolha();
          toast("Peça salva.", "ok");
          await renderPecasView();
        } catch (erro) {
          toast(erro.message, "erro");
        }
      };

      cx.querySelector("#pSalvar").onclick = salvarPeca;
      cx.querySelector("#pDesc").addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          salvarPeca();
        }
      });
    }
  );
}

function renderizarListaPecas(tela) {
  const rows = viewModel.filtrar();
  const container = qs("#lp", tela);

  if (rows.length === 0) {
    container.innerHTML = '<p class="dica">Nenhuma peça encontrada.</p>';
    return;
  }

  container.innerHTML = rows
    .map((p) => {
      const dispBase = Math.max(0, p.quantidade_estoque - p.em_ocorrencia);
      let detalheOc = "";
      if (p.em_ocorrencia) {
        detalheOc = ` · <span style="color:var(--erro);font-weight:600">${p.em_ocorrencia} em ocorrência</span> · ${dispBase} utilizáveis`;
      }
      return `
        <div class="item toque" data-p="${p.id_peca}" role="button" tabindex="0">
          <div>
            <h4>${escapeHtml(p.descricao)}</h4>
            <p>${p.quantidade_estoque} em estoque${detalheOc}</p>
          </div>
          <span class="link" style="padding:0;min-height:auto">Alterar</span>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("[data-p]").forEach((el) => {
    const abrir = () => {
      const alvo = viewModel.lista.find((p) => p.id_peca === Number(el.dataset.p));
      abrirFormularioPeca(alvo);
    };
    el.onclick = abrir;
    el.onkeydown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        abrir();
      }
    };
  });
}

export async function renderPecasView() {
  barra({
    titulo: "Peças",
    voltar: "mais",
    acao: '<button type="button" class="barra-acao" id="novaP">+ Nova</button>',
  });

  viewModel.filtro = "";
  viewModel.soComOcorrencia = false;
  const contagens = await viewModel.carregar();

  let chipsHtml = "";
  if (contagens.qtdComOcorrencia > 0) {
    chipsHtml = `
      <div class="chips">
        <button type="button" class="chip" id="chPAll" aria-pressed="true">Todas<span class="chip-qtd">${contagens.total}</span></button>
        <button type="button" class="chip" id="chPOc" aria-pressed="false">Em ocorrência<span class="chip-qtd">${contagens.qtdComOcorrencia}</span></button>
      </div>
    `;
  }

  const tela = obterTela();
  tela.innerHTML = `
    ${buscaHtml("qP", "Buscar peça no estoque", "", "Buscar peça")}
    ${chipsHtml}
    <div class="cartao" id="lp"></div>
  `;

  ligarBusca("qP", (valor) => {
    viewModel.filtro = valor;
    renderizarListaPecas(tela);
  });

  const btnTodas = qs("#chPAll", tela);
  const btnOcorrencias = qs("#chPOc", tela);
  if (btnTodas && btnOcorrencias) {
    btnTodas.onclick = () => {
      viewModel.soComOcorrencia = false;
      btnTodas.setAttribute("aria-pressed", "true");
      btnOcorrencias.setAttribute("aria-pressed", "false");
      renderizarListaPecas(tela);
    };
    btnOcorrencias.onclick = () => {
      viewModel.soComOcorrencia = true;
      btnTodas.setAttribute("aria-pressed", "false");
      btnOcorrencias.setAttribute("aria-pressed", "true");
      renderizarListaPecas(tela);
    };
  }

  qs("#novaP").onclick = () => abrirFormularioPeca(null);
  renderizarListaPecas(tela);
}
