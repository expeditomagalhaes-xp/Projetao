import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  safeJsonParse,
  sanitizeTelUrl,
  sanitizeWhatsAppUrl,
} from "../public/src/shared/security/sanitizer.js";

describe("Segurança no Front-end (XSS e Prototype Pollution)", () => {
  it("escapa tags HTML e aspas para prevenir XSS", () => {
    const malicioso = '<script>alert("xss")</script>\'&';
    const seguro = escapeHtml(malicioso);
    assert.equal(seguro, "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&#39;&amp;");
  });

  it("gera links seguros para WhatsApp e telefone", () => {
    assert.equal(
      sanitizeWhatsAppUrl("(81) 99812-4501", "Olá!"),
      "https://wa.me/5581998124501?text=Ol%C3%A1!"
    );
    assert.equal(sanitizeTelUrl("(81) 99812-4501"), "tel:+5581998124501");
  });

  it("remove chaves de prototype pollution ao ler JSON", () => {
    const json = '{"__proto__":{"admin":true},"constructor":{"x":1},"nome":"Mariana"}';
    const parsed = safeJsonParse(json);
    assert.equal(parsed.nome, "Mariana");
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, "__proto__"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, "constructor"), false);
  });
});
