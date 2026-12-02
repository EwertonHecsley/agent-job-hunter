import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { Vaga } from '../../domain/entities/vaga';
import { JSearchError } from '../../infrastructure/services/jsearch-errors';
import {
  JSearchService,
  createJSearchService,
  type JSearchSearchOptions,
} from '../../infrastructure/services/jsearch.service';

/**
 * Tool Mastra — Job Search (JSearch).
 *
 * Sprint 2 — "Criar jsearch.tool.ts", "schema de entrada com Zod",
 * "fetchJobs(params): Promise<Vaga[]>", "loga requisição/resposta".
 *
 * A tool é um fino adaptador sobre o `JSearchService`: normaliza a entrada do
 * agente (Zod), delega a busca e devolve um payload serializável (a entidade
 * `Vaga` não é JSON puro por causa dos getters/Date). Erros são convertidos em
 * `{ ok: false, error }` para o agente decidir sem quebrar a execução do tool.
 */

/** Filtros de entrada da tool, em camelCase, todos opcionais exceto `query`. */
export const jsearchToolInputSchema = z.object({
  query: z
    .string()
    .min(1, 'query é obrigatória')
    .describe('Palavra-chave ou título da vaga (ex.: "desenvolvedor backend")'),
  location: z.string().optional().describe('Cidade/estado (ex.: "São Paulo, SP")'),
  remote: z.boolean().optional().describe('Somente vagas remotas quando true'),
  companyName: z.string().optional().describe('Nome da empresa'),
  experienceLevel: z.string().optional().describe('Nível de senioridade requerido'),
  datePostedDays: z
    .number()
    .int()
    .positive()
    .optional()
    .describe('Janela em dias (ex.: 7, 30) para filtrar data de postagem'),
  country: z.string().optional().describe('País ISO-2 (default BR)'),
  language: z.string().optional().describe('Idioma ISO-639 (ex.: pt, en)'),
  channel: z
    .string()
    .optional()
    .describe('Canal específico: linkedin, indeed, glassdoor, ziprecruiter'),
  employmentTypes: z
    .string()
    .optional()
    .describe('Tipos de contratação: FULLTIME, CONTRACTOR, PARTTIME, INTERN'),
  radius: z.number().positive().optional().describe('Raio em km a partir da localização'),
  numPages: z.number().int().min(1).max(20).optional().describe('Páginas (1-20, 10 vagas/página)'),
  cursor: z.string().optional().describe('Cursor de paginação da resposta anterior'),
});

export type JSearchToolInput = z.infer<typeof jsearchToolInputSchema>;

/** Forma serializável de uma vaga para retorno ao agente. */
const vagaOutputSchema = z.object({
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
});

export const jsearchToolOutputSchema = z.object({
  ok: z.boolean(),
  total: z.number().int().nonnegative(),
  /** Cursor para a próxima página (null quando não há mais). */
  cursor: z.string().nullable(),
  vagas: z.array(vagaOutputSchema),
  error: z
    .object({ code: z.string(), message: z.string() })
    .optional(),
});

export type JSearchToolOutput = z.infer<typeof jsearchToolOutputSchema>;

/** Converte a entidade para o payload serializável da tool. */
export function serializeVaga(vaga: Vaga): z.infer<typeof vagaOutputSchema> {
  const p = vaga.toPlain();
  return {
    id: p.id,
    titulo: p.titulo,
    empresa: p.empresa,
    descricao: p.descricao,
    local: p.local,
    tipoContrato: p.tipoContrato,
    senioridade: p.senioridade,
    urlApply: p.urlApply,
    source: p.source,
    dataPostagem: p.dataPostagem.toISOString(),
    salaryRange: p.salaryRange,
    keywords: p.keywords,
    location: p.location,
  };
}

/** Mapeia a entrada da tool para as opções do service. */
export function toSearchOptions(input: JSearchToolInput): JSearchSearchOptions {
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

/**
 * Executa a busca delegando ao service e serializando o resultado.
 * Exportada para testar a lógica sem depender do runtime do Mastra.
 */
export async function runJsearch(
  input: JSearchToolInput,
  service: JSearchService
): Promise<JSearchToolOutput> {
  try {
    const { vagas, cursor } = await service.search(input.query, toSearchOptions(input));
    return { ok: true, total: vagas.length, cursor, vagas: vagas.map(serializeVaga) };
  } catch (err) {
    if (err instanceof JSearchError) {
      return {
        ok: false,
        total: 0,
        cursor: null,
        vagas: [],
        error: { code: err.code, message: err.message },
      };
    }
    return {
      ok: false,
      total: 0,
      cursor: null,
      vagas: [],
      error: { code: 'UNKNOWN', message: (err as Error)?.message ?? 'Erro desconhecido' },
    };
  }
}

/**
 * Fábrica da tool, permitindo injetar um `JSearchService` (testes/DI).
 * Sem argumento, usa `createJSearchService()` (config via env).
 */
export function makeJsearchTool(service: JSearchService = createJSearchService()) {
  return createTool({
    id: 'jsearch',
    description:
      'Busca vagas de emprego em tempo real na JSearch (Google for Jobs: LinkedIn, Indeed, ' +
      'Glassdoor, ZipRecruiter). Use quando o usuário quiser encontrar vagas por palavra-chave ' +
      'e filtros como localização, remoto, empresa, senioridade e data de postagem.',
    inputSchema: jsearchToolInputSchema,
    outputSchema: jsearchToolOutputSchema,
    execute: async (inputData: JSearchToolInput) => {
      console.info('[jsearch.tool] requisição', {
        query: inputData.query,
        filters: {
          location: inputData.location,
          remote: inputData.remote,
          companyName: inputData.companyName,
          experienceLevel: inputData.experienceLevel,
          datePostedDays: inputData.datePostedDays,
          country: inputData.country,
          channel: inputData.channel,
          cursor: inputData.cursor,
        },
      });
      const result = await runJsearch(inputData, service);
      console.info('[jsearch.tool] resposta', {
        ok: result.ok,
        total: result.total,
        error: result.error?.code,
      });
      return result;
    },
  });
}

/**
 * Instância preguiçosa da tool (config via env). Criada no primeiro uso para
 * não exigir `JSEARCH_API_KEY` só por importar o módulo (facilita testes/SSR).
 * Registre no agente na Sprint 3: `tools: { jsearch: getJsearchTool() }`.
 */
let defaultTool: ReturnType<typeof makeJsearchTool> | undefined;

export function getJsearchTool() {
  if (!defaultTool) defaultTool = makeJsearchTool();
  return defaultTool;
}
