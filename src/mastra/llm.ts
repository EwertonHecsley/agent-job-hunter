/**
 * Configuração do LLM (Mastra Model Router) para o JobHunterAgent.
 *
 * Sprint 3 — "Configurar model router para usar freellmapi/auto ou 9router ou
 * qualquer outra chave de api de IA conforme env".
 *
 * Contexto de contrato (verificado em @mastra/core@1.87):
 *  - `new Agent({ model })` aceita um ID `'provider/model'` resolvido pelo
 *    provider-registry. `freellmapi`/`9router` NÃO estão nesse registry, então
 *    uma string como `'freellmapi/auto'` falharia em runtime.
 *  - A alternativa suportada é `OpenAICompatibleConfig`:
 *      { providerId, modelId, url, apiKey }
 *    que aponta para um endpoint OpenAI-compatível (o proxy freellmapi/9router).
 *
 * Este módulo isola essa decisão: qualquer proxy OpenAI-compatível funciona
 * trocando apenas env (LLM_BASE_URL / MASTRA_MODEL_PROVIDER / MASTRA_MODEL_NAME).
 */

/** Base URL default do proxy FreeLLMAPI (OpenAI-compatível). */
export const DEFAULT_LLM_BASE_URL = 'http://localhost:8787/v1';

/**
 * Fonte de configuração — aceita `process.env` ou qualquer record com as chaves
 * abaixo (index signature evita o erro de "weak type" do ProcessEnv).
 */
export type LlmConfigInput = Readonly<Record<string, string | undefined>>;

const ENV_KEYS = {
  provider: 'MASTRA_MODEL_PROVIDER',
  model: 'MASTRA_MODEL_NAME',
  baseUrl: 'LLM_BASE_URL',
  freeLlmKey: 'FREELLMAPI_API_KEY',
  apiKey: 'LLM_API_KEY',
} as const;

/** Forma final aceita pelo Mastra como model config. */
export interface LlmConfig {
  providerId: string;
  modelId: string;
  url: string;
  apiKey: string;
  api: 'chat' | 'responses';
}

/**
 * Interface para o método chat do LLM (OpenAI-compatible).
 */
export interface LlmChatResult {
  content: string;
}

export class LlmConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LlmConfigError';
  }
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  try {
    // Valida o formato (lança em URL inválida).
    // eslint-disable-next-line no-new
    new URL(trimmed);
  } catch {
    throw new LlmConfigError(`LLM_BASE_URL inválida: "${raw}".`);
  }
  return trimmed;
}

/**
 * Resolve a config do LLM a partir do ambiente (por padrão `process.env`).
 * A API key aceita `LLM_API_KEY` (genérica) com fallback para `FREELLMAPI_API_KEY`.
 */
export function resolveLlmConfig(env: LlmConfigInput = process.env): LlmConfig {
  const providerId = env[ENV_KEYS.provider]?.trim() || 'freellmapi';
  const modelId = env[ENV_KEYS.model]?.trim() || 'auto';
  const url = normalizeUrl(env[ENV_KEYS.baseUrl]?.trim() || DEFAULT_LLM_BASE_URL);
  const apiKey =
    env[ENV_KEYS.apiKey]?.trim() || env[ENV_KEYS.freeLlmKey]?.trim() || '';

  if (!apiKey) {
    throw new LlmConfigError(
      'Nenhuma API key de LLM configurada. Defina FREELLMAPI_API_KEY (ou LLM_API_KEY) no .env.'
    );
  }

  return { providerId, modelId, url, apiKey, api: 'chat' };
}

/**
 * Executa uma chamada de chat contra um endpoint OpenAI-compatível
 * (o mesmo proxy configurado para o agente), devolvendo o texto da resposta.
 *
 * Usado por tools que precisam chamar o LLM diretamente (ex.: analyze-match),
 * sem passar pelo runtime do Agent.
 */
export async function chatWithLlm(
  config: LlmConfig,
  messages: Array<{ role: string; content: string }>,
  options: { temperature?: number } = {}
): Promise<{ content: string }> {
  const response = await fetch(`${config.url}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.modelId,
      messages,
      temperature: options.temperature ?? 0.1,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new LlmConfigError(
      `Falha na chamada do LLM (${response.status}): ${detail || response.statusText}`
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? '';
  return { content };
}
