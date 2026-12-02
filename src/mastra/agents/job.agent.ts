import { Agent } from '@mastra/core/agent';
import { getJsearchTool } from '../tools/jsearch.tool';
import { resolveLlmConfig, type LlmConfigInput } from '../llm';
import { JOB_AGENT_INSTRUCTIONS } from './job-agent.prompt';

/**
 * JobHunterAgent — Agente principal de busca de vagas.
 *
 * Sprint 3 — Agente Core:
 *  - system prompt (consultor de carreira) em job-agent.prompt.ts
 *  - tool `jsearch` registrada (Sprint 2)
 *  - model router configurável via env (freellmapi/auto por padrão)
 *  - temperatura baixa + limite de tokens (tool use é determinístico)
 *
 * O model é montado como OpenAICompatibleConfig apontando para o proxy
 * configurado (ver src/mastra/llm.ts) — `freellmapi`/`9router` não existem no
 * provider-registry do @mastra/core, então um ID `'provider/model'` falharia.
 */

/** Temperatura baixa para reduzir alucinação em tool use. */
export const JOB_AGENT_TEMPERATURE = 0.2;
/** Teto de tokens de saída por resposta. */
export const JOB_AGENT_MAX_OUTPUT_TOKENS = 1500;

/**
 * Fábrica do agente. Recebe env (default process.env) para permitir testes e
 * diferentes provedores. A tool pode ser injetada para testes isolados.
 */
export function makeJobHunterAgent(
  env: LlmConfigInput = process.env,
  tool: ReturnType<typeof getJsearchTool> = getJsearchTool()
) {
  const llm = resolveLlmConfig(env);

  return new Agent({
    id: 'job-hunter',
    name: 'JobHunter',
    instructions: JOB_AGENT_INSTRUCTIONS,
    model: [
      {
        model: {
          providerId: llm.providerId,
          modelId: llm.modelId,
          url: llm.url,
          apiKey: llm.apiKey,
          api: llm.api,
        },
        modelSettings: {
          temperature: JOB_AGENT_TEMPERATURE,
          maxOutputTokens: JOB_AGENT_MAX_OUTPUT_TOKENS,
        },
      },
    ],
    tools: { jsearch: tool },
    defaultOptions: { maxSteps: 6 },
  });
}

/**
 * Instância preguiçosa (config via env). Criada no primeiro uso para não exigir
 * API key de LLM só por importar o módulo (facilita testes/SSR/build).
 */
let defaultAgent: ReturnType<typeof makeJobHunterAgent> | undefined;

export function getJobHunterAgent() {
  if (!defaultAgent) defaultAgent = makeJobHunterAgent();
  return defaultAgent;
}
