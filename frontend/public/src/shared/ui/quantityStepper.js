import { escapeHtml } from "../security/sanitizer.js";

export function passoHtml(id, valor, max, min = 0) {
  let disMin = "";
  if (valor <= min) {
    disMin = "disabled";
  }
  let disMax = "";
  if (valor >= max) {
    disMax = "disabled";
  }

  return `
    <div class="passo" data-passo="${escapeHtml(id)}" data-min="${min}" data-max="${max}">
      <button type="button" data-d="-1" aria-label="Diminuir" ${disMin}>−</button>
      <output>${valor}</output>
      <button type="button" data-d="1" aria-label="Aumentar" ${disMax}>+</button>
    </div>
  `;
}

export function ligarPassos(raiz, aoMudar) {
  raiz.querySelectorAll("[data-passo]").forEach((passo) => {
    passo.querySelectorAll("button").forEach((botao) => {
      botao.onclick = () => {
        const out = passo.querySelector("output");
        const min = Number(passo.dataset.min);
        const max = Number(passo.dataset.max);
        const novoValor = Math.min(max, Math.max(min, Number(out.textContent) + Number(botao.dataset.d)));
        out.textContent = novoValor;
        passo.querySelector('[data-d="-1"]').disabled = novoValor <= min;
        passo.querySelector('[data-d="1"]').disabled = novoValor >= max;
        aoMudar(passo.dataset.passo, novoValor);
      };
    });
  });
}
