/**
 * Retry com exponential backoff para operações que podem falhar temporariamente.
 *
 * Usado por JSearchService (rate limits) e tools de LLM (timeouts).
 */

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  /** Fatores de multiplicação do delay (exponencial padrão = 2). */
  multiplier?: number;
  /** Máximo de delay em ms (para evitar delays infinitos). */
  maxDelayMs?: number;
  /** Lista de códigos de erro HTTP que devem ser tentados novamente. */
  retryableStatuses?: number[];
}

export const DEFAULT_RETRY_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  baseDelayMs: 1000,
  multiplier: 2,
  maxDelayMs: 10_000,
  retryableStatuses: [429, 500, 502, 503, 504],
};

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Executa uma função assíncrona com retry exponencial.
 * Retenta apenas nos status codes retryáveis ou quando a função lança.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const cfg = { ...DEFAULT_RETRY_OPTIONS, ...options };
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= cfg.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Se já passou do máximo de tentativas, joga o erro.
      if (attempt >= cfg.maxAttempts) break;

      // Determina se deve tentar novamente.
      const shouldRetry = isRetryableError(lastError, cfg.retryableStatuses);
      if (!shouldRetry) throw lastError;

      // Calcula delay exponencial com jitter para evitar thundering herd.
      const baseDelay = cfg.baseDelayMs * Math.pow(cfg.multiplier, attempt - 1);
      const jitter = Math.random() * baseDelay * 0.3;
      const delay = Math.min(baseDelay + jitter, cfg.maxDelayMs);

      console.warn(
        `[withRetry] tentativa ${attempt}/${cfg.maxAttempts} falhou — "${lastError.message}". ` +
        `Retentando em ${Math.round(delay)}ms...`
      );
      await sleep(delay);
    }
  }

  throw lastError!;
}

/**
 * Verifica se um erro deve ser retryado com base no status code ou tipo.
 */
function isRetryableError(error: Error, retryableStatuses: number[]): boolean {
  // AbortError é permanente — não retry.
  if (error.name === 'AbortError') return false;

  // Erros de rede/genericos — retryável.
  if (error.message.includes('network') || error.message.includes('fetch')) return true;

  // Timeout — retryável.
  if (error.message.toLowerCase().includes('timeout')) return true;

  // Status code explícito (capturado via wrapper customizado).
  if ('statusCode' in error && typeof (error as unknown as Record<string, unknown>).statusCode === 'number') {
    return (retryableStatuses as number[]).includes((error as any).statusCode as number);
  }

  return false;
}
