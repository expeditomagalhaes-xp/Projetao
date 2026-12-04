import { apiRequest, isModoDemo } from "../../shared/api/httpClient.js";
import { ICONES, qs } from "../../shared/ui/dom.js";
import { barra, confirmarResetDemo, obterTela } from "../../shared/ui/shell.js";
import { plural } from "../../shared/utils/formatters.js";

export async function renderCadastrosView(aoResetarDemo) {
  barra({ titulo: "Cadastros", sub: "Estoque, clientes, kits e consultas" });
  const [clientes, pecas, kits] = await Promise.all([
    apiRequest("/clientes"),
    apiRequest("/pecas"),
    apiRequest("/kits"),
  ]);

  const totalUnidades = pecas.reduce((soma, p) => soma + Number(p.quantidade_estoque), 0);
  const emOcorrencia = pecas.reduce((soma, p) => soma + Number(p.em_ocorrencia || 0), 0);

  let detalheOc = "";
  if (emOcorrencia > 0) {
    detalheOc = ` (${emOcorrencia} em ocorrência)`;
  }

  let blocoDemoHtml = "";
  if (isModoDemo()) {
    blocoDemoHtml = `
      <div class="secao">
        <div class="cartao">
          <h3 style="font-size:1rem;margin-bottom:4px">Modo demonstração</h3>
          <p class="dica" style="margin-bottom:12px">Os dados de exemplo ficam salvos apenas neste navegador (ideal para demonstração no GitHub Pages).</p>
          <button type="button" class="btn sec peq" id="resetDemo">Restaurar dados de exemplo</button>
        </div>
      </div>
    `;
  }

  const tela = obterTela();
  tela.innerHTML = `
    <div class="lista grade-2">
      <a class="cartao menu-item toque" href="#disponibilidade"><span class="ic">${ICONES.relogio}</span><div><h3>Disponibilidade</h3><p>Consultar kits e peças livres em um período</p></div></a>
      <a class="cartao menu-item toque" href="#clientes"><span class="ic">${ICONES.clientes}</span><div><h3>Clientes</h3><p>${plural(clientes.length, "cliente cadastrado", "clientes cadastrados")}</p></div></a>
      <a class="cartao menu-item toque" href="#pecas"><span class="ic">${ICONES.pecas}</span><div><h3>Peças e estoque</h3><p>${plural(pecas.length, "peça", "peças")} · ${totalUnidades} un.${detalheOc}</p></div></a>
      <a class="cartao menu-item toque" href="#kits"><span class="ic">${ICONES.kits}</span><div><h3>Kits</h3><p>${plural(kits.length, "kit montado", "kits montados")}</p></div></a>
    </div>
    ${blocoDemoHtml}
  `;

  const btnReset = qs("#resetDemo", tela);
  if (btnReset) {
    btnReset.onclick = () => confirmarResetDemo(aoResetarDemo);
  }
}
