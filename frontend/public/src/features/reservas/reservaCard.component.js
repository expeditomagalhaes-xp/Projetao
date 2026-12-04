import { escapeHtml } from "../../shared/security/sanitizer.js";
import { dataCurta, dataHora } from "../../shared/utils/dateUtils.js";
import { plural, tagStatus } from "../../shared/utils/formatters.js";

export function renderCartaoReserva(reserva) {
  let kitsTexto = "Peças avulsas";
  if (reserva.kits) {
    kitsTexto = reserva.kits;
  }
  let sufixoAvulsas = "";
  if (reserva.kits && reserva.avulsas) {
    sufixoAvulsas = " + avulsas";
  }
  let sufixoPecas = "";
  if (reserva.total_pecas) {
    sufixoPecas = ` · ${plural(Number(reserva.total_pecas), "peça", "peças")}`;
  }

  return `
    <a class="cartao reserva-card toque" href="#reserva-${reserva.id_reserva}">
      <div class="linha1"><h3>${escapeHtml(reserva.cliente)}</h3>${tagStatus(reserva.status)}</div>
      <p class="meta">Festa ${dataCurta(reserva.data_festa)} · retira ${dataHora(reserva.data_hora_retirada)}</p>
      <p class="meta"><span class="num">nº ${reserva.id_reserva}</span> · ${escapeHtml(kitsTexto)}${sufixoAvulsas}${sufixoPecas}</p>
    </a>
  `;
}
