import { RateLimitError } from "../../domain/errors/AppError.js";

/**
 * Limitador de taxa em memória por IP para mitigação básica de abuso/DoS.
 */
export class RateLimiter {
  constructor({ maxRequests = 300, windowMs = 60000 } = {}) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.registros = new Map();
  }

  verificar(chaveIp, agoraMs = Date.now()) {
    this.#limparExpirados(agoraMs);

    const atual = this.registros.get(chaveIp);
    if (!atual || agoraMs >= atual.expiraEm) {
      this.registros.set(chaveIp, {
        contagem: 1,
        expiraEm: agoraMs + this.windowMs,
      });
      return;
    }

    if (atual.contagem >= this.maxRequests) {
      throw new RateLimitError("Muitas requisições em sequência. Aguarde alguns segundos.");
    }

    atual.contagem += 1;
  }

  #limparExpirados(agoraMs) {
    if (this.registros.size < 1000) {
      return;
    }
    for (const [ip, registro] of this.registros.entries()) {
      if (agoraMs >= registro.expiraEm) {
        this.registros.delete(ip);
      }
    }
  }
}
