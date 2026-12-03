import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RateLimiter } from "../../src/presentation/security/rateLimiter.js";
import { RateLimitError, ConflictError, ServiceUnavailableError } from "../../src/domain/errors/AppError.js";
import { traduzirErroSql } from "../../src/infrastructure/errors/sqlErrorTranslator.js";

describe("Controles de Segurança e Tradução de Erros", () => {
  it("aplica rate limit por IP e libera após expiração da janela", () => {
    const limiter = new RateLimiter({ maxRequests: 2, windowMs: 1000 });
    limiter.verificar("10.0.0.1", 100);
    limiter.verificar("10.0.0.1", 200);

    assert.throws(() => limiter.verificar("10.0.0.1", 300), RateLimitError);
    assert.doesNotThrow(() => limiter.verificar("10.0.0.1", 1200));
  });

  it("traduz códigos SQL sem expor estrutura interna do banco", () => {
    const dup = traduzirErroSql({ code: "ER_DUP_ENTRY", sqlMessage: "Duplicate key xyz" });
    assert.ok(dup instanceof ConflictError);
    assert.doesNotMatch(dup.message, /xyz/i);

    const conn = traduzirErroSql({ code: "ECONNREFUSED" });
    assert.ok(conn instanceof ServiceUnavailableError);
  });
});
