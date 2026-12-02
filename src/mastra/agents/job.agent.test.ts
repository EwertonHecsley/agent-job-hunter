import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JOB_AGENT_INSTRUCTIONS } from './job-agent.prompt';

/**
 * Sprint 3 — Agente Core: persona, tool registrada, model router via env.
 *
 * Mockamos @mastra/core/agent para inspecionar a config passada ao Agent sem
 * depender do runtime do Mastra.
 */
const agentSpy = vi.fn();

vi.mock('@mastra/core/agent', () => ({
  Agent: vi.fn().mockImplementation((config: unknown) => {
    agentSpy(config);
    return { __id: (config as { id: string }).id };
  }),
}));

const fakeTool = { id: 'jsearch' } as never;

import {
  makeJobHunterAgent,
  JOB_AGENT_TEMPERATURE,
  JOB_AGENT_MAX_OUTPUT_TOKENS,
} from './job.agent';

describe('JOB_AGENT_INSTRUCTIONS', () => {
  it('define persona de consultor de carreira e proíbe inventar vagas', () => {
    expect(JOB_AGENT_INSTRUCTIONS).toContain('consultor de carreira');
    expect(JOB_AGENT_INSTRUCTIONS.toLowerCase()).toContain('invente');
    expect(JOB_AGENT_INSTRUCTIONS).toContain('jsearch');
  });
});

describe('makeJobHunterAgent', () => {
  beforeEach(() => agentSpy.mockClear());

  const env = { FREELLMAPI_API_KEY: 'sk-test' };

  it('registra id/name/instructions', () => {
    makeJobHunterAgent(env, fakeTool);
    const cfg = agentSpy.mock.calls[0][0] as Record<string, unknown>;
    expect(cfg.id).toBe('job-hunter');
    expect(cfg.name).toBe('JobHunter');
    expect(cfg.instructions).toBe(JOB_AGENT_INSTRUCTIONS);
  });

  it('registra a tool jsearch', () => {
    makeJobHunterAgent(env, fakeTool);
    const cfg = agentSpy.mock.calls[0][0] as {
      tools: Record<string, unknown>;
    };
    expect(cfg.tools.jsearch).toBe(fakeTool);
  });

  it('monta model OpenAI-compatível com temperatura e maxOutputTokens', () => {
    makeJobHunterAgent(env, fakeTool);
    const cfg = agentSpy.mock.calls[0][0] as {
      model: Array<{
        model: { providerId: string; modelId: string; url: string; apiKey: string };
        modelSettings: { temperature: number; maxOutputTokens: number };
      }>;
    };
    const entry = cfg.model[0];
    expect(entry.model.providerId).toBe('freellmapi');
    expect(entry.model.modelId).toBe('auto');
    expect(entry.model.apiKey).toBe('sk-test');
    expect(entry.modelSettings.temperature).toBe(JOB_AGENT_TEMPERATURE);
    expect(entry.modelSettings.maxOutputTokens).toBe(JOB_AGENT_MAX_OUTPUT_TOKENS);
  });

  it('respeita provider/model do env', () => {
    makeJobHunterAgent(
      { ...env, MASTRA_MODEL_PROVIDER: '9router', MASTRA_MODEL_NAME: 'gpt-4o' },
      fakeTool
    );
    const cfg = agentSpy.mock.calls[0][0] as {
      model: Array<{ model: { providerId: string; modelId: string } }>;
    };
    expect(cfg.model[0].model.providerId).toBe('9router');
    expect(cfg.model[0].model.modelId).toBe('gpt-4o');
  });
});
