import { describe, it, expect } from 'vitest';
import {
  resolveLlmConfig,
  DEFAULT_LLM_BASE_URL,
  LlmConfigError,
} from './llm';

/**
 * Sprint 3 — Model router configurável via env.
 *
 * freellmapi/9router NÃO existem no provider-registry do @mastra/core; por isso
 * montamos um OpenAICompatibleConfig explícito ({ providerId, modelId, url, apiKey }).
 */
describe('resolveLlmConfig', () => {
  it('usa freellmapi por padrão com a base URL padrão', () => {
    const cfg = resolveLlmConfig({
      FREELLMAPI_API_KEY: 'sk-test',
    });
    expect(cfg.providerId).toBe('freellmapi');
    expect(cfg.modelId).toBe('auto');
    expect(cfg.url).toBe(DEFAULT_LLM_BASE_URL);
    expect(cfg.apiKey).toBe('sk-test');
    expect(cfg.api).toBe('chat');
  });

  it('respeita provider/model/base URL do env', () => {
    const cfg = resolveLlmConfig({
      MASTRA_MODEL_PROVIDER: '9router',
      MASTRA_MODEL_NAME: 'gpt-4o-mini',
      LLM_BASE_URL: 'https://proxy.example.com/v1',
      FREELLMAPI_API_KEY: 'sk-x',
    });
    expect(cfg.providerId).toBe('9router');
    expect(cfg.modelId).toBe('gpt-4o-mini');
    expect(cfg.url).toBe('https://proxy.example.com/v1');
  });

  it('remove barras finais e espaços da base URL', () => {
    const cfg = resolveLlmConfig({
      LLM_BASE_URL: '  https://proxy.example.com/v1/  ',
      FREELLMAPI_API_KEY: 'sk',
    });
    expect(cfg.url).toBe('https://proxy.example.com/v1');
  });

  it('lança LlmConfigError quando falta a API key', () => {
    expect(() => resolveLlmConfig({})).toThrow(LlmConfigError);
  });

  it('lança quando base URL é inválida', () => {
    expect(() =>
      resolveLlmConfig({ FREELLMAPI_API_KEY: 'sk', LLM_BASE_URL: 'not-a-url' })
    ).toThrow(LlmConfigError);
  });
});
