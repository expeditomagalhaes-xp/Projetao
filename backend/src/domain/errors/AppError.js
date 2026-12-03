export class AppError extends Error {
  /**
   * Erro base de aplicação com status HTTP e código semântico.
   */
  constructor(status, message, code = "APP_ERROR") {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
  }
}

export class ValidationError extends AppError {
  constructor(message) {
    super(400, message, "VALIDATION_ERROR");
  }
}

export class NotFoundError extends AppError {
  constructor(message) {
    super(404, message, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message) {
    super(409, message, "CONFLICT");
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message) {
    super(413, message, "PAYLOAD_TOO_LARGE");
  }
}

export class RateLimitError extends AppError {
  constructor(message) {
    super(429, message, "RATE_LIMIT_EXCEEDED");
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message) {
    super(503, message, "SERVICE_UNAVAILABLE");
  }
}
