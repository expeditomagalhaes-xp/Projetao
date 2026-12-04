import { escapeHtml } from "../../shared/security/sanitizer.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { confirmar } from "../../shared/ui/modalSheet.js";
import { ligarPassos, passoHtml } from "../../shared/ui/quantityStepper.js";
import { atualizarContadorOcorrencias, barra, obterTela, rodape } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { vazioHtml } from "../../shared/ui/vazio.js";
import { dinheiro, plural, STATUS } from "../../shared/utils/formatters.js";
import { ConferenciaViewModel, consolidarPecasPorItem } from "./conferencia.viewmodel.js";
import { ReservasModel } from "./reservas.model.js";

const viewModel = new ConferenciaViewModel(new ReservasModel());

export async function renderDevolucaoView(idReserva) {
  const detalhe = await viewModel.carregarReserva(idReserva);
  const r = detalhe.reserva;

  barra({
    titulo: "Conferir devolução",
    sub: `Reserva nº ${idReserva} · ${r.cliente}`,
    voltar: `reserva-${idReserva}`,
  });

  const tela = obterTela();
  if (r.status !== "RETIRADA") {
    tela.innerHTML = vazioHtml(
      ICONES.alerta,
      `Reserva ${STATUS[r.status].toLowerCase()}`,
      "Só reservas que já foram retiradas podem ser devolvidas.",
      `<a class="btn sec peq" href="#reserva-${idReserva}">Ver reserva</a>`
    );
    return;
  }

  const lista = consolidarPecasPorItem(detalhe.itens);
  const estado = {};
  for (const peca of lista) {
    estado[peca.id_peca] = {
      problema: false,
      quebradas: 0,
      faltando: 0,
      vQ: "",
      vF: "",
    };
  }

  const pecasHtml = lista
    .map(
      (p) => `
      <div class="devolve" data-peca="${p.id_peca}">
        <div class="topo">
          <div><b>${escapeHtml(p.descricao)}</b><p class="dica">Saíram ${p.quantidade}× na retirada</p></div>
          <div class="seg" role="group" aria-label="Situação de ${escapeHtml(p.descricao)}">
            <button type="button" data-ok aria-pressed="true">Inteira</button>
            <button type="button" class="ruim" data-ruim aria-pressed="false">Problema</button>
          </div>
        </div>
        <div class="problema" hidden>
          <div class="lin"><span>Quebradas</span>${passoHtml(`${p.id_peca}-q`, 0, p.quantidade)}</div>
          <div class="lin"><span>Valor das quebradas (R$)</span><input inputmode="decimal" placeholder="0,00" data-v="q"></div>
          <div class="lin"><span>Faltando</span>${passoHtml(`${p.id_peca}-f`, 0, p.quantidade)}</div>
          <div class="lin"><span>Valor das que faltaram (R$)</span><input inputmode="decimal" placeholder="0,00" data-v="f"></div>
        </div>
      </div>
    `
    )
    .join("");

  tela.innerHTML = `
    <p class="dica" style="margin-bottom:12px">Para cada peça, confirme se voltou inteira. Se houve dano ou falta, toque em <strong>Problema</strong> e informe a quantidade e o valor passado ao cliente.</p>
    <div class="cartao" id="pecasDev">${pecasHtml}</div>
    <div class="campo" style="margin-top:14px">
      <label for="obsD">Observação da devolução (opcional)</label>
      <input id="obsD" maxlength="500" placeholder="Ex.: cliente avisado dos valores na entrega">
    </div>
  `;

  rodape(
    '<p class="resumo-acao" id="resumoDev"></p><button type="button" class="btn laranja" id="confirmar">Registrar devolução</button>'
  );

  const sincronizarLimites = (idPeca, totalSaiu) => {
    const e = estado[idPeca];
    const pQ = tela.querySelector(`[data-passo="${idPeca}-q"]`);
    const pF = tela.querySelector(`[data-passo="${idPeca}-f"]`);

    if (pQ) {
      const maxQ = Math.max(0, totalSaiu - e.faltando);
      pQ.dataset.max = maxQ;
      pQ.querySelector('[data-d="1"]').disabled = e.quebradas >= maxQ;
    }
    if (pF) {
      const maxF = Math.max(0, totalSaiu - e.quebradas);
      pF.dataset.max = maxF;
      pF.querySelector('[data-d="1"]').disabled = e.faltando >= maxF;
    }
  };

  const atualizar = () => {
    for (const peca of lista) {
      sincronizarLimites(peca.id_peca, peca.quantidade);
    }

    const { ocorrencias, erro, valorTotal } = viewModel.validarEstadoDevolucao(lista, estado);
    let textoResumo = "Tudo voltou inteiro · status: Devolvida";
    if (erro) {
      textoResumo = erro;
    } else if (ocorrencias.length > 0) {
      textoResumo = `${plural(ocorrencias.length, "ocorrência", "ocorrências")} · ${dinheiro(valorTotal)} · status: Com ocorrência`;
    }

    qs("#resumoDev").textContent = textoResumo;
    qs("#confirmar").disabled = Boolean(erro);
    return ocorrencias;
  };

  tela.querySelectorAll(".devolve").forEach((bloco) => {
    const idPeca = Number(bloco.dataset.peca);
    const e = estado[idPeca];
    const box = bloco.querySelector(".problema");

    bloco.querySelector("[data-ok]").onclick = () => {
      e.problema = false;
      box.hidden = true;
      bloco.querySelector("[data-ok]").setAttribute("aria-pressed", "true");
      bloco.querySelector("[data-ruim]").setAttribute("aria-pressed", "false");
      atualizar();
    };

    bloco.querySelector("[data-ruim]").onclick = () => {
      e.problema = true;
      box.hidden = false;
      bloco.querySelector("[data-ok]").setAttribute("aria-pressed", "false");
      bloco.querySelector("[data-ruim]").setAttribute("aria-pressed", "true");
      atualizar();
    };

    bloco.querySelector('[data-v="q"]').oninput = (ev) => {
      e.vQ = ev.target.value;
      atualizar();
    };
    bloco.querySelector('[data-v="f"]').oninput = (ev) => {
      e.vF = ev.target.value;
      atualizar();
    };
  });

  ligarPassos(tela, (chave, valor) => {
    const [idTexto, tipo] = chave.split("-");
    const idPeca = Number(idTexto);
    if (tipo === "q") {
      estado[idPeca].quebradas = valor;
    } else {
      estado[idPeca].faltando = valor;
    }
    atualizar();
  });

  qs("#confirmar").onclick = () => {
    const ocorrencias = atualizar();

    const enviar = async () => {
      const btn = qs("#confirmar");
      btn.disabled = true;
      try {
        const resp = await viewModel.registrarDevolucao(
          idReserva,
          ocorrencias,
          qs("#obsD", tela).value.trim()
        );
        if (resp.status === "DEVOLVIDA") {
          toast("Devolução registrada. Peças liberadas.", "ok");
        } else {
          toast("Devolução registrada com ocorrência.", "ok");
        }
        atualizarContadorOcorrencias();
        window.location.hash = `reserva-${idReserva}`;
      } catch (erro) {
        btn.disabled = false;
        toast(erro.message, "erro");
      }
    };

    if (ocorrencias.length > 0) {
      const somaValor = ocorrencias.reduce((s, o) => s + o.valor, 0);
      confirmar(
        "Registrar ocorrências?",
        `${plural(ocorrencias.length, "ocorrência", "ocorrências")} somando <strong>${dinheiro(somaValor)}</strong>. As peças afetadas ficam indisponíveis para novas reservas até o conserto ou a reposição.`,
        "Confirmar devolução",
        enviar
      );
      return;
    }

    enviar();
  };

  atualizar();
}
