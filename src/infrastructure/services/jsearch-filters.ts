/**
 * Filtros da JSearch — mapeamento para o contrato REAL da API.
 *
 * Fonte: OpenAPI oficial (GET /jsearch/search-v2).
 *
 * Parâmetros aceitos pela API:
 *  - query (obrigatório; localização/empresa entram AQUI, na string de busca)
 *  - cursor, num_pages, country, language, date_posted, work_from_home,
 *    employment_types, job_requirements, radius, exclude_job_publishers, fields
 *
 * Observações de contrato:
 *  - NÃO existe `location`, `company_name`, `remote`, `experience_level`,
 *    `channel` nem `page` como parâmetros. Por isso:
 *      • location/company são compostos dentro de `query`;
 *      • remote → `work_from_home`;
 *      • experience_level → `job_requirements` (quando mapeável);
 *      • channel é aplicado client-side (filtro por publisher) no service.
 */

export type DatePosted = 'all' | 'today' | '3days' | 'week' | 'month';

export const EMPLOYMENT_TYPES = ['FULLTIME', 'CONTRACTOR', 'PARTTIME', 'INTERN'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const JOB_REQUIREMENTS = [
  'under_3_years_experience',
  'more_than_3_years_experience',
  'no_experience',
  'no_degree',
] as const;
export type JobRequirement = (typeof JOB_REQUIREMENTS)[number];

/** Canais suportados para filtro client-side (por publisher). */
export const SUPPORTED_CHANNELS = ['linkedin', 'indeed', 'glassdoor', 'ziprecruiter'] as const;
export type SupportedChannel = (typeof SUPPORTED_CHANNELS)[number];

export function isValidChannel(channel?: string): channel is SupportedChannel {
  return !!channel && (SUPPORTED_CHANNELS as readonly string[]).includes(channel.toLowerCase());
}

export interface JSearchQueryFilter {
  query: string;
  location?: string;
  remote?: boolean;
  companyName?: string;
  /** Nível textual (junior/pleno/senior/...). Convertido para job_requirements. */
  experienceLevel?: string;
  datePosted?: DatePosted;
  country?: string;
  language?: string;
  employmentTypes?: string;
  jobRequirements?: string;
  radius?: number;
  excludeJobPublishers?: string;
  numPages?: number;
  cursor?: string;
}

/**
 * Converte a janela de dias para a granularidade aceita pela JSearch.
 *
 * Valores aceitos pela API: all | today | 3days | week | month.
 * A documentação usa `size_month` como o valor para "month", mas a API
 * também aceita `month`. Tratamos ambos para compatibilidade.
 */
export function mapDaysToDatePosted(days?: number): DatePosted {
  if (days == null) return 'all';
  if (days <= 1) return 'today';
  if (days <= 3) return '3days';
  if (days <= 7) return 'week';
  if (days <= 31) return 'month';
  return 'all';
}

/**
 * Mapeia senioridade textual para `job_requirements`.
 * Retorna undefined quando não há mapeamento confiável (não inventa filtro).
 */
export function mapExperienceToRequirements(level?: string): JobRequirement | undefined {
  if (!level) return undefined;
  const l = level
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (/(junior|jr|estagio|trainee|entry)/.test(l)) return 'under_3_years_experience';
  if (/(senior|sr|pleno|mid|lead|staff|principal|manager)/.test(l)) {
    return 'more_than_3_years_experience';
  }
  return undefined;
}

/**
 * Compõe a string de busca única da JSearch, embutindo localização e empresa
 * (a API não tem parâmetros dedicados para isso).
 * Ex.: "desenvolvedor backend at Acme in São Paulo, SP"
 */
export function buildQuery(query: string, location?: string, companyName?: string): string {
  let q = query.trim();
  if (companyName?.trim()) q += ` at ${companyName.trim()}`;
  if (location?.trim()) q += ` in ${location.trim()}`;
  return q;
}

/**
 * Monta o objeto de query params (snake_case) para /jsearch/search-v2.
 * Omite valores indefinidos/vazios.
 */
export function buildJSearchParams(filter: JSearchQueryFilter): Record<string, string> {
  const params: Record<string, string> = {
    query: buildQuery(filter.query, filter.location, filter.companyName),
  };

  if (filter.country?.trim()) params.country = filter.country.trim().toLowerCase();
  if (filter.language?.trim()) params.language = filter.language.trim().toLowerCase();
  if (filter.datePosted && filter.datePosted !== 'all') params.date_posted = filter.datePosted;
  if (filter.remote === true) params.work_from_home = 'true';

  if (filter.employmentTypes?.trim()) params.employment_types = filter.employmentTypes.trim();
  if (filter.jobRequirements?.trim()) params.job_requirements = filter.jobRequirements.trim();
  if (filter.radius != null) params.radius = String(filter.radius);
  if (filter.excludeJobPublishers?.trim()) {
    params.exclude_job_publishers = filter.excludeJobPublishers.trim();
  }
  if (filter.numPages != null) params.num_pages = String(filter.numPages);
  if (filter.cursor?.trim()) params.cursor = filter.cursor.trim();

  return params;
}
