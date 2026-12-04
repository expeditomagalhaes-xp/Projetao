import { qs } from "./dom.js";
import { escapeHtml } from "../security/sanitizer.js";

export function fecharFolha() {
  const folha = qs("#folha");
  const fundo = qs("#folhaFundo");
  if (folha) {
    folha.hidden = true;
  }
  if (fundo) {
    fundo.hidden = true;
  }
  document.body.style.overflow = "";
}

export function abrirFolha(titulo, html, aoMontar) {
  qs("#folhaTitulo").textContent = titulo;
  const corpo = qs("#folhaCorpo");
  corpo.innerHTML = html;
  qs("#folha").hidden = false;
  qs("#folhaFundo").hidden = false;
  document.body.style.overflow = "hidden";
  if (typeof aoMontar === "function") {
    aoMontar(corpo);
  }
  setTimeout(() => {
    const campoFoco = corpo.querySelector("input, select, textarea");
    if (campoFoco) {
      campoFoco.focus();
    }
  }, 60);
}

export function confirmar(titulo, textoHtml, rotulo, aoConfirmar, perigo = false) {
  let classeBtn = "btn";
  if (perigo) {
    classeBtn = "btn perigo";
  }
  abrirFolha(
    titulo,
    `<p class="dica" style="margin-bottom:18px">${textoHtml}</p>
     <div class="btns">
       <button class="btn sec" type="button" id="cNao">Cancelar</button>
       <button class="${classeBtn}" type="button" id="cSim">${escapeHtml(rotulo)}</button>
     </div>`,
    (cx) => {
      cx.querySelector("#cNao").onclick = fecharFolha;
      cx.querySelector("#cSim").onclick = async () => {
        fecharFolha();
        await aoConfirmar();
      };
    }
  );
}

export function inicializarFolha() {
  const btnFechar = qs("#folhaFechar");
  const fundo = qs("#folhaFundo");
  if (btnFechar) {
    btnFechar.onclick = fecharFolha;
  }
  if (fundo) {
    fundo.onclick = fecharFolha;
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      fecharFolha();
    }
  });
}
