import { escapeHtml, soDigitos } from "../../shared/security/sanitizer.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { confirmar } from "../../shared/ui/modalSheet.js";
import { ligarPassos, passoHtml } from "../../shared/ui/quantityStepper.js";
import { buscaHtml, ligarBusca } from "../../shared/ui/searchBox.js";
import { barra, obterTela, rodape } from "../../shared/ui/shell.js";
import { toast } from "../../shared/ui/toast.js";
import { vazioHtml } from "../../shared/ui/vazio.js";
import {
  dataCurta,
  dataHora,
  hojeSql,
  proximoFimDeSemana,
  sqlData,
} from "../../shared/utils/dateUtils.js";
import { plural } from "../../shared/utils/formatters.js";
import { abrirFormularioCliente } from "../clientes/clienteForm.view.js";
import { ClientesModel } from "../clientes/clientes.model.js";
import { ClientesViewModel } from "../clientes/clientes.viewmodel.js";
import {
  criarRascunhoVazio,
  definirRascunho,
  limparRascunho,
  obterRascunho,
} from "./novaReserva.store.js";
import {
  formatarDevolucao,
  formatarRetirada,
  NovaReservaViewModel,
} from "./novaReserva.viewmodel.js";
import { ReservasModel } from "./reservas.model.js";

const viewModel = new NovaReservaViewModel(new ReservasModel());
const clientesViewModel = new ClientesViewModel(new ClientesModel());

function wizardTopoHtml(etapaAtual) {
  const nomes = ["Período", "Kits e peças", "Cliente", "Revisão"];
  const itensHtml = nomes
    .map((nome, idx) => {
      const numero = idx + 1;
      const feita = numero < etapaAtual;
      const atual = numero === etapaAtual;

      let classeExtra = "";
      let attr = "disabled";
      if (feita) {
        classeExtra = "feita clicavel";
        attr = `data-ir-etapa="${numero}"`;
      } else if (atual) {
        classeExtra = "atual";
      }

      return `
        <button type="button" class="etapa-item ${classeExtra}" ${attr}>
          <span class="etapa-barra"></span>
          <span class="etapa-nome">${numero}. ${nome}</span>
        </button>
      `;
    })
    .join("");

  return `<div class="etapas-wizard" aria-label="Etapas da nova reserva">${itensHtml}</div>`;
}

async function renderEtapaPeriodo(topo, rascunho) {
  const proxSab = proximoFimDeSemana();
  const sabSeguinte = sqlData(new Date(new Date(`${proxSab}T12:00`).getTime() + 7 * 864e5));
  const tela = obterTela();

  tela.innerHTML = `
    ${topo}
    <div class="cartao">
      <div class="atalhos-row">
        <button type="button" class="atalho-pill" data-festa-rapida="${proxSab}">Próximo sábado (${dataCurta(proxSab)})</button>
        <button type="button" class="atalho-pill" data-festa-rapida="${sabSeguinte}">Sábado seguinte (${dataCurta(sabSeguinte)})</button>
      </div>
      <div class="campo"><label for="festa">Data da festa</label><input id="festa" type="date" value="${rascunho.festa}" min="${hojeSql()}"></div>
      <p class="rotulo" style="margin-bottom:6px">Retirada do material</p>
      <div class="dupla">
        <div class="campo"><input id="retData" type="date" aria-label="Data da retirada" value="${rascunho.retData}"></div>
        <div class="campo"><input id="retHora" type="time" aria-label="Hora da retirada" value="${rascunho.retHora}"></div>
      </div>
      <p class="rotulo" style="margin-bottom:6px">Devolução do material</p>
      <div class="dupla">
        <div class="campo"><input id="devData" type="date" aria-label="Data da devolução" value="${rascunho.devData}"></div>
        <div class="campo"><input id="devHora" type="time" aria-label="Hora da devolução" value="${rascunho.devHora}"></div>
      </div>
      <p class="erro-campo" id="erroP"></p>
      <p class="dica">Ao escolher a data da festa, sugerimos automaticamente retirar na véspera (15h) e devolver no dia seguinte (17h). Você pode ajustar como preferir.</p>
    </div>
  `;

  rodape('<button type="button" class="btn" id="seguir">Ver kits e peças livres</button>');

  const campos = ["festa", "retData", "retHora", "devData", "devHora"];
  const validar = () => {
    for (const campo of campos) {
      rascunho[campo] = qs(`#${campo}`, tela).value;
    }
    const msg = viewModel.validarPeriodo(rascunho);
    let textoErro = "";
    if (msg && rascunho.festa) {
      textoErro = msg;
    }
    qs("#erroP", tela).textContent = textoErro;
    qs("#seguir").disabled = Boolean(msg);
    return !msg;
  };

  const aplicarFesta = (valor) => {
    qs("#festa", tela).value = valor;
    const dataFesta = new Date(`${valor}T12:00`);
    if (!Number.isNaN(dataFesta.getTime())) {
      const vespera = sqlData(new Date(dataFesta.getTime() - 864e5));
      let retSugerida = vespera;
      if (vespera < hojeSql()) {
        retSugerida = hojeSql();
      }
      qs("#retData", tela).value = retSugerida;
      qs("#devData", tela).value = sqlData(new Date(dataFesta.getTime() + 864e5));
    }
    validar();
  };

  tela.querySelectorAll("[data-festa-rapida]").forEach((btn) => {
    btn.onclick = () => aplicarFesta(btn.dataset.festaRapida);
  });
  qs("#festa", tela).onchange = (ev) => aplicarFesta(ev.target.value);
  for (const campo of campos.slice(1)) {
    qs(`#${campo}`, tela).oninput = validar;
  }
  qs("#seguir").onclick = () => {
    if (validar()) {
      rascunho.etapa = 2;
      rascunho.disp = null;
      renderNovaReservaView();
    }
  };
  validar();
}

async function renderEtapaItens(topo, rascunho) {
  const { disponibilidade, kits } = await viewModel.carregarItens(rascunho);
  const livre = Object.fromEntries(disponibilidade.pecas.map((p) => [p.id_peca, p]));
  const dispKit = Object.fromEntries(disponibilidade.kits.map((k) => [k.id_kit, k]));

  rascunho.kits = rascunho.kits.filter((idKit) => dispKit[idKit] && dispKit[idKit].disponivel);

  const calcularNecessidade = () => {
    const mapa = {};
    for (const idKit of rascunho.kits) {
      const kit = kits.find((x) => x.id_kit === idKit);
      if (kit) {
        for (const peca of kit.pecas) {
          mapa[peca.id_peca] = (mapa[peca.id_peca] || 0) + peca.quantidade;
        }
      }
    }
    for (const [idPeca, qtd] of Object.entries(rascunho.pecas)) {
      mapa[idPeca] = (mapa[idPeca] || 0) + qtd;
    }
    return mapa;
  };

  const quantidadeNoKit = (idPeca) => {
    let soma = 0;
    for (const idKit of rascunho.kits) {
      const kit = kits.find((x) => x.id_kit === idKit);
      if (kit) {
        const achada = kit.pecas.find((p) => p.id_peca === Number(idPeca));
        if (achada) {
          soma += achada.quantidade;
        }
      }
    }
    return soma;
  };

  let filtro = "";
  let soLivres = false;
  const tela = obterTela();

  tela.innerHTML = `
    ${topo}
    <p class="dica" style="margin-bottom:14px">Disponibilidade em tempo real de <strong>${dataHora(formatarRetirada(rascunho))}</strong> até <strong>${dataHora(formatarDevolucao(rascunho))}</strong>.</p>
    <div class="secao">
      <div class="secao-topo"><h2>Kits prontos</h2></div>
      <div class="lista" id="kitsOp"></div>
    </div>
    <div class="secao">
      <div class="secao-topo">
        <h2>Peças avulsas</h2>
        <button type="button" class="link" id="toggleLivres">Mostrar só livres</button>
      </div>
      ${buscaHtml("qPeca", "Buscar peça avulsa", "", "Buscar peça")}
      <div class="cartao" id="pecasOp"></div>
    </div>
  `;

  rodape('<p class="resumo-acao" id="resumoItens"></p><button type="button" class="btn" id="seguir">Escolher cliente</button>');

  const resumo = () => {
    const necessidade = calcularNecessidade();
    const totalPecas = Object.values(necessidade).reduce((soma, v) => soma + v, 0);
    const excede = Object.entries(necessidade).filter(([id, q]) => {
      let saldoLivre = 0;
      if (livre[id]) {
        saldoLivre = livre[id].livre;
      }
      return saldoLivre < q;
    });

    const nAvulsas = Object.keys(rascunho.pecas).length;
    let textoResumo = "Escolha ao menos um kit ou uma peça avulsa";
    if (excede.length > 0) {
      const nomes = excede.map(([id]) => livre[id].descricao).join(", ");
      textoResumo = `Saldo insuficiente para: ${nomes}`;
    } else if (totalPecas > 0) {
      textoResumo = `${plural(rascunho.kits.length, "kit", "kits")} · ${plural(nAvulsas, "avulsa", "avulsas")} · ${plural(totalPecas, "peça", "peças")} no total`;
    }

    qs("#resumoItens").textContent = textoResumo;
    qs("#seguir").disabled = totalPecas === 0 || excede.length > 0;
  };

  const desenharKits = () => {
    const usadoPorOutros = (idKitAtual) => {
      const mapa = {};
      for (const idKit of rascunho.kits) {
        if (idKit === idKitAtual) {
          continue;
        }
        const kit = kits.find((k) => k.id_kit === idKit);
        if (kit) {
          for (const p of kit.pecas) {
            mapa[p.id_peca] = (mapa[p.id_peca] || 0) + p.quantidade;
          }
        }
      }
      return mapa;
    };

    qs("#kitsOp", tela).innerHTML = kits
      .map((k) => {
        const dk = dispKit[k.id_kit] || { disponivel: true, faltam: [] };
        const marcado = rascunho.kits.includes(k.id_kit);
        const outros = usadoPorOutros(k.id_kit);

        let faltamCombinado = dk.faltam;
        if (dk.disponivel) {
          faltamCombinado = k.pecas
            .filter((p) => {
              let disp = 0;
              if (livre[p.id_peca]) {
                disp = livre[p.id_peca].livre;
              }
              return disp - (outros[p.id_peca] || 0) < p.quantidade;
            })
            .map((p) => {
              let disp = 0;
              if (livre[p.id_peca]) {
                disp = livre[p.id_peca].livre;
              }
              const restante = Math.max(0, disp - (outros[p.id_peca] || 0));
              return `${p.descricao} (saldo restante ${restante})`;
            });
        }

        const podeSelecionar = marcado || (dk.disponivel && faltamCombinado.length === 0);
        let tagHtml = '<span class="tag erro">Indisponível</span>';
        let corpoHtml = `<p class="motivo-falta">Falta: ${escapeHtml(faltamCombinado.join("; "))}</p>`;
        if (podeSelecionar) {
          tagHtml = '<span class="tag ok">Disponível</span>';
          corpoHtml = `<p>${escapeHtml(k.pecas.map((p) => `${p.quantidade}× ${p.descricao}`).join(" · "))}</p>`;
        }

        return `
          <div class="cartao kit-opcao" role="checkbox" tabindex="0" data-kit="${k.id_kit}" aria-checked="${marcado}" aria-disabled="${!podeSelecionar}">
            <span class="marcador"></span>
            <div style="flex:1;min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <h3>${escapeHtml(k.nome)}</h3>
                ${tagHtml}
              </div>
              ${corpoHtml}
            </div>
          </div>
        `;
      })
      .join("");

    qs("#kitsOp", tela)
      .querySelectorAll("[data-kit]")
      .forEach((card) => {
        const alternar = () => {
          if (card.getAttribute("aria-disabled") === "true") {
            toast(
              "Esse kit não tem peças suficientes no período. Ofereça outro kit, avulsas ou outra data.",
              "erro"
            );
            return;
          }
          const id = Number(card.dataset.kit);
          if (rascunho.kits.includes(id)) {
            rascunho.kits = rascunho.kits.filter((x) => x !== id);
          } else {
            rascunho.kits = [...rascunho.kits, id];
          }

          for (const idPeca of Object.keys(rascunho.pecas)) {
            let disp = 0;
            if (livre[idPeca]) {
              disp = livre[idPeca].livre;
            }
            const lim = Math.max(0, disp - quantidadeNoKit(idPeca));
            if (rascunho.pecas[idPeca] > lim) {
              rascunho.pecas[idPeca] = lim;
            }
            if (!rascunho.pecas[idPeca]) {
              delete rascunho.pecas[idPeca];
            }
          }

          desenharKits();
          desenharPecas();
          resumo();
        };

        card.onclick = alternar;
        card.onkeydown = (event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            alternar();
          }
        };
      });
  };

  const desenharPecas = () => {
    const termo = filtro.trim().toLowerCase();
    const lista = disponibilidade.pecas.filter((p) => {
      const sobra = Math.max(0, p.livre - quantidadeNoKit(p.id_peca));
      const q = rascunho.pecas[p.id_peca] || 0;
      if (soLivres && sobra <= 0 && q === 0) {
        return false;
      }
      return !termo || p.descricao.toLowerCase().includes(termo);
    });

    const container = qs("#pecasOp", tela);
    if (lista.length === 0) {
      container.innerHTML = '<p class="dica">Nenhuma peça encontrada com esse filtro.</p>';
      return;
    }

    container.innerHTML = lista
      .map((p) => {
        const noKit = quantidadeNoKit(p.id_peca);
        const sobra = Math.max(0, p.livre - noKit);
        const q = rascunho.pecas[p.id_peca] || 0;

        let saldoTexto = '<span style="color:var(--erro)">Sem saldo no período</span>';
        if (sobra > 0) {
          let unidade = "livres";
          if (sobra === 1) {
            unidade = "livre";
          }
          saldoTexto = `${sobra} ${unidade}`;
        }

        let kitTexto = "";
        if (noKit > 0) {
          kitTexto = ` · ${noKit}× no kit`;
        }

        let ocTexto = "";
        if (p.em_ocorrencia > 0) {
          ocTexto = ` · ${p.em_ocorrencia} em ocorrência`;
        }

        return `
          <div class="item">
            <div>
              <h4>${escapeHtml(p.descricao)}</h4>
              <p>${saldoTexto}${kitTexto}${ocTexto}</p>
            </div>
            ${passoHtml(p.id_peca, q, Math.max(q, sobra))}
          </div>
        `;
      })
      .join("");

    ligarPassos(container, (idPeca, valor) => {
      if (valor > 0) {
        rascunho.pecas[idPeca] = valor;
      } else {
        delete rascunho.pecas[idPeca];
      }
      resumo();
    });
  };

  ligarBusca("qPeca", (valor) => {
    filtro = valor;
    desenharPecas();
  });

  qs("#toggleLivres", tela).onclick = () => {
    soLivres = !soLivres;
    if (soLivres) {
      qs("#toggleLivres", tela).textContent = "Mostrar todas";
    } else {
      qs("#toggleLivres", tela).textContent = "Mostrar só livres";
    }
    desenharPecas();
  };

  qs("#seguir").onclick = () => {
    rascunho.etapa = 3;
    renderNovaReservaView();
  };

  desenharKits();
  desenharPecas();
  resumo();
}

async function renderEtapaCliente(topo, rascunho) {
  const lista = await viewModel.carregarClientes();
  let filtro = "";
  const tela = obterTela();

  tela.innerHTML = `
    ${topo}
    ${buscaHtml("qCli", "Buscar por nome ou telefone", "", "Buscar cliente")}
    <button type="button" class="btn sec" id="novoCli" style="margin-bottom:12px">+ Cadastrar novo cliente</button>
    <div class="lista" id="clis"></div>
  `;

  rodape('<p class="resumo-acao" id="cliSel"></p><button type="button" class="btn" id="seguir">Revisar reserva</button>');

  const desenhar = () => {
    const f = filtro.trim().toLowerCase();
    const fd = soDigitos(filtro);
    const rows = lista.filter((c) => {
      if (!f) {
        return true;
      }
      return c.nome.toLowerCase().includes(f) || (Boolean(fd) && soDigitos(c.telefone).includes(fd));
    });

    const container = qs("#clis", tela);
    if (rows.length > 0) {
      container.innerHTML = rows
        .map((c) => {
          let instaTexto = "";
          if (c.instagram) {
            instaTexto = ` · ${escapeHtml(c.instagram)}`;
          }
          return `
            <div class="cartao kit-opcao" role="radio" tabindex="0" data-cli="${c.id_cliente}" aria-checked="${rascunho.id_cliente === c.id_cliente}">
              <span class="marcador" style="border-radius:50%"></span>
              <div>
                <h3>${escapeHtml(c.nome)}</h3>
                <p>${escapeHtml(c.telefone)}${instaTexto} · ${plural(c.reservas, "reserva", "reservas")}</p>
              </div>
            </div>
          `;
        })
        .join("");
    } else {
      container.innerHTML = vazioHtml(
        ICONES.clientes,
        "Nenhum cliente encontrado",
        "Toque no botão acima para cadastrar em segundos."
      );
    }

    container.querySelectorAll("[data-cli]").forEach((el) => {
      const selecionar = () => {
        rascunho.id_cliente = Number(el.dataset.cli);
        desenhar();
      };
      el.onclick = selecionar;
      el.onkeydown = (event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          selecionar();
        }
      };
    });

    const selecionado = lista.find((x) => x.id_cliente === rascunho.id_cliente);
    if (selecionado) {
      qs("#cliSel").textContent = `Cliente selecionado: ${selecionado.nome}`;
    } else {
      qs("#cliSel").textContent = "Toque em um cliente para continuar";
    }
    qs("#seguir").disabled = !selecionado;
  };

  ligarBusca("qCli", (valor) => {
    filtro = valor;
    desenhar();
  });

  qs("#novoCli", tela).onclick = () => {
    abrirFormularioCliente(null, clientesViewModel, async (novo) => {
      lista.push({ ...novo, reservas: 0 });
      lista.sort((a, b) => a.nome.localeCompare(b.nome));
      rascunho.id_cliente = novo.id_cliente;
      desenhar();
    });
  };

  qs("#seguir").onclick = () => {
    rascunho.etapa = 4;
    renderNovaReservaView();
  };

  desenhar();
}

async function renderEtapaRevisao(topo, rascunho) {
  const { kits, clientes } = await viewModel.carregarRevisao();
  const cliente = clientes.find((x) => x.id_cliente === rascunho.id_cliente);
  if (!cliente) {
    rascunho.etapa = 3;
    await renderNovaReservaView();
    return;
  }

  let pecasDisp = [];
  if (rascunho.disp && rascunho.disp.pecas) {
    pecasDisp = rascunho.disp.pecas;
  }
  const nomes = Object.fromEntries(pecasDisp.map((p) => [p.id_peca, p.descricao]));
  const linhas = [];

  for (const idKit of rascunho.kits) {
    const k = kits.find((x) => x.id_kit === idKit);
    if (k) {
      for (const p of k.pecas) {
        linhas.push([k.nome, p.descricao, p.quantidade]);
      }
    }
  }
  for (const [idPeca, qtd] of Object.entries(rascunho.pecas)) {
    const nomePeca = nomes[idPeca] || `Peça #${idPeca}`;
    linhas.push(["Avulsa", nomePeca, qtd]);
  }

  const totalPecas = linhas.reduce((soma, [, , q]) => soma + q, 0);
  const grupos = {};
  for (const [origem, desc, qtd] of linhas) {
    if (!grupos[origem]) {
      grupos[origem] = [];
    }
    grupos[origem].push([desc, qtd]);
  }

  const itensHtml = Object.entries(grupos)
    .map(([origem, lista]) => {
      const linhasHtml = lista
        .map(([d, q]) => `<div class="item"><h4>${escapeHtml(d)}</h4><b>${q}×</b></div>`)
        .join("");
      return `<p class="grupo-titulo">${escapeHtml(origem)}</p>${linhasHtml}`;
    })
    .join("");

  const tela = obterTela();
  tela.innerHTML = `
    ${topo}
    <div class="cartao">
      <dl class="info">
        <dt>Cliente</dt><dd>${escapeHtml(cliente.nome)}</dd>
        <dt>WhatsApp</dt><dd>${escapeHtml(cliente.telefone)}</dd>
        <dt>Data da festa</dt><dd>${dataCurta(rascunho.festa)}</dd>
        <dt>Retirada</dt><dd>${dataHora(formatarRetirada(rascunho))}</dd>
        <dt>Devolução</dt><dd>${dataHora(formatarDevolucao(rascunho))}</dd>
      </dl>
    </div>
    <div class="secao">
      <div class="secao-topo">
        <h2>Lista da reserva · ${plural(totalPecas, "peça", "peças")}</h2>
        <button type="button" class="link" id="editarItens">Alterar itens</button>
      </div>
      <div class="cartao">${itensHtml}</div>
      <p class="dica" style="margin-top:8px">A lista fica salva peça por peça: mudanças futuras nos kits não alteram esta reserva.</p>
    </div>
    <div class="secao">
      <div class="campo">
        <label for="obsN">Observação do atendimento (opcional)</label>
        <input id="obsN" maxlength="500" value="${escapeHtml(rascunho.observacao)}" placeholder="Ex.: pedido pelo WhatsApp, retirar às 15h">
      </div>
    </div>
  `;

  rodape('<button type="button" class="btn laranja" id="registrar">Confirmar e registrar reserva</button>');

  qs("#editarItens", tela).onclick = () => {
    rascunho.etapa = 2;
    renderNovaReservaView();
  };
  qs("#obsN", tela).oninput = (ev) => {
    rascunho.observacao = ev.target.value;
  };
  qs("#registrar").onclick = async () => {
    const btn = qs("#registrar");
    btn.disabled = true;
    btn.textContent = "Registrando...";
    try {
      const criada = await viewModel.registrarReserva(rascunho);
      limparRascunho();
      toast(`Reserva nº ${criada.id_reserva} registrada com sucesso!`, "ok");
      window.location.hash = `reserva-${criada.id_reserva}`;
    } catch (erro) {
      btn.disabled = false;
      btn.textContent = "Confirmar e registrar reserva";
      toast(erro.message, "erro");
      if (/indispon/i.test(erro.message)) {
        rascunho.etapa = 2;
        await renderNovaReservaView();
      }
    }
  };
}

export async function renderNovaReservaView() {
  const rascunho = obterRascunho();
  const nomes = ["", "Período", "Kits e peças", "Cliente", "Revisão"];
  const etapas = [null, renderEtapaPeriodo, renderEtapaItens, renderEtapaCliente, renderEtapaRevisao];

  let voltar = null;
  if (rascunho.etapa > 1) {
    voltar = () => {
      rascunho.etapa -= 1;
      renderNovaReservaView();
    };
  }

  let acao = "";
  if (rascunho.etapa > 1 || rascunho.festa) {
    acao = '<button type="button" class="barra-acao" id="recomecar">Limpar</button>';
  }

  barra({
    titulo: "Nova reserva",
    sub: `Passo ${rascunho.etapa} de 4 · ${nomes[rascunho.etapa]}`,
    voltar,
    acao,
  });

  const btnRecomecar = qs("#recomecar");
  if (btnRecomecar) {
    btnRecomecar.onclick = () => {
      confirmar(
        "Limpar reserva?",
        "Os dados preenchidos neste rascunho serão descartados.",
        "Limpar",
        () => {
          definirRascunho(criarRascunhoVazio());
          renderNovaReservaView();
        }
      );
    };
  }

  rodape("");
  const topo = wizardTopoHtml(rascunho.etapa);
  await etapas[rascunho.etapa](topo, rascunho);

  obterTela()
    .querySelectorAll("[data-ir-etapa]")
    .forEach((btn) => {
      btn.onclick = () => {
        rascunho.etapa = Number(btn.dataset.irEtapa);
        renderNovaReservaView();
      };
    });

  window.scrollTo(0, 0);
}
