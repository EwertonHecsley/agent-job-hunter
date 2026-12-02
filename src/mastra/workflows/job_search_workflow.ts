import { z } from 'zod';
import { Vaga } from '../../domain/entities/vaga';
import type { IVagaRepository } from '../../domain/repositories/ivaga-repository';
import type { JSearchResult } from '../../infrastructure/services/jsearch.service';
import type { JSearchSearchOptions } from '../../infrastructure/services/jsearch.service';
import {
  serializeVagaForStep,
  type SerializedVaga,
} from './vaga-serialization';

/**
 * Workflow de Busca de Vagas (Sprint 3).
 *
 * Orquestra 4 passos conforme o spec:
 *  1. Receber parâmetros do usuário (query + filtros) — `jobSearchInputSchema`
 *  2. Chamar a tool/serviço de busca (`fetchJobs`)
 *  3. Salvar as vagas no repositório (best-effort: falha individual não derruba a busca)
 *  4. Retornar resultado formatado para o caller
 *
 * A LÓGICA vive em funções puras (`runJobSearch`, `formatWorkflowResult`) que
 * recebem dependências injetadas — testáveis sem runtime do Mastra, DB ou rede.
 * A fiação no Mastra (createWorkflow/createStep) fica em `job_search.workflow.ts`,
 * que apenas delega para cá. Isso evita acoplar os testes ao runtime.
 *
 * Persistência: o WORKFLOW é o dono único. O JSearchService usado aqui roda sem
 * persistência própria (ver wiring), para não fazer upsert duplicado.
 */

export const jobSearchInputSchema = z.object({
  query: z.string().trim().min(1, 'query é obrigatória'),
  location: z.string().optional(),
  remote: z.boolean().optional(),
  companyName: z.string().optional(),
  experienceLevel: z.string().optional(),
  datePostedDays: z.number().int().positive().optional(),
  country: z.string().optional(),
  language: z.string().optional(),
  channel: z.string().optional(),
  employmentTypes: z.string().optional(),
  radius: z.number().positive().optional(),
  numPages: z.number().int().min(1).max(20).optional(),
  cursor: z.string().optional(),
  /** Usuário dono da busca (para eventual associação futura). */
  userId: z.string().optional(),
});

export type JobSearchInput = z.infer<typeof jobSearchInputSchema>;

export interface JobSearchLogger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

export interface JobSearchDeps {
  /** Executa a busca (normalmente JSearchService.search, sem persistência). */
  search: (query: string, options: JSearchSearchOptions) => Promise<JSearchResult>;
  /** Repositório onde as vagas serão persistidas. */
  repository: IVagaRepository;
  logger: JobSearchLogger;
}

export interface JobSearchResult {
  total: number;
  cursor: string | null;
  /** Quantas vagas foram efetivamente persistidas. */
  persisted: number;
  vagas: SerializedVaga[];
}

/** Mapeia a entrada do workflow para as opções do serviço de busca. */
export function toSearchOptions(input: JobSearchInput): JSearchSearchOptions {
  return {
    location: input.location,
    remote: input.remote,
    companyName: input.companyName,
    experienceLevel: input.experienceLevel,
    datePostedDays: input.datePostedDays,
    country: input.country,
    language: input.language,
    channel: input.channel,
    employmentTypes: input.employmentTypes,
    radius: input.radius,
    numPages: input.numPages,
    cursor: input.cursor,
  };
}

/** Passo 4 — formata o resultado para o caller. */
export function formatWorkflowResult(
  vagas: Vaga[],
  cursor: string | null,
  persisted = 0
): JobSearchResult {
  return {
    total: vagas.length,
    cursor,
    persisted,
    vagas: vagas.map(serializeVagaForStep),
  };
}

/** Passo 3 — persiste as vagas (best-effort) e devolve quantas tiveram sucesso. */
async function persistVagas(
  vagas: Vaga[],
  deps: JobSearchDeps
): Promise<number> {
  let persisted = 0;
  await Promise.all(
    vagas.map(async (vaga) => {
      try {
        await deps.repository.save(vaga);
        persisted++;
      } catch (err) {
        deps.logger.warn(
          `[job_search_workflow] falha ao persistir vaga ${vaga.id}: ${
            (err as Error)?.message ?? err
          }`
        );
      }
    })
  );
  return persisted;
}

/**
 * Executa o workflow de busca (passos 1→4). Erros de BUSCA são propagados;
 * erros de PERSISTÊNCIA são registrados e contabilizados, sem derrubar o run.
 */
export async function runJobSearch(
  rawInput: JobSearchInput,
  deps: JobSearchDeps
): Promise<JobSearchResult> {
  // Passo 1 — validar parâmetros.
  const input = jobSearchInputSchema.parse(rawInput);

  // Passo 2 — buscar.
  deps.logger.info('[job_search_workflow] buscando', { query: input.query });
  const { vagas, cursor } = await deps.search(input.query, toSearchOptions(input));

  // Passo 3 — persistir.
  const persisted = await persistVagas(vagas, deps);

  // Passo 4 — formatar.
  deps.logger.info('[job_search_workflow] concluído', {
    total: vagas.length,
    persisted,
    hasCursor: Boolean(cursor),
  });
  return formatWorkflowResult(vagas, cursor, persisted);
}
