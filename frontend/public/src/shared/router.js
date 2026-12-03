import { escapeHtml } from "../security/sanitizer.js";
import { ICONES, qs, qsa } from "./dom.js";
import { fecharFolha } from "./modalSheet.js";
import { carregando, obterTela, rodape } from "./shell.js";
import { vazioHtml } from "./vazio.js";

export function createRouter(rotas) {
  async function navegar() {
    const hash = window.location.hash.slice(1) || "agenda";
    fecharFolha();
    rodape("");

    for (const rota of rotas) {
      const match = hash.match(rota.pattern);
      if (!match) {
        continue;
      }

      document.body.classList.toggle("sem-abas", rota.aba === null);
      document.body.classList.toggle("tela-estreita", Boolean(rota.estreita));

      let abaMobile = rota.aba;
      if (rota.aba === "disponibilidade") {
        abaMobile = "mais";
      }

      qsa(".abas a").forEach((link) => {
        link.classList.toggle("ativa", link.dataset.aba === abaMobile);
      });
      qsa(".sidebar a[data-aba]").forEach((link) => {
        link.classList.toggle("ativa", link.dataset.aba === rota.aba);
      });

      window.scrollTo(0, 0);
      carregando(rota.aba === "agenda");

      try {
        let paramId;
        if (match[1]) {
          paramId = Number(match[1]);
        }
        await rota.handler(paramId);
      } catch (erro) {
        obterTela().innerHTML = vazioHtml(
          ICONES.alerta,
          "Não foi possível carregar os dados",
          escapeHtml(erro.message),
          '<button type="button" class="btn sec peq" id="tentarNovamente">Tentar novamente</button>'
        );
        const btnTentar = qs("#tentarNovamente");
        if (btnTentar) {
          btnTentar.onclick = navegar;
        }
      }

      obterTela().focus({ preventScroll: true });
      return;
    }

    window.location.hash = "agenda";
  }

  return { navegar };
}
