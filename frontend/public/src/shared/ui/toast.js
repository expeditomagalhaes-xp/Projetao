import { qs } from "./dom.js";

export function toast(mensagem, tipo = "") {
  const elemento = qs("#toast");
  if (!elemento) {
    return;
  }
  elemento.textContent = mensagem;
  elemento.className = `toast ${tipo}`;
  elemento.hidden = false;
  clearTimeout(elemento._t);
  elemento._t = setTimeout(() => {
    elemento.hidden = true;
  }, 3800);
}
