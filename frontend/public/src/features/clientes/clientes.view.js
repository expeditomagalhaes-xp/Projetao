import {
  escapeHtml,
  sanitizeTelUrl,
  sanitizeWhatsAppUrl,
} from "../../shared/security/sanitizer.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { buscaHtml, ligarBusca } from "../../shared/ui/searchBox.js";
import { barra, obterTela, rodape } from "../../shared/ui/shell.js";
import { vazioHtml } from "../../shared/ui/vazio.js";
import { dinheiro, plural } from "../../shared/utils/formatters.js";
import { criarRascunhoVazio, definirRascunho } from "../reservas/novaReserva.store.js";
import { renderCartaoReserva } from "../reservas/reservaCard.component.js";
import { abrirFormularioCliente } from "./clienteForm.view.js";
import { ClientesModel } from "./clientes.model.js";
import { ClientesViewModel } from "./clientes.viewmodel.js";

const viewModel = new ClientesViewModel(new ClientesModel());

function renderizarListaClientes(tela) {
  const rows = viewModel.filtrar();
  const listaEl = qs("#lc", tela);

  if (rows.length === 0) {
    listaEl.innerHTML = `<div style="grid-column:1/-1">${vazioHtml(
      ICONES.clientes,
      "Nenhum cliente encontrado",
      "Tente outro nome ou cadastre um novo cliente."
    )}</div>`;
    return;
  }

  listaEl.innerHTML = rows
    .map((c) => {
      let sufixoInsta = "";
      if (c.instagram) {
        sufixoInsta = ` · ${escapeHtml(c.instagram)}`;
      }
      return `
        <a class="cartao reserva-card toque" href="#cliente-${c.id_cliente}">
          <div class="linha1"><h3>${escapeHtml(c.nome)}</h3><span class="tag neutra">${plural(c.reservas, "reserva", "reservas")}</span></div>
          <p class="meta">${escapeHtml(c.telefone)}${sufixoInsta}</p>
        </a>
      `;
    })
    .join("");
}

export async function renderClientesView() {
  barra({
    titulo: "Clientes",
    voltar: "mais",
    acao: '<button type="button" class="barra-acao" id="novoC">+ Novo</button>',
  });

  viewModel.busca = "";
  await viewModel.carregar();

  const tela = obterTela();
  tela.innerHTML = `
    ${buscaHtml("qC", "Buscar por nome ou telefone", "", "Buscar cliente")}
    <div class="lista grade-2" id="lc"></div>
  `;

  ligarBusca("qC", (valor) => {
    viewModel.busca = valor;
    renderizarListaClientes(tela);
  });

  qs("#novoC").onclick = () => {
    abrirFormularioCliente(null, viewModel, () => renderClientesView());
  };

  renderizarListaClientes(tela);
}

export async function renderDetalheClienteView(idCliente) {
  const { cliente, reservas, minhasOcorrencias, valorOcorrencias } =
    await viewModel.carregarDetalhe(idCliente);

  barra({
    titulo: cliente.nome,
    sub: cliente.telefone,
    voltar: "clientes",
    acao: '<button type="button" class="barra-acao" id="editC">Alterar</button>',
  });

  let instagramTexto = "—";
  if (cliente.instagram) {
    instagramTexto = cliente.instagram;
  }

  let resumoValorOc = "";
  if (minhasOcorrencias.length > 0) {
    resumoValorOc = ` · ${dinheiro(valorOcorrencias)}`;
  }

  let reservasHtml = "";
  if (reservas.length > 0) {
    reservasHtml = reservas.map(renderCartaoReserva).join("");
  } else {
    reservasHtml = `<div style="grid-column:1/-1">${vazioHtml(
      ICONES.agenda,
      "Nenhuma reserva ainda",
      "Use o botão abaixo para criar a primeira reserva deste cliente."
    )}</div>`;
  }

  const tela = obterTela();
  tela.innerHTML = `
    <div class="cartao">
      <dl class="info">
        <dt>Telefone</dt><dd>${escapeHtml(cliente.telefone)}</dd>
        <dt>Instagram</dt><dd>${escapeHtml(instagramTexto)}</dd>
        <dt>Reservas</dt><dd>${reservas.length}</dd>
        <dt>Ocorrências</dt><dd>${minhasOcorrencias.length}${resumoValorOc}</dd>
      </dl>
      <div class="contato">
        <a class="btn zap peq" style="flex:1" href="${escapeHtml(sanitizeWhatsAppUrl(cliente.telefone))}" target="_blank" rel="noopener">${ICONES.zap}<span>WhatsApp</span></a>
        <a class="btn sec peq" style="flex:1" href="${escapeHtml(sanitizeTelUrl(cliente.telefone))}">${ICONES.tel}<span>Ligar</span></a>
      </div>
    </div>
    <div class="secao">
      <div class="secao-topo"><h2>Histórico de reservas</h2></div>
      <div class="lista grade-2">${reservasHtml}</div>
    </div>
  `;

  rodape('<button type="button" class="btn laranja" id="reservarC">+ Nova reserva para este cliente</button>');
  qs("#reservarC").onclick = () => {
    const rascunho = criarRascunhoVazio();
    rascunho.id_cliente = idCliente;
    definirRascunho(rascunho);
    window.location.hash = "nova";
  };
  qs("#editC").onclick = () => {
    abrirFormularioCliente(cliente, viewModel, () => renderDetalheClienteView(idCliente));
  };
}
