import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSearchService } from './jsearch.service';
import {
  JSearchAuthError,
  JSearchRateLimitError,
  JSearchNotFoundError,
  JSearchError,
} from './jsearch-errors';
import type { IVagaRepository } from '../../domain/repositories/ivaga-repository';

/**
 * Sprint 2 — JSearchService com o contrato REAL (GET /jsearch/search-v2,
 * `data.jobs`, cursor, filtro client-side por canal).
 */

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

const rawJob = {
  job_id: 'job-1',
  job_title: 'Dev Backend Sênior',
  employer_name: 'Acme',
  job_description: 'Node.js',
  job_apply_link: 'https://example.com/apply',
  job_publisher: 'LinkedIn',
  job_employment_type: 'Full-time',
  job_location: 'São Paulo, SP',
  job_posted_at_timestamp: 1_700_000_000,
};

const linkedinJob = rawJob;
const indeedJob = { ...rawJob, job_id: 'job-2', job_publisher: 'Indeed' };

function okBody(jobs: unknown[] = [rawJob], cursor: string | null = null) {
  return { status: 'OK', request_id: 'req', data: { jobs, cursor } };
}

function makeRepo(): IVagaRepository {
  return {
    findById: vi.fn(),
    findByCriteria: vi.fn(),
    save: vi.fn(async (v) => v),
    findAll: vi.fn(),
    delete: vi.fn(),
    getUniqueKeywords: vi.fn(),
  } as unknown as IVagaRepository;
}

describe('JSearchService', () => {
  let fetchFn: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchFn = vi.fn();
  });

  function makeService(overrides: Record<string, unknown> = {}) {
    return new JSearchService({
      apiKey: 'test-key',
      fetchFn: fetchFn as unknown as typeof fetch,
      logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
      cacheTtlMs: 0, // desativa cache por padrão nos testes
      ...overrides,
    });
  }

  describe('configuração', () => {
    it('lança JSearchAuthError sem API key', () => {
      expect(() => new JSearchService({ apiKey: '' })).toThrow(JSearchAuthError);
    });
  });

  describe('search — sucesso', () => {
    it('chama /jsearch/search-v2 com x-api-key e filtros reais', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const service = makeService();

      await service.search('dev', {
        location: 'São Paulo',
        remote: true,
        country: 'BR',
        experienceLevel: 'senior',
      });

      expect(fetchFn).toHaveBeenCalledTimes(1);
      const [url, init] = fetchFn.mock.calls[0];
      const parsed = new URL(url);
      expect(parsed.pathname).toBe('/jsearch/search-v2');
      expect(parsed.searchParams.get('query')).toBe('dev in São Paulo');
      expect(parsed.searchParams.get('work_from_home')).toBe('true');
      expect(parsed.searchParams.get('country')).toBe('br');
      expect(parsed.searchParams.get('job_requirements')).toBe('more_than_3_years_experience');
      expect((init as RequestInit).headers).toMatchObject({ 'x-api-key': 'test-key' });
    });

    it('retorna vagas mapeadas e o cursor', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody([rawJob], 'CURSOR-1')));
      const service = makeService();
      const { vagas, cursor } = await service.search('dev');
      expect(vagas).toHaveLength(1);
      expect(vagas[0].id).toBe('job-1');
      expect(vagas[0].source).toBe('linkedin');
      expect(cursor).toBe('CURSOR-1');
    });

    it('retorna cursor null quando ausente', async () => {
      fetchFn.mockResolvedValue(jsonResponse({ data: { jobs: [rawJob] } }));
      const service = makeService();
      const { cursor } = await service.search('dev');
      expect(cursor).toBeNull();
    });

    it('converte datePostedDays em date_posted', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const service = makeService();
      await service.search('dev', { datePostedDays: 7 });
      const parsed = new URL(fetchFn.mock.calls[0][0]);
      expect(parsed.searchParams.get('date_posted')).toBe('week');
    });

    it('passa cursor de paginação adiante', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const service = makeService();
      await service.search('dev', { cursor: 'PAGE2' });
      const parsed = new URL(fetchFn.mock.calls[0][0]);
      expect(parsed.searchParams.get('cursor')).toBe('PAGE2');
    });

    it('descarta vagas inválidas sem quebrar a busca', async () => {
      fetchFn.mockResolvedValue(
        jsonResponse(
          okBody([
            rawJob,
            { job_id: 'sem-url', job_title: 'Dev' }, // sem apply nem site → descartada
            { job_id: '', job_title: '' },
          ])
        )
      );
      const service = makeService();
      const { vagas } = await service.search('dev');
      expect(vagas).toHaveLength(1);
      expect(vagas[0].id).toBe('job-1');
    });
  });

  describe('filtro client-side por canal', () => {
    it('mantém apenas vagas do canal pedido', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody([linkedinJob, indeedJob])));
      const service = makeService();
      const { vagas } = await service.search('dev', { channel: 'indeed' });
      expect(vagas).toHaveLength(1);
      expect(vagas[0].source).toBe('indeed');
    });

    it('ignora canal inválido (não filtra)', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody([linkedinJob, indeedJob])));
      const service = makeService();
      const { vagas } = await service.search('dev', { channel: 'monster' });
      expect(vagas).toHaveLength(2);
    });
  });

  describe('search — erros HTTP', () => {
    it('429 → JSearchRateLimitError', async () => {
      fetchFn.mockResolvedValue(jsonResponse({ message: 'rate' }, 429));
      await expect(makeService().search('dev')).rejects.toBeInstanceOf(JSearchRateLimitError);
    });

    it('401 → JSearchAuthError', async () => {
      fetchFn.mockResolvedValue(jsonResponse({}, 401));
      await expect(makeService().search('dev')).rejects.toBeInstanceOf(JSearchAuthError);
    });

    it('404 → JSearchNotFoundError', async () => {
      fetchFn.mockResolvedValue(jsonResponse({}, 404));
      await expect(makeService().search('dev')).rejects.toBeInstanceOf(JSearchNotFoundError);
    });

    it('500 → JSearchError code SERVER', async () => {
      fetchFn.mockResolvedValue(jsonResponse({}, 500));
      await expect(makeService().search('dev')).rejects.toMatchObject({ code: 'SERVER' });
    });

    it('falha de rede → JSearchError code NETWORK', async () => {
      fetchFn.mockRejectedValue(new Error('ECONNRESET'));
      await expect(makeService().search('dev')).rejects.toMatchObject({ code: 'NETWORK' });
    });

    it('resposta fora do schema → JSearchError INVALID_RESPONSE', async () => {
      fetchFn.mockResolvedValue(jsonResponse({ data: 'não é objeto' }));
      await expect(makeService().search('dev')).rejects.toMatchObject({
        code: 'INVALID_RESPONSE',
      });
    });

    it('query vazia → JSearchError', async () => {
      await expect(makeService().search('  ')).rejects.toBeInstanceOf(JSearchError);
      expect(fetchFn).not.toHaveBeenCalled();
    });
  });

  describe('cache', () => {
    it('segunda busca idêntica usa cache (sem nova chamada HTTP)', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const service = makeService({ cacheTtlMs: 60_000 });
      await service.search('dev', { country: 'BR' });
      await service.search('dev', { country: 'BR' });
      expect(fetchFn).toHaveBeenCalledTimes(1);
    });

    it('cache desativado refaz a chamada', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const service = makeService({ cacheTtlMs: 0 });
      await service.search('dev');
      await service.search('dev');
      expect(fetchFn).toHaveBeenCalledTimes(2);
    });
  });

  describe('persistência', () => {
    it('persiste vagas no repositório quando configurado', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const repo = makeRepo();
      const service = new JSearchService({
        apiKey: 'k',
        fetchFn: fetchFn as unknown as typeof fetch,
        vagaRepository: repo,
        cacheTtlMs: 0,
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
      });

      await service.search('dev');
      expect(repo.save).toHaveBeenCalledTimes(1);
    });

    it('falha de persistência não derruba a busca', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const repo = makeRepo();
      (repo.save as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('db down'));
      const service = new JSearchService({
        apiKey: 'k',
        fetchFn: fetchFn as unknown as typeof fetch,
        vagaRepository: repo,
        cacheTtlMs: 0,
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
      });

      const { vagas } = await service.search('dev');
      expect(vagas).toHaveLength(1);
    });

    it('não persiste quando persist=false', async () => {
      fetchFn.mockResolvedValue(jsonResponse(okBody()));
      const repo = makeRepo();
      const service = makeService({ vagaRepository: repo, persist: false });
      await service.search('dev');
      expect(repo.save).not.toHaveBeenCalled();
    });
  });
});
