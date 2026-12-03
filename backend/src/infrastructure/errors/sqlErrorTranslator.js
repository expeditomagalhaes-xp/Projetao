import {
  AppError,
  ConflictError,
  ServiceUnavailableError,
  ValidationError,
} from "../../domain/errors/AppError.js";

const CONNECTION_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "ER_ACCESS_DENIED_ERROR",
  "ER_ACCESS_DENIED_NO_PASSWORD_ERROR",
  "ER_BAD_DB_ERROR",
  "PROTOCOL_CONNECTION_LOST",
]);

/**
 * Traduz códigos de erro do MySQL em erros de aplicação seguros sem vazar detalhes internos.
 */
export function traduzirErroSql(error) {
  if (error instanceof AppError) {
    return error;
  }

  if (error && error.status) {
    return error;
  }

  let code = "";
  if (error && error.code) {
    code = error.code;
  }

  if (code === "ER_DUP_ENTRY") {
    return new ConflictError("Já existe um registro com esses dados.");
  }

  if (code === "ER_CHECK_CONSTRAINT_VIOLATED") {
    return new ValidationError("Os dados informados violam uma regra de validação.");
  }

  if (code === "ER_NO_REFERENCED_ROW_2") {
    return new ValidationError("Registro relacionado não encontrado.");
  }

  if (code === "ER_DATA_TOO_LONG") {
    return new ValidationError("Um dos campos excedeu o tamanho máximo permitido.");
  }

  if (code === "ER_TRUNCATED_WRONG_VALUE" || code === "ER_WRONG_VALUE") {
    return new ValidationError("Um dos valores informados está em formato inválido.");
  }

  if (CONNECTION_ERROR_CODES.has(code)) {
    return new ServiceUnavailableError("Não foi possível conectar ao banco de dados MySQL.");
  }

  return error;
}
