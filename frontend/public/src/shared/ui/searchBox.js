import { ICONES, qs } from "./dom.js";
import { escapeHtml } from "../security/sanitizer.js";

export function buscaHtml(id, placeholder, valor = "", aria = "Buscar") {
  let attrHidden = "hidden";
  if (valor) {
    attrHidden = "";
  }
  return `
    <div class="busca">
      ${ICONES.lupa}
      <input id="${escapeHtml(id)}" type="search" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(valor)}" aria-label="${escapeHtml(aria)}">
      <button type="button" class="busca-limpar" data-limpar="${escapeHtml(id)}" aria-label="Limpar busca" ${attrHidden}>✕</button>
    </div>
  `;
}

export function ligarBusca(id, aoMudar) {
  const inp = qs(`#${id}`);
  const btn = document.querySelector(`[data-limpar="${id}"]`);
  if (!inp) {
    return;
  }
  const sincronizar = () => {
    if (btn) {
      btn.hidden = !inp.value;
    }
    aoMudar(inp.value);
  };
  inp.oninput = sincronizar;
  if (btn) {
    btn.onclick = () => {
      inp.value = "";
      sincronizar();
      inp.focus();
    };
  }
}
