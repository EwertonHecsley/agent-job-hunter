import { describe, it, expect, vi } from 'vitest';
import {
  runJsearch,
  serializeVaga,
  toSearchOptions,
  makeJsearchTool,
  jsearchToolInputSchema,
} from './jsearch.tool';
import type { JSearchService } from '../../infrastructure/services/jsearch.service';
import { Vaga } from '../../domain/entities/vaga';
import { JSearchRateLimitError } from '../../infrastructure/services/jsearch-errors';

/**
 * Sprint 2 — Tool Mastra: schema Zod, fetchJobs → Vaga[], serialização e erros.
 */

function makeVaga(id = 'job-1'): Vaga {
  return Vaga.create({
    id,
    titulo: 'Dev Backend',
    empresa: 'Acme',
    descricao: 'Node.js',
    local: 'São Paulo, SP, BR',
    tipoContrato: 'FULLTIME',
    senioridade: 'Senior',
    urlApply: 'https://example.com/apply',
    source: 'linkedin',
    dataPostagem: new Date('2024-01-01T00:00:00Z'),
    salaryRange: 'BRL 12000',
    keywords: ['Node.js'],
    location: 'São Paulo, SP, BR',
  });
}

function makeService(search: JSearchService['search']): JSearchService {
  return { search } as unknown as JSearchService;
}

describe('jsearchToolInputSchema', () => {
  it('exige query e aceita filtros opcionais', () => {
    expect(() => jsearchToolInputSchema.parse({})).toThrow();
    const parsed = jsearchToolInputSchema.parse({ query: 'dev', remote: true, datePostedDays: 7 });
    expect(parsed.query).toBe('dev');
    expect(parsed.remote).toBe(true);
  });

  it('rejeita datePostedDays não positivo', () => {
    expect(() => jsearchToolInputSchema.parse({ query: 'dev', datePostedDays: 0 })).toThrow();
  });
});

describe('toSearchOptions', () => {
  it('mapeia entrada para opções do service', () => {
    const opts = toSearchOptions({
      query: 'dev',
      location: 'SP',
      remote: true,
      country: 'BR',
      datePostedDays: 30,
    });
    expect(opts).toMatchObject({
      location: 'SP',
      remote: true,
      datePostedDays: 30,
      country: 'BR',
    });
  });
});

describe('serializeVaga', () => {
  it('serializa Date como ISO e mantém campos', () => {
    const s = serializeVaga(makeVaga());
    expect(s.dataPostagem).toBe('2024-01-01T00:00:00.000Z');
    expect(s.id).toBe('job-1');
    expect(s.keywords).toEqual(['Node.js']);
  });
});

describe('runJsearch', () => {
  it('retorna { ok, total, cursor, vagas } serializado em sucesso', async () => {
    const search = vi.fn(async () => ({
      vagas: [makeVaga('a'), makeVaga('b')],
      cursor: 'NEXT',
    }));
    const out = await runJsearch({ query: 'dev' }, makeService(search));

    expect(search).toHaveBeenCalledWith('dev', expect.objectContaining({}));
    expect(out.ok).toBe(true);
    expect(out.total).toBe(2);
    expect(out.cursor).toBe('NEXT');
    expect(out.vagas.map((v) => v.id)).toEqual(['a', 'b']);
    expect(out.error).toBeUndefined();
  });

  it('converte JSearchError em { ok:false, error }', async () => {
    const search = vi.fn(async () => {
      throw new JSearchRateLimitError();
    });
    const out = await runJsearch({ query: 'dev' }, makeService(search));
    expect(out.ok).toBe(false);
    expect(out.vagas).toEqual([]);
    expect(out.cursor).toBeNull();
    expect(out.error?.code).toBe('RATE_LIMIT');
  });

  it('converte erro desconhecido em code UNKNOWN', async () => {
    const search = vi.fn(async () => {
      throw new Error('boom');
    });
    const out = await runJsearch({ query: 'dev' }, makeService(search));
    expect(out.error).toEqual({ code: 'UNKNOWN', message: 'boom' });
  });
});

describe('makeJsearchTool', () => {
  it('expõe id, descrição e execute que delega ao service', async () => {
    const search = vi.fn(async () => ({ vagas: [makeVaga()], cursor: null }));
    const tool = makeJsearchTool(makeService(search));

    expect(tool.id).toBe('jsearch');
    expect(tool.description).toContain('JSearch');

    const out = await tool.execute!({ query: 'dev' } as never, {} as never);
    expect(out).toMatchObject({ ok: true, total: 1 });
  });
});
