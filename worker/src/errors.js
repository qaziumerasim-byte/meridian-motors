export class ApiError extends Error {
  constructor(status, code, message, retryAfter) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter || null;
  }
}

export class ProviderError extends Error {
  constructor(provider, code, message, status) {
    super(message || code);
    this.name = 'ProviderError';
    this.provider = provider;
    this.code = code;
    this.status = status || 502;
  }
}

export function publicError(error) {
  if (error instanceof ApiError) {
    return { status: error.status, code: error.code, message: error.message, retryAfter: error.retryAfter };
  }
  if (error instanceof ProviderError) {
    return {
      status: 502,
      code: 'AI_UNAVAILABLE',
      message: 'The AI provider could not answer. Use the deterministic guidance and try again later.'
    };
  }
  return {
    status: 500,
    code: 'INTERNAL',
    message: 'The request could not be completed. No data was stored.'
  };
}
