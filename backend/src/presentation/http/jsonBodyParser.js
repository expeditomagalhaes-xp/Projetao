import { PayloadTooLargeError, ValidationError } from "../../domain/errors/AppError.js";
import { sanitizarObjetoSeguro } from "../../application/validators/commonValidators.js";

/**
 * Lê e valida corpo JSON com limite de tamanho e proteção contra prototype pollution.
 */
export function lerJsonSeguro(req, maxBodyBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let encerradoPorLimite = false;

    req.on("data", (chunk) => {
      if (encerradoPorLimite) {
        return;
      }
      totalBytes += chunk.length;
      if (totalBytes > maxBodyBytes) {
        encerradoPorLimite = true;
        reject(new PayloadTooLargeError("Corpo da requisição excedeu o limite permitido."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (encerradoPorLimite) {
        return;
      }
      if (chunks.length === 0) {
        resolve({});
        return;
      }

      const contentType = String(req.headers["content-type"] || "").toLowerCase();
      if (contentType && !contentType.includes("application/json")) {
        reject(new ValidationError("Content-Type deve ser application/json."));
        return;
      }

      try {
        const texto = Buffer.concat(chunks).toString("utf8").trim();
        if (!texto) {
          resolve({});
          return;
        }
        const dados = JSON.parse(texto);
        if (dados === null || typeof dados !== "object" || Array.isArray(dados)) {
          reject(new ValidationError("O corpo da requisição precisa ser um objeto JSON."));
          return;
        }
        resolve(sanitizarObjetoSeguro(dados));
      } catch (error) {
        if (error instanceof ValidationError) {
          reject(error);
          return;
        }
        reject(new ValidationError("JSON inválido no corpo da requisição."));
      }
    });

    req.on("error", (error) => {
      reject(error);
    });
  });
}
