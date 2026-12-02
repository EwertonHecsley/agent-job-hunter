import { createWorkflow } from '@mastra/core/workflows';
import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { PgVagaRepository } from '../../infrastructure/repositories/pg-vaga-repository';
import { createJSearchService } from '../../infrastructure/services/jsearch.service';
import { db } from '../../db';
import {
  jobSearchInputSchema,
  runJobSearch,
  type JobSearchResult,
} from './job_search_workflow';

/**
 * Workflow Mastra — Busca de Vagas (`jobSearchWorkflow`).
 *
 * Sprint 3 — Workflows:
 *  - Passo 1: Receber parâmetros do usuário (query, filtros)
 *  - Passo 2: Chamar tool/serviço `fetchJobs`
 *  - Passo 3: Salvar vagas retornadas no repositório
 *  - Passo 4: Retornar resultado formatado
 *
 * Conecta a lógica pura (`runJobSearch`) ao motor de workflows do Mastra,
 * injetando o `PgVagaRepository` real e o `JSearchService` (com `persist: false`
 * para que o workflow seja o dono único da persistência).
 */

const workflowOutputSchema = z.object({
  total: z.number().int().nonnegative(),
  cursor: z.string().nullable(),
  persisted: z.number().int().nonnegative(),
  vagas: z.array(
    z.object({
      id: z.string(),
      titulo: z.string(),
      empresa: z.string(),
      descricao: z.string(),
      local: z.string(),
      tipoContrato: z.string(),
      senioridade: z.string(),
      urlApply: z.string(),
      source: z.string(),
      dataPostagem: z.string(),
      salaryRange: z.string().optional(),
      keywords: z.array(z.string()),
      location: z.string(),
    })
  ),
});

/** Passo único que executa o fluxo completo de busca + persistência. */
const searchAndPersistStep = createStep({
  id: 'search-and-persist-vagas',
  inputSchema: jobSearchInputSchema,
  outputSchema: workflowOutputSchema,
  execute: async ({ inputData }): Promise<JobSearchResult> => {
    // Instancia dependências de produção (DB real, JSearch sem auto-persist).
    const repository = new PgVagaRepository(db);
    const searchService = createJSearchService({ persist: false });

    return runJobSearch(inputData, {
      search: (q, opts) => searchService.search(q, opts),
      repository,
      logger: console,
    });
  },
});

/**
 * Definição do workflow Mastra.
 * Uso: const result = await jobSearchWorkflow.createRun().start({ inputData: { query: '...' } });
 */
export const jobSearchWorkflow = createWorkflow({
  id: 'job-search-workflow',
  inputSchema: jobSearchInputSchema,
  outputSchema: workflowOutputSchema,
}).then(searchAndPersistStep).commit();
