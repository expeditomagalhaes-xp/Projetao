import {
  escapeHtml,
  sanitizeTelUrl,
  sanitizeWhatsAppUrl,
} from "../../shared/security/sanitizer.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { abrirFolha, fecharFolha } from "../../shared/ui/modalSheet.js";
import { barra, obterTela, rodape } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { copiarTexto } from "../../shared/utils/clipboard.js";
import { dataCurta, dataHora } from "../../shared/utils/dateUtils.js";
import { dinheiro, MOMENTO, plural, tagStatus, textoResolucao } from "../../shared/utils/formatters.js";
import { DetalheReservaViewModel, gerarTextoListaReserva } from "./detalheReserva.viewmodel.js";
import { ReservasModel } from "./reservas.model.js";

const viewModel = new DetalheReservaViewModel(new ReservasModel());

export async function renderDetalheReservaView(idReserva) {
  const { detalhe, etapa, grupos, totalPecas, momentoPadrao, momentoPermitido } =
    await viewModel.carregar(idReserva);
  const r = detalhe.reserva;

  barra({
    titulo: `Reserva nº ${r.id_reserva}`,
    sub: r.cliente,
    voltar: "reservas",
  });

  let classeRetirada = "";
  if (etapa >= 2) {
    classeRetirada = "feito";
  }

  let classeDevolucao = "";
  let rotuloDevolucao = "Devolvida";
  if (r.status === "DEVOLVIDA_COM_OCORRENCIA") {
    classeDevolucao = "problema";
    rotuloDevolucao = "Com ocorrência";
  } else if (etapa >= 3) {
    classeDevolucao = "feito";
  }

  let contratoHtml = "";
  if (detalhe.contrato) {
    contratoHtml = `
      <div class="secao" style="margin-top:0">
        <div class="secao-topo"><h2>Contrato de locação</h2></div>
        <div class="cartao">
          <p class="dica" style="margin-bottom:6px">Firmado em ${dataHora(detalhe.contrato.data_hora_assinatura)}</p>
          <p>${escapeHtml(detalhe.contrato.condicoes)}</p>
        </div>
      </div>
    `;
  }

  let observacoesHtml = '<p class="dica">Nenhuma observação registrada ainda.</p>';
  if (detalhe.observacoes.length > 0) {
    observacoesHtml = detalhe.observacoes
      .map(
        (o) => `
        <div class="nota">
          <p class="quando"><span class="tag neutra">${MOMENTO[o.momento]}</span>${dataHora(o.data_hora)}</p>
          <p>${escapeHtml(o.texto)}</p>
        </div>
      `
      )
      .join("");
  }

  const listaGruposHtml = Object.entries(grupos)
    .map(([origem, itens]) => {
      const itensHtml = itens
        .map((i) => `<div class="item"><div><h4>${escapeHtml(i.descricao)}</h4></div><b>${i.quantidade}×</b></div>`)
        .join("");
      return `<p class="grupo-titulo">${escapeHtml(origem)}</p>${itensHtml}`;
    })
    .join("");

  let ocorrenciasHtml = "";
  if (detalhe.ocorrencias.length > 0) {
    const listaOc = detalhe.ocorrencias
      .map((o) => {
        let tipoTexto = "Faltando";
        if (o.tipo === "QUEBRADA") {
          tipoTexto = "Quebrada";
        }
        let resTexto = "";
        if (o.resolvida && o.data_resolucao) {
          resTexto = ` · ${escapeHtml(textoResolucao(o))}`;
        }
        let badge = '<span class="tag erro">Em aberto</span>';
        if (o.resolvida) {
          badge = '<span class="tag ok">Resolvida</span>';
        }
        return `
          <div class="item">
            <div>
              <h4>${o.quantidade}× ${escapeHtml(o.descricao)}</h4>
              <p>${tipoTexto} · ${dinheiro(o.valor_informado)}${resTexto}</p>
            </div>
            ${badge}
          </div>
        `;
      })
      .join("");

    ocorrenciasHtml = `
      <div class="secao" style="margin-top:0">
        <div class="secao-topo"><h2>Ocorrências</h2><a href="#ocorrencias">gerenciar</a></div>
        <div class="cartao">${listaOc}</div>
      </div>
    `;
  }

  const primeiroNome = r.cliente.split(" ")[0];
  const msgZap = `Olá, ${primeiroNome}! Aqui é da Pegue e Monte, sobre a sua reserva nº ${r.id_reserva}.`;

  const tela = obterTela();
  tela.innerHTML = `
    <div class="detalhe-grid">
      <div class="detalhe-col">
        <div class="cartao">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px">
            ${tagStatus(r.status)}
            <span class="dica">Pedido em ${dataCurta(r.data_pedido)}</span>
          </div>
          <div class="trilha">
            <div class="feito">Reservada</div>
            <div class="${classeRetirada}">Retirada</div>
            <div class="${classeDevolucao}">${rotuloDevolucao}</div>
          </div>
        </div>

        <div class="cartao">
          <dl class="info">
            <dt>Número</dt><dd>nº ${r.id_reserva}</dd>
            <dt>Cliente</dt><dd><a class="link" style="padding:0;min-height:auto" href="#cliente-${r.id_cliente}">${escapeHtml(r.cliente)}</a></dd>
            <dt>Telefone</dt><dd>${escapeHtml(r.telefone)}</dd>
            <dt>Festa</dt><dd>${dataCurta(r.data_festa)}</dd>
            <dt>Retirada</dt><dd>${dataHora(r.data_hora_retirada)}</dd>
            <dt>Devolução</dt><dd>${dataHora(r.data_hora_devolucao)}</dd>
          </dl>
          <div class="contato">
            <a class="btn zap peq" style="flex:1" href="${escapeHtml(sanitizeWhatsAppUrl(r.telefone, msgZap))}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
            <a class="btn sec peq" style="flex:1" href="${escapeHtml(sanitizeTelUrl(r.telefone))}">${ICONES.tel}<span>Ligar</span></a>
          </div>
        </div>

        ${contratoHtml}

        <div class="secao bloco-obs" style="margin-top:0">
          <div class="secao-topo"><h2>Observações</h2></div>
          <div class="cartao">
            ${observacoesHtml}
            <button type="button" class="btn sec peq" id="novaObs" style="margin-top:12px;width:100%">+ Adicionar observação</button>
          </div>
        </div>
      </div>

      <div class="detalhe-col">
        <div class="secao" style="margin-top:0">
          <div class="secao-topo">
            <h2>Lista de reserva · ${plural(totalPecas, "peça", "peças")}</h2>
            <button type="button" class="link" id="compartilhar">Enviar lista</button>
          </div>
          <div class="cartao">${listaGruposHtml}</div>
        </div>
        ${ocorrenciasHtml}
      </div>
    </div>
  `;

  if (r.status === "RESERVADA") {
    rodape(`<a class="btn laranja" href="#retirada-${r.id_reserva}">Conferir saída e retirar</a>`);
  } else if (r.status === "RETIRADA") {
    rodape(`<a class="btn laranja" href="#devolucao-${r.id_reserva}">Conferir devolução</a>`);
  }

  qs("#compartilhar", tela).onclick = () => {
    const texto = gerarTextoListaReserva(r, detalhe.itens);
    abrirFolha(
      "Enviar lista de reserva",
      `
        <p class="dica" style="margin-bottom:12px">Use esta lista para separar o material, enviar ao cliente e conferir saída e devolução.</p>
        <div class="previa-lista">${escapeHtml(texto)}</div>
        <div class="btns">
          <button type="button" class="btn sec" id="copiar">Copiar lista</button>
          <a class="btn zap" href="${escapeHtml(sanitizeWhatsAppUrl(r.telefone, texto))}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
        </div>
      `,
      (cx) => {
        cx.querySelector("#copiar").onclick = async () => {
          const ok = await copiarTexto(texto);
          if (ok) {
            toast("Lista copiada para a área de transferência.", "ok");
          } else {
            toast("Não foi possível copiar automaticamente.", "erro");
          }
        };
      }
    );
  };

  qs("#novaObs", tela).onclick = () => {
    const botoesMomento = Object.entries(MOMENTO)
      .map(([chave, rotulo]) => {
        let attrDisabled = " disabled";
        if (momentoPermitido(chave)) {
          attrDisabled = "";
        }
        return `<button type="button" data-m="${chave}" aria-pressed="${chave === momentoPadrao}"${attrDisabled}>${rotulo}</button>`;
      })
      .join("");

    abrirFolha(
      "Nova observação",
      `
        <div class="campo">
          <span class="rotulo">Momento</span>
          <div class="seg" role="group">${botoesMomento}</div>
        </div>
        <div class="campo">
          <label for="txtObs">Observação</label>
          <textarea id="txtObs" maxlength="500" placeholder="Ex.: cliente pediu para retirar às 15h"></textarea>
          <div class="campo-rodape"><span>Salvo no histórico da reserva</span><span id="obsCont">0/500</span></div>
        </div>
        <button type="button" class="btn" id="salvarObs">Salvar observação</button>
      `,
      (cx) => {
        let momento = momentoPadrao;
        const txt = cx.querySelector("#txtObs");
        txt.oninput = () => {
          cx.querySelector("#obsCont").textContent = `${txt.value.length}/500`;
        };
        cx.querySelectorAll("[data-m]").forEach((btn) => {
          btn.onclick = () => {
            momento = btn.dataset.m;
            cx.querySelectorAll("[data-m]").forEach((outro) => {
              outro.setAttribute("aria-pressed", String(outro === btn));
            });
          };
        });
        cx.querySelector("#salvarObs").onclick = async () => {
          const texto = txt.value.trim();
          if (!texto) {
            toast("Escreva a observação.", "erro");
            return;
          }
          try {
            await viewModel.salvarObservacao(idReserva, momento, texto);
            fecharFolha();
            toast("Observação salva.", "ok");
            await renderDetalheReservaView(idReserva);
          } catch (erro) {
            toast(erro.message, "erro");
          }
        };
      }
    );
  };
}
