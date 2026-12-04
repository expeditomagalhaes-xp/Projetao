import { apiRequest, isModoDemo, resetarDemo } from "../api/httpClient.js";
import { qs } from "./dom.js";
import { confirmar } from "./modalSheet.js";
import { toast } from "./toast.js";

export function obterTela() {
  return qs("#tela");
}

export function barra({ titulo, sub = "", voltar = null, acao = "" }) {
  qs("#titulo").textContent = titulo;
  qs("#subtitulo").textContent = sub;
  document.title = `${titulo} · Pegue e Monte`;

  const btnVoltar = qs("#voltar");
  btnVoltar.hidden = !voltar;
  btnVoltar.onclick = () => {
    if (typeof voltar === "function") {
      voltar();
      return;
    }
    window.location.hash = voltar;
  };
  qs("#barraAcao").innerHTML = acao;
}

export function rodape(html) {
  const anterior = qs(".rodape-acao");
  if (anterior) {
    anterior.remove();
  }
  if (!html) {
    return;
  }
  const div = document.createElement("div");
  div.className = "rodape-acao";
  div.innerHTML = `<div class="rodape-acao-interno">${html}</div>`;
  qs(".app").appendChild(div);
}

export function carregando(comKpis = false) {
  let kpisHtml = "";
  if (comKpis) {
    kpisHtml =
      '<div class="esqueleto-kpis"><div class="esqueleto"></div><div class="esqueleto"></div><div class="esqueleto"></div></div>';
  }
  obterTela().innerHTML = `
    <div class="esqueleto-wrap">
      ${kpisHtml}
      <div class="esqueleto alto"></div>
      <div class="esqueleto"></div>
      <div class="esqueleto"></div>
    </div>
  `;
}

export async function atualizarContadorOcorrencias() {
  try {
    const abertas = await apiRequest("/ocorrencias?situacao=abertas");
    for (const id of ["#contOc", "#contOcDesk"]) {
      const contador = qs(id);
      if (!contador) {
        continue;
      }
      contador.hidden = abertas.length === 0;
      contador.textContent = abertas.length;
    }
  } catch {
    // Contador é opcional
  }
}

export function confirmarResetDemo(aoResetar) {
  confirmar(
    "Restaurar dados de exemplo?",
    "Todas as alterações feitas no modo demonstração serão desfeitas.",
    "Restaurar",
    async () => {
      resetarDemo();
      if (typeof aoResetar === "function") {
        aoResetar();
      }
      toast("Dados de exemplo restaurados.", "ok");
      await atualizarContadorOcorrencias();
    },
    true
  );
}

export function atualizarStatusAmbiente(aoResetar) {
  const banner = qs("#bannerDemo");
  const statusEl = qs("#sidebarStatus");
  const demoAtivo = isModoDemo();

  if (banner) {
    banner.hidden = !demoAtivo;
  }

  if (statusEl) {
    if (demoAtivo) {
      statusEl.innerHTML = `
        <span class="status-ponto demo">Modo demonstração</span>
        <span>Dados de exemplo salvos só neste navegador.</span>
        <button type="button" class="link" id="sidebarReset" style="padding:2px 0;min-height:auto">Restaurar exemplo</button>
      `;
      const btn = qs("#sidebarReset");
      if (btn) {
        btn.onclick = () => confirmarResetDemo(aoResetar);
      }
    } else {
      statusEl.innerHTML = `
        <span class="status-ponto">Banco MySQL ativo</span>
        <span>Operação em tempo real (Node.js puro).</span>
      `;
    }
  }
}
