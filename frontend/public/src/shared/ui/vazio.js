export function vazioHtml(icone, titulo, sub = "", cta = "") {
  let subHtml = "";
  if (sub) {
    subHtml = `<p class="dica">${sub}</p>`;
  }
  return `
    <div class="vazio">
      <span class="vazio-ic">${icone}</span>
      <strong>${titulo}</strong>
      ${subHtml}
      ${cta}
    </div>
  `;
}
