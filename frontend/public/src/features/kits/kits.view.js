import { escapeHtml } from "../../shared/security/sanitizer.js";
import { qs } from "../../shared/ui/dom.js";
import { abrirFolha, fecharFolha } from "../../shared/ui/modalSheet.js";
import { ligarPassos, passoHtml } from "../../shared/ui/quantityStepper.js";
import { barra, obterTela } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { KitsModel } from "./kits.model.js";
import { KitsViewModel } from "./kits.viewmodel.js";

const viewModel = new KitsViewModel(new KitsModel());

function abrirFormularioKit(kit) {
  let titulo = "Novo kit";
  let nomeAtual = "";
  let composicao = [];

  if (kit) {
    titulo = "Alterar kit";
    nomeAtual = kit.nome || "";
    composicao = kit.pecas.map((p) => ({ id_peca: p.id_peca, quantidade: p.quantidade }));
  }

  const opcoesPecasHtml = viewModel.pecas
    .map((p) => `<option value="${p.id_peca}">${escapeHtml(p.descricao)}</option>`)
    .join("");

  abrirFolha(
    titulo,
    `
      <div class="campo"><label for="kNome">Nome do kit</label><input id="kNome" maxlength="80" value="${escapeHtml(nomeAtual)}" placeholder="Ex.: Kit Circo"></div>
      <p class="rotulo" style="margin-bottom:6px">Peças do kit</p>
      <div id="kComp"></div>
      <div class="dupla" style="margin-top:12px">
        <div class="campo" style="margin:0"><select id="kAdd" aria-label="Peça para adicionar"><option value="">Adicionar peça…</option>${opcoesPecasHtml}</select></div>
        <button type="button" class="btn sec" id="kAddBtn">Adicionar</button>
      </div>
      <button type="button" class="btn" id="kSalvar" style="margin-top:16px">Salvar kit</button>
    `,
    (cx) => {
      const desenharComposicao = () => {
        const container = cx.querySelector("#kComp");
        if (composicao.length === 0) {
          container.innerHTML = '<p class="dica">Nenhuma peça adicionada ainda.</p>';
          return;
        }
        container.innerHTML = composicao
          .map((item) => {
            const peca = viewModel.pecas.find((p) => p.id_peca === item.id_peca);
            let descricao = "";
            if (peca) {
              descricao = peca.descricao;
            }
            return `
              <div class="item">
                <div><h4>${escapeHtml(descricao)}</h4></div>
                ${passoHtml(item.id_peca, item.quantidade, 99, 0)}
              </div>
            `;
          })
          .join("");

        ligarPassos(container, (idp, valor) => {
          const idNumerico = Number(idp);
          if (valor === 0) {
            composicao = composicao.filter((c) => c.id_peca !== idNumerico);
            desenharComposicao();
            return;
          }
          const alvo = composicao.find((c) => c.id_peca === idNumerico);
          if (alvo) {
            alvo.quantidade = valor;
          }
        });
      };

      cx.querySelector("#kAddBtn").onclick = () => {
        const id = Number(cx.querySelector("#kAdd").value);
        if (!id) {
          return;
        }
        const existente = composicao.find((c) => c.id_peca === id);
        if (existente) {
          existente.quantidade += 1;
        } else {
          composicao.push({ id_peca: id, quantidade: 1 });
        }
        cx.querySelector("#kAdd").value = "";
        desenharComposicao();
      };

      cx.querySelector("#kSalvar").onclick = async () => {
        const nome = cx.querySelector("#kNome").value.trim();
        if (!nome || composicao.length === 0) {
          toast("Informe o nome e ao menos uma peça.", "erro");
          return;
        }
        try {
          await viewModel.salvar(kit, nome, composicao);
          fecharFolha();
          toast("Kit salvo.", "ok");
          await renderKitsView();
        } catch (erro) {
          toast(erro.message, "erro");
        }
      };

      desenharComposicao();
    }
  );
}

export async function renderKitsView() {
  barra({
    titulo: "Kits",
    voltar: "mais",
    acao: '<button type="button" class="barra-acao" id="novoK">+ Novo</button>',
  });

  const { kits } = await viewModel.carregar();
  const tela = obterTela();

  const cardsHtml = kits
    .map((k) => {
      const resumoPecas = k.pecas.map((p) => `${p.quantidade}× ${p.descricao}`).join(" · ");
      return `
        <div class="cartao toque" data-k="${k.id_kit}" role="button" tabindex="0">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <h3 style="font-size:1rem">${escapeHtml(k.nome)}</h3>
            <span class="link" style="padding:0;min-height:auto">Alterar</span>
          </div>
          <p class="dica" style="margin-top:6px">${escapeHtml(resumoPecas)}</p>
        </div>
      `;
    })
    .join("");

  tela.innerHTML = `
    <p class="dica" style="margin-bottom:12px">Alterar um kit não muda reservas já feitas: cada reserva guarda a sua própria lista de peças.</p>
    <div class="lista grade-2">${cardsHtml}</div>
  `;

  tela.querySelectorAll("[data-k]").forEach((el) => {
    const abrir = () => {
      const alvo = kits.find((k) => k.id_kit === Number(el.dataset.k));
      abrirFormularioKit(alvo);
    };
    el.onclick = abrir;
    el.onkeydown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        abrir();
      }
    };
  });

  qs("#novoK").onclick = () => abrirFormularioKit(null);
}
