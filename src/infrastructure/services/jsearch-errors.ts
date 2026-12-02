/**
 * Erros tipados do JSearchService.
 *
 * Sprint 2 — Integração JSearch API.
 *
 * Cada erro carrega um `code` estável (para o agente/caller decidir o que fazer)
 * e o `statusCode` HTTP original. Permite tratamento granular:
 * rate limit (429), auth (401/403), not found (404).
 */

export type JSearchErrorCode =
  | 'RATE_LIMIT'
  | 'AUTH'
  | 'NOT_FOUND'
  | 'SERVER'
  | 'NETWORK'
  | 'INVALID_RESPONSE'
  | 'TIMEOUT';

export class JSearchError extends Error {
  constructor(
    message: string,
    public readonly code: JSearchErrorCode,
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = 'JSearchError';
  }
}

export class JSearchRateLimitError extends JSearchError {
  constructor(
    message = 'Limite de requisições da JSearch atingido. Tente novamente mais tarde.',
    statusCode = 429
  ) {
    super(message, 'RATE_LIMIT', statusCode);
    this.name = 'JSearchRateLimitError';
  }
}

export class JSearchAuthError extends JSearchError {
  constructor(message = 'Chave da API JSearch inválida ou ausente.', statusCode = 401) {
    super(message, 'AUTH', statusCode);
    this.name = 'JSearchAuthError';
  }
}

export class JSearchNotFoundError extends JSearchError {
  constructor(message = 'Recurso não encontrado na JSearch.', statusCode = 404) {
    super(message, 'NOT_FOUND', statusCode);
    this.name = 'JSearchNotFoundError';
  }
}

/**
 * Converte um status HTTP da JSearch no erro de domínio correspondente.
 */
export function errorFromStatus(status: number, body?: string): JSearchError {
  const detail = body?.slice(0, 200);
  const suffix = detail ? ` Detalhe: ${detail}` : '';

  if (status === 429) return new JSearchRateLimitError(undefined, status);
  if (status === 401 || status === 403) {
    return new JSearchAuthError(`Chave da API JSearch inválida ou ausente.${suffix}`, status);
  }
  if (status === 404) return new JSearchNotFoundError(undefined, status);
  return new JSearchError(`Erro HTTP ${status} da JSearch.${suffix}`, 'SERVER', status);
}
