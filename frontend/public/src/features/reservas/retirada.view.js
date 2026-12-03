import { escapeHtml } from "../../shared/security/sanitizer.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { barra, obterTela, rodape } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { vazioHtml } from "../../shared/ui/vazio.js";
import { CONDICOES_CONTRATO_PADRAO, plural, STATUS } from "../../shared/utils/formatters.js";
import { ConferenciaViewModel, consolidarPecasPorItem } from "./conferencia.viewmodel.js";
import { ReservasModel } from "./reservas.model.js";

const viewModel = new ConferenciaViewModel(new ReservasModel());

export async function renderRetiradaView(idReserva) {
  const detalhe = await viewModel.carregarReserva(idReserva);
  const r = detalhe.reserva;

  barra({
    titulo: "Conferir saída",
    sub: `Reserva nº ${idReserva} · ${r.cliente}`,
    voltar: `reserva-${idReserva}`,
  });

  const tela = obterTela();
  if (r.status !== "RESERVADA") {
    tela.innerHTML = vazioHtml(
      ICONES.alerta,
      `Reserva ${STATUS[r.status].toLowerCase()}`,
      "Esta reserva não está aguardando retirada.",
      `<a class="btn sec peq" href="#reserva-${idReserva}">Ver reserva</a>`
    );
    return;
  }

  const pecasLista = consolidarPecasPorItem(detalhe.itens);
  const checklistHtml = pecasLista
    .map(
      (p) => `
      <label class="confere">
        <input type="checkbox" data-peca="${p.id_peca}">
        <span>${escapeHtml(p.descricao)}</span>
        <span class="qtd">${p.quantidade}×</span>
      </label>
    `
    )
    .join("");

  tela.innerHTML = `
    <div class="cartao">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <p class="rotulo">Confira cada peça que está saindo</p>
        <strong id="txtProg" style="font-size:.86rem;color:var(--verde)"></strong>
      </div>
      <div class="progresso"><span id="barraProg" style="width:0%"></span></div>
      <p class="dica">Marque todas as peças da lista antes de liberar o material.</p>
    </div>
    <div class="secao">
      <div class="secao-topo">
        <h2>Lista de saída · ${plural(pecasLista.length, "item", "itens")}</h2>
        <button type="button" class="link" id="todas">Marcar todas</button>
      </div>
      <div class="cartao">${checklistHtml}</div>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Contrato de locação</h2></div>
      <div class="cartao">
        <div class="campo">
          <label for="cond">Condições para peças quebradas ou faltando</label>
          <textarea id="cond">${CONDICOES_CONTRATO_PADRAO}</textarea>
        </div>
        <label class="marcar">
          <input type="checkbox" id="assinado">
          <span>O cliente leu e firmou o contrato. Sem contrato assinado, o material não sai.</span>
        </label>
        <div class="campo" style="margin:14px 0 0">
          <label for="obsR">Observação da retirada (opcional)</label>
          <input id="obsR" maxlength="500" placeholder="Ex.: saída conferida junto com o cliente">
        </div>
      </div>
    </div>
  `;

  rodape(
    '<p class="resumo-acao" id="motivo"></p><button type="button" class="btn laranja" id="confirmar" disabled>Registrar retirada</button>'
  );

  const caixas = [...tela.querySelectorAll("[data-peca]")];

  const atualizar = () => {
    let conferidas = 0;
    for (const caixa of caixas) {
      caixa.closest(".confere").classList.toggle("conferida", caixa.checked);
      if (caixa.checked) {
        conferidas += 1;
      }
    }

    qs("#barraProg", tela).style.width = `${(100 * conferidas) / Math.max(1, caixas.length)}%`;
    qs("#txtProg", tela).textContent = `${conferidas} de ${caixas.length}`;

    const assinado = qs("#assinado", tela).checked;
    const condicoes = qs("#cond", tela).value.trim();

    let motivoTexto = "Tudo conferido — pronto para registrar a retirada";
    if (conferidas < caixas.length) {
      motivoTexto = `Faltam conferir ${plural(caixas.length - conferidas, "item", "itens")} da lista`;
    } else if (!condicoes) {
      motivoTexto = "Preencha as condições do contrato";
    } else if (!assinado) {
      motivoTexto = "Confirme que o cliente firmou o contrato";
    }

    qs("#motivo").textContent = motivoTexto;
    qs("#confirmar").disabled = !(conferidas === caixas.length && assinado && Boolean(condicoes));
  };

  for (const caixa of caixas) {
    caixa.onchange = atualizar;
  }
  qs("#assinado", tela).onchange = atualizar;
  qs("#cond", tela).oninput = atualizar;
  qs("#todas", tela).onclick = () => {
    for (const caixa of caixas) {
      caixa.checked = true;
    }
    atualizar();
  };

  qs("#confirmar").onclick = async () => {
    const btn = qs("#confirmar");
    btn.disabled = true;
    try {
      await viewModel.registrarRetirada(
        idReserva,
        qs("#cond", tela).value.trim(),
        qs("#obsR", tela).value.trim()
      );
      toast("Contrato firmado e retirada registrada.", "ok");
      window.location.hash = `reserva-${idReserva}`;
    } catch (erro) {
      btn.disabled = false;
      toast(erro.message, "erro");
    }
  };

  atualizar();
}
