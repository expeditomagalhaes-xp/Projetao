const HTML_ESCAPE_MAP = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

const CHAVES_PROIBIDAS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Escapa caracteres especiais HTML para mitigar ataques XSS ao montar templates.
 */
export function escapeHtml(valor) {
  let texto = "";
  if (valor !== null && valor !== undefined) {
    texto = String(valor);
  }
  return texto.replace(/[&<>"']/g, (caractere) => HTML_ESCAPE_MAP[caractere]);
}

export function soDigitos(valor) {
  let texto = "";
  if (valor !== null && valor !== undefined) {
    texto = String(valor);
  }
  return texto.replace(/\D/g, "");
}

/**
 * Constrói URL segura para WhatsApp permitindo exclusivamente o protocolo https://wa.me/.
 */
export function sanitizeWhatsAppUrl(telefone, mensagem = "") {
  const digitos = soDigitos(telefone);
  let base = `https://wa.me/55${digitos}`;
  if (mensagem) {
    base = `${base}?text=${encodeURIComponent(mensagem)}`;
  }
  return base;
}

/**
 * Constrói URL segura para discagem telefônica (esquema tel:).
 */
export function sanitizeTelUrl(telefone) {
  const digitos = soDigitos(telefone);
  return `tel:+55${digitos}`;
}

function sanitizarValorJson(valor) {
  if (Array.isArray(valor)) {
    return valor.map((item) => sanitizarValorJson(item));
  }
  if (valor === null || typeof valor !== "object") {
    return valor;
  }

  const limpo = {};
  for (const [chave, conteudo] of Object.entries(valor)) {
    if (CHAVES_PROIBIDAS.has(chave)) {
      continue;
    }
    limpo[chave] = sanitizarValorJson(conteudo);
  }
  return limpo;
}

/**
 * Faz parse seguro de JSON descartando chaves de prototype pollution.
 */
export function safeJsonParse(rawText) {
  if (!rawText || typeof rawText !== "string") {
    return null;
  }
  try {
    const parsed = JSON.parse(rawText);
    return sanitizarValorJson(parsed);
  } catch {
    return null;
  }
}
