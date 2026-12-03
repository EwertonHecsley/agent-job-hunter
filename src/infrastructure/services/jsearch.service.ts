import { Vaga } from '../../domain/entities/vaga';
import { IVagaRepository } from '../../domain/repositories/ivaga-repository';
import { TtlCache } from '../cache/ttl-cache';
import {
  JSearchError,
  JSearchAuthError,
  errorFromStatus,
} from './jsearch-errors';
import { jsearchResponseSchema, type JSearchJob } from './jsearch-schemas';
import { mapJSearchJobToVaga } from './jsearch-mapper';
import {
  buildJSearchParams,
  mapDaysToDatePosted,
  mapExperienceToRequirements,
  isValidChannel,
  type DatePosted,
} from './jsearch-filters';
import { withRetry } from '@/lib/retry';

/**
 * JSearchService - Adapter para a JSearch API (OpenWeb Ninja).
 *
 * Sprint 2 — Integração JSearch API.
 *
 * Contrato REAL (OpenAPI oficial):
 *   GET https://api.openwebninja.com/jsearch/search-v2
 *   Header: x-api-key
 *   Resposta: { status, request_id, parameters, data: { jobs, cursor } }
 *
 * Responsabilidades:
 *  - Chamar o endpoint com `x-api-key` (env `JSEARCH_API_KEY`).
 *  - Validar a resposta com Zod.
 *  - Mapear `data.jobs` → entidades `Vaga`.
 *  - Paginação por `cursor`.
 *  - Filtro client-side por canal (`channel`) sobre `job_publisher`, já que a
 *    API não tem parâmetro de canal.
 *  - Tratar erros HTTP (429/401/403/404/5xx) e de rede/timeout.
 *  - Cache em memória com TTL.
 *  - Persistir vagas via `IVagaRepository` (injeção de dependência).
 */

export interface JSearchSearchOptions {
  location?: string;
  remote?: boolean;
  companyName?: string;
  /** Nível textual; mapeado para `job_requirements` quando possível. */
  experienceLevel?: string;
  /** Janela em dias (ex.: 7, 30). Convertida para date_posted. */
  datePostedDays?: number;
  /** Granularidade explícita; tem prioridade sobre datePostedDays. */
  datePosted?: DatePosted;
  country?: string;
  language?: string;
  /** Canal (linkedin/indeed/...) — filtro client-side por publisher. */
  channel?: string;
  employmentTypes?: string;
  radius?: number;
  excludeJobPublishers?: string;
  numPages?: number;
  /** Cursor de paginação (de uma chamada anterior). */
  cursor?: string;
}

export interface JSearchResult {
  vagas: Vaga[];
  /** Cursor para a próxima página; null quando não há mais. */
  cursor: string | null;
}

export interface JSearchServiceConfig {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  /** TTL do cache em ms (0 desativa o cache). */
  cacheTtlMs?: number;
  persist?: boolean;
  vagaRepository?: IVagaRepository;
  logger?: Pick<Console, 'info' | 'warn' | 'error'>;
  fetchFn?: typeof fetch;
}

export class JSearchService {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly persist: boolean;
  private readonly vagaRepository?: IVagaRepository;
  private readonly logger: Pick<Console, 'info' | 'warn' | 'error'>;
  private readonly fetchFn: typeof fetch;
  /** `null` = cache desativado. */
  private readonly cache: TtlCache<JSearchResult> | null;

  constructor(config: JSearchServiceConfig) {
    if (!config.apiKey) {
      throw new JSearchAuthError('JSEARCH_API_KEY não configurada.');
    }
    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl ?? 'https://api.openwebninja.com').replace(/\/+$/, '');
    this.timeoutMs = config.timeoutMs ?? 15_000;
    this.persist = config.persist ?? Boolean(config.vagaRepository);
    this.vagaRepository = config.vagaRepository;
    this.logger = config.logger ?? console;
    this.fetchFn = config.fetchFn ?? fetch;

    const ttl = config.cacheTtlMs ?? 5 * 60_000;
    this.cache = ttl > 0 ? new TtlCache<JSearchResult>(ttl) : null;
  }

  /**
   * Executa a busca de vagas. Retorna as vagas e o cursor da próxima página.
   */
  async search(query: string, options: JSearchSearchOptions = {}): Promise<JSearchResult> {
    if (!query?.trim()) {
      throw new JSearchError('Parâmetro `query` é obrigatório.', 'INVALID_RESPONSE');
    }

    const datePosted = options.datePosted ?? mapDaysToDatePosted(options.datePostedDays);
    const jobRequirements =
      options.experienceLevel != null
        ? mapExperienceToRequirements(options.experienceLevel)
        : undefined;

    const params = buildJSearchParams({
      query: query.trim(),
      location: options.location,
      remote: options.remote,
      companyName: options.companyName,
      datePosted,
      country: options.country ?? 'BR',
      language: options.language,
      employmentTypes: options.employmentTypes,
      jobRequirements,
      radius: options.radius,
      excludeJobPublishers: options.excludeJobPublishers,
      numPages: options.numPages,
      cursor: options.cursor,
    });

    const cacheKey = JSON.stringify(params);
    const cached = this.cache?.get(cacheKey);
    if (cached) {
      this.logger.info(`[JSearch] cache hit para ${cacheKey}`);
      return cached;
    }

    const { jobs, cursor } = await withRetry(
      () => this.fetchJobs(params),
      { maxAttempts: 3, baseDelayMs: 1000, multiplier: 2, maxDelayMs: 8000 }
    );
    let vagas = this.mapJobs(jobs, query);

    // A API não filtra por canal; aplicamos client-side sobre o publisher.
    if (isValidChannel(options.channel)) {
      const channel = options.channel.toLowerCase();
      vagas = vagas.filter((v) => v.source.toLowerCase() === channel);
    }

    const result: JSearchResult = { vagas, cursor };

    this.cache?.set(cacheKey, result);

    if (this.persist && this.vagaRepository) {
      await this.persistVagas(vagas);
    }

    return result;
  }

  /**
   * Faz a requisição HTTP e valida a resposta com Zod.
   */
  private async fetchJobs(
    params: Record<string, string>
  ): Promise<{ jobs: JSearchJob[]; cursor: string | null }> {
    const url = new URL(`${this.baseUrl}/jsearch/search-v2`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    const startedAt = Date.now();
    this.logger.info(`[JSearch] GET ${url.pathname}`, { params });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Response;
    try {
      res = await this.fetchFn(url.toString(), {
        method: 'GET',
        headers: {
          'x-api-key': this.apiKey,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw new JSearchError(`Timeout (${this.timeoutMs}ms) ao chamar a JSearch.`, 'TIMEOUT');
      }
      throw new JSearchError(
        `Falha de rede ao chamar a JSearch: ${(err as Error).message}`,
        'NETWORK'
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      this.logger.error(`[JSearch] HTTP ${res.status} em ${Date.now() - startedAt}ms`, {
        status: res.status,
      });
      throw errorFromStatus(res.status, body);
    }

    const json = await res.json().catch(() => {
      throw new JSearchError('Resposta da JSearch não é JSON válido.', 'INVALID_RESPONSE');
    });

    const parsed = jsearchResponseSchema.safeParse(json);
    if (!parsed.success) {
      this.logger.error('[JSearch] resposta fora do schema esperado', {
        issues: parsed.error.issues.slice(0, 3),
      });
      throw new JSearchError(
        `Resposta da JSearch inválida: ${parsed.error.issues[0]?.message ?? 'schema'}`,
        'INVALID_RESPONSE'
      );
    }

    const jobs = parsed.data.data.jobs;
    const cursor = parsed.data.data.cursor ?? null;
    this.logger.info(`[JSearch] ${jobs.length} vagas em ${Date.now() - startedAt}ms`, {
      hasCursor: Boolean(cursor),
    });
    return { jobs, cursor };
  }

  /**
   * Mapeia jobs individuais, descartando os inválidos sem derrubar a busca.
   */
  private mapJobs(jobs: JSearchJob[], query: string): Vaga[] {
    const result: Vaga[] = [];
    let skipped = 0;
    for (const job of jobs) {
      try {
        result.push(mapJSearchJobToVaga(job));
      } catch {
        skipped++;
      }
    }
    if (skipped > 0) {
      this.logger.warn(`[JSearch] ${skipped} vaga(s) descartada(s) por dados inválidos`, {
        query,
      });
    }
    return result;
  }

  /**
   * Persiste vagas via repositório. Falhas de persistência não quebram a busca.
   */
  private async persistVagas(vagas: Vaga[]): Promise<void> {
    if (!this.vagaRepository) return;
    await Promise.all(
      vagas.map((vaga) =>
        this.vagaRepository!.save(vaga).catch((err) => {
          this.logger.warn(`[JSearch] falha ao persistir vaga ${vaga.id}: ${err?.message}`);
        })
      )
    );
  }
}

/**
 * Fábrica que lê a config do ambiente. Mantém o construtor puro/testável.
 */
export function createJSearchService(
  overrides: Partial<JSearchServiceConfig> = {}
): JSearchService {
  return new JSearchService({
    apiKey: process.env.JSEARCH_API_KEY ?? '',
    baseUrl: process.env.JSEARCH_BASE_URL,
    logger: overrides.logger,
    vagaRepository: overrides.vagaRepository,
    persist: overrides.persist,
    cacheTtlMs: overrides.cacheTtlMs,
    timeoutMs: overrides.timeoutMs,
    fetchFn: overrides.fetchFn,
  });
}

export type { JSearchJob };
