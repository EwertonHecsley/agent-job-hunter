import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Vaga } from '../../domain/entities/vaga';
import type { JSearchResult } from '../../infrastructure/services/jsearch.service';
import type { IVagaRepository } from '../../domain/repositories/ivaga-repository';
import {
  runJobSearch,
  formatWorkflowResult,
  jobSearchInputSchema,
  type JobSearchDeps,
} from './job_search_workflow';

/**
 * Sprint 3 — Workflow de Busca (lógica pura, sem runtime do Mastra/DB/rede).
 *
 * Ordem dos passos: params → fetchJobs → saveJobs → format.
 */

function makeVaga(id = 'job-1'): Vaga {
  return Vaga.create({
    id,
    titulo: 'Dev Backend',
    empresa: 'Acme',
    descricao: 'Node.js e TypeScript',
    local: 'São Paulo, SP',
    tipoContrato: 'FULLTIME',
    senioridade: 'Senior',
    urlApply: 'https://example.com/apply',
    source: 'linkedin',
    dataPostagem: new Date('2024-01-01T00:00:00Z'),
    salaryRange: 'R$ 12.000',
    keywords: ['Node.js'],
    location: 'São Paulo, BR',
  });
}

function makeDeps(overrides: Partial<JobSearchDeps> = {}): JobSearchDeps {
  return {
    search: vi.fn(async (): Promise<JSearchResult> => ({ vagas: [makeVaga()], cursor: null })),
    repository: {
      save: vi.fn(async (v: Vaga) => v),
    } as unknown as IVagaRepository,
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    ...overrides,
  };
}

describe('jobSearchInputSchema', () => {
  it('exige query', () => {
    expect(() => jobSearchInputSchema.parse({})).toThrow();
  });

  it('aceita filtros opcionais', () => {
    const p = jobSearchInputSchema.parse({
      query: 'dev',
      location: 'SP',
      remote: true,
      datePostedDays: 7,
    });
    expect(p.query).toBe('dev');
    expect(p.remote).toBe(true);
  });
});

describe('runJobSearch', () => {
  let deps: JobSearchDeps;

  beforeEach(() => {
    deps = makeDeps();
  });

  it('passo 1→2: chama search com query e filtros mapeados', async () => {
    await runJobSearch({ query: 'dev backend', remote: true, location: 'SP' }, deps);
    expect(deps.search).toHaveBeenCalledWith(
      'dev backend',
      expect.objectContaining({ remote: true, location: 'SP' })
    );
  });

  it('passo 3: persiste cada vaga retornada', async () => {
    const vagas = [makeVaga('a'), makeVaga('b')];
    deps = makeDeps({
      search: vi.fn(async () => ({ vagas, cursor: 'NEXT' })),
    });
    await runJobSearch({ query: 'dev' }, deps);
    expect(deps.repository.save).toHaveBeenCalledTimes(2);
  });

  it('passo 4: retorna resultado formatado com total, cursor e vagas', async () => {
    deps = makeDeps({
      search: vi.fn(async () => ({ vagas: [makeVaga()], cursor: 'CUR' })),
    });
    const out = await runJobSearch({ query: 'dev' }, deps);
    expect(out.total).toBe(1);
    expect(out.cursor).toBe('CUR');
    expect(out.vagas[0].id).toBe('job-1');
    expect(out.vagas[0].dataPostagem).toBe('2024-01-01T00:00:00.000Z');
  });

  it('não quebra se a persistência de uma vaga falhar (best-effort)', async () => {
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error('db down'))
      .mockResolvedValueOnce(makeVaga('b'));
    deps = makeDeps({
      search: vi.fn(async () => ({ vagas: [makeVaga('a'), makeVaga('b')], cursor: null })),
      repository: { save } as unknown as IVagaRepository,
    });

    const out = await runJobSearch({ query: 'dev' }, deps);
    expect(out.total).toBe(2);
    expect(out.persisted).toBe(1);
    expect(deps.repository.save).toHaveBeenCalledTimes(2);
    expect(deps.logger.warn).toHaveBeenCalled();
  });

  it('propaga erro de busca (não mascara falha de API)', async () => {
    deps = makeDeps({
      search: vi.fn(async () => {
        throw new Error('rate limit');
      }),
    });
    await expect(runJobSearch({ query: 'dev' }, deps)).rejects.toThrow('rate limit');
  });
});

describe('formatWorkflowResult', () => {
  it('monta payload escaneável a partir de vagas cruas', () => {
    const out = formatWorkflowResult([makeVaga('x')], 'CUR');
    expect(out.total).toBe(1);
    expect(out.cursor).toBe('CUR');
    expect(out.vagas[0].titulo).toBe('Dev Backend');
  });
});
