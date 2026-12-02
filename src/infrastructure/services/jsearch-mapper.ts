import { Vaga, VagaProps } from '../../domain/entities/vaga';
import { NivelSenioridade } from '../../domain/value-objects/nivel-senioridade';
import type { JSearchJob } from './jsearch-schemas';

/**
 * Mapper: JSearchJob (formato da API) → Vaga (entidade de domínio).
 *
 * Sprint 2 — "Tool expõe função fetchJobs(params): Promise<Vaga[]>".
 *
 * A JSearch não fornece senioridade nem keywords estruturadas; inferimos de
 * forma conservadora a partir do título/descrição. Campos ausentes recebem
 * defaults seguros para satisfazer o schema da entidade.
 */

const SENIORITY_KEYWORDS: Array<{ re: RegExp; nivel: string }> = [
  { re: /\b(staff)\b/i, nivel: 'Staff' },
  { re: /\b(principal)\b/i, nivel: 'Principal' },
  { re: /\b(tech\s*lead|lead|líder| lider)\b/i, nivel: 'Lead' },
  { re: /\b(manager|gerente|gestor|head)\b/i, nivel: 'Manager' },
  { re: /\b(s[êe]nior|senior|sr\.?)\b/i, nivel: 'Senior' },
  { re: /\b(pleno|mid[-\s]?level|middle)\b/i, nivel: 'Pleno' },
  { re: /\b(j[úu]nior|junior|jr\.?|trainee|entry[-\s]?level|est[áa]gio)\b/i, nivel: 'Junior' },
];

/**
 * Infere senioridade a partir de texto livre. Default: Pleno (neutro).
 */
export function inferSenioridade(texto: string): string {
  for (const { re, nivel } of SENIORITY_KEYWORDS) {
    if (re.test(texto)) return nivel;
  }
  return 'Pleno';
}

/**
 * Formata o range salarial. Prioriza o texto pronto da API (`job_salary_string`);
 * senão compõe a partir dos campos numéricos. Retorna undefined se nada houver.
 */
export function formatSalaryRange(job: JSearchJob): string | undefined {
  if (job.job_salary_string?.trim()) return job.job_salary_string.trim();

  const { job_min_salary, job_max_salary, job_salary_currency, job_salary_period } = job;
  if (job_min_salary == null && job_max_salary == null) return undefined;

  const currency = job_salary_currency ?? '';
  const period = job_salary_period ? `/${job_salary_period.toLowerCase()}` : '';
  const fmt = (n: number) => n.toLocaleString('pt-BR');

  if (job_min_salary != null && job_max_salary != null) {
    return `${currency} ${fmt(job_min_salary)} - ${fmt(job_max_salary)}${period}`.trim();
  }
  const single = (job_min_salary ?? job_max_salary) as number;
  return `${currency} ${fmt(single)}${period}`.trim();
}

/**
 * Deriva uma localização legível. Prioriza `job_location` (texto pronto),
 * depois monta a partir de cidade/estado/país.
 */
export function formatLocation(job: JSearchJob): string {
  if (job.job_is_remote) return 'Remoto';
  if (job.job_location?.trim()) return job.job_location.trim();
  const parts = [job.job_city, job.job_state, job.job_country].filter(
    (p): p is string => Boolean(p && p.trim())
  );
  return parts.length > 0 ? parts.join(', ') : 'Não informado';
}

/**
 * Extrai keywords simples das highlights (qualifications) da vaga.
 * Deduplica e limita para não inflar o payload.
 */
export function extractKeywords(job: JSearchJob): string[] {
  const raw: string[] = [
    ...(job.job_highlights?.Qualifications ?? []),
    ...(job.job_highlights?.Responsibilities ?? []),
  ];
  // Divide por separadores comuns e normaliza tokens candidatos.
  const tokens = raw
    .flatMap((line) => line.split(/[,;/•|\n]/))
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 30);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const t of tokens) {
    const key = t.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(t);
    }
    if (unique.length >= 12) break;
  }
  return unique;
}

/**
 * Converte uma data de postagem da JSearch (datetime ou timestamp) em Date.
 * Fallback para "agora" quando indisponível.
 */
export function parsePostedDate(job: JSearchJob): Date {
  if (job.job_posted_at_datetime_utc) {
    const d = new Date(job.job_posted_at_datetime_utc);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (job.job_posted_at_timestamp != null) {
    // Timestamp em segundos.
    return new Date(job.job_posted_at_timestamp * 1000);
  }
  return new Date();
}

/**
 * Resolve a URL de candidatura. Prefere o link direto; cai para o site da
 * empresa quando ausente. Sem nenhum dos dois, a vaga não é acionável e o
 * mapper sinaliza erro (o service a descarta).
 */
function resolveApplyUrl(job: JSearchJob): string {
  const direct = job.job_apply_link?.trim();
  if (direct) return direct;
  const site = job.employer_website?.trim();
  if (site) return site;
  throw new Error(`Vaga ${job.job_id} sem URL de candidatura nem site da empresa`);
}

/**
 * Mapper principal. Lança se a Vaga resultante violar o schema do domínio
 * (ex.: URL de apply inválida/ausente) — o service descarta a vaga inválida.
 */
export function mapJSearchJobToVaga(job: JSearchJob): Vaga {
  const texto = `${job.job_title} ${job.job_description ?? ''}`;
  const senioridade = inferSenioridade(texto);
  const location = formatLocation(job);

  // Garante senioridade válida pelo Value Object (fallback para Pleno).
  const senioridadeFinal = NivelSenioridade.safeParse(senioridade)
    ? senioridade
    : 'Pleno';

  const props: VagaProps = {
    id: job.job_id,
    titulo: job.job_title,
    empresa: job.employer_name?.trim() || 'Empresa não informada',
    descricao: job.job_description?.trim() || 'Descrição não disponível',
    local: location,
    tipoContrato: job.job_employment_type?.trim() || 'Não informado',
    senioridade: senioridadeFinal,
    urlApply: resolveApplyUrl(job),
    source: job.job_publisher?.toLowerCase() || 'jsearch',
    dataPostagem: parsePostedDate(job),
    salaryRange: formatSalaryRange(job),
    keywords: extractKeywords(job),
    location,
  };

  return Vaga.create(props);
}
