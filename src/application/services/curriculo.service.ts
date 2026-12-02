import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  Curriculo,
  type CurriculoProps,
  experienciaSchema,
} from '../../domain/entities/curriculo';
import type { ICurriculoRepository } from '../../domain/repositories/icurriculo-repository';
import type { ICurriculoService } from './icurriculo-service';

/**
 * CurriculoService - Serviço de aplicação do Currículo.
 *
 * Sprint 3 — Implementa ICurriculoService:
 *  - loadCurriculo(userId)
 *  - saveCurriculo(userId, data)  → upsert por user_id, com merge + validação
 *  - validateForMatching(curriculo)
 *  - parseFromFile(buffer)        → PDF (via `unpdf`) ou texto puro
 *
 * Dependências injetadas: ICurriculoRepository, gerador de id e extrator de
 * texto PDF (para testes determinísticos e para não acoplar a infra no domínio).
 */

/**
 * Schema de validação do save.
 *
 * Difere do `curriculoZodSchema` (entidade) por exigir explicitamente os campos
 * que o spec da Sprint 3 define como obrigatórios (nome, habilidades,
 * experiências) e por validar o que o usuário ENVIA — o merge com o registro
 * existente acontece antes desta validação.
 */
export const curriculoSaveSchema = z.object({
  nomeCompleto: z.string().trim().min(1, 'Nome completo é obrigatório'),
  email: z.string().trim().email('Email inválido'),
  habilidades: z.array(z.string()).min(1, 'Informe ao menos 1 habilidade'),
  experiencias: z
    .array(experienciaSchema)
    .min(1, 'Informe ao menos 1 experiência'),
});

export type ExtractPdfText = (buffer: Buffer) => Promise<string>;

export interface CurriculoServiceDeps {
  /** Gerador de id (default: randomUUID). Injetável para testes. */
  idGen?: () => string;
  /** Extrator de texto PDF (default: `unpdf`.extractText com mergePages). */
  extractPdfText?: ExtractPdfText;
}

/** Detecta assinatura de PDF (%PDF-) nos primeiros bytes do buffer. */
function isPdf(buffer: Buffer): boolean {
  return buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}

/**
 * Extrator PDF default, carregado sob demanda para não pesar o bundle nem
 * exigir `unpdf` em ambientes de teste que não parseiam PDF.
 */
async function defaultExtractPdfText(buffer: Buffer): Promise<string> {
  const { extractText } = await import('unpdf');
  const { text } = await extractText(new Uint8Array(buffer), { mergePages: true });
  return text;
}

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?\d{1,3}[\s-]?)?(\(?\d{2,3}\)?[\s-]?)?\d{4,5}[\s-]?\d{4}/;

/** Remove acentos e normaliza para comparação de cabeçalhos. */
function normalizeHeader(line: string): string {
  return line
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const SKILL_HEADERS = [
  'habilidades',
  'skills',
  'competencias',
  'tecnologias',
  'stack',
  'conhecimentos',
];

const SUMMARY_HEADERS = [
  'resumo',
  'resumo profissional',
  'sobre',
  'objetivo',
  'perfil',
];

/**
 * Parser simples de currículo em texto puro.
 *
 * Estratégia conservadora (extrai apenas o que é confiável):
 *  - nome: primeira linha não vazia sem email/telefone;
 *  - email/telefone: regex no texto;
 *  - habilidades: da seção de skills (linha "Habilidades"/"Skills"/...) ou
 *    após "Skills:"/"Habilidades:", separadas por vírgula/;/|;
 *  - resumo: primeira linha não vazia após o cabeçalho de resumo.
 *
 * Retorna apenas as props encontradas (Partial).
 */
export function parseCurriculoText(text: string): Partial<CurriculoProps> {
  const result: Partial<CurriculoProps> = {};
  const rawLines = text.split(/\r?\n/);
  const lines = rawLines.map((l) => l.trim());
  const nonEmpty = lines.filter((l) => l.length > 0);

  if (nonEmpty.length === 0) return result;

  // Email e telefone a partir do texto completo.
  const emailMatch = text.match(EMAIL_RE);
  if (emailMatch) result.email = emailMatch[0];

  const phoneMatch = text.match(PHONE_RE);
  if (phoneMatch && !phoneMatch[0].includes('@')) {
    const phone = phoneMatch[0].trim();
    // Evita capturar anos soltos (ex.: "2020").
    if (phone.replace(/\D/g, '').length >= 8) result.telefone = phone;
  }

  // Nome: primeira linha sem email/telefone e com aspecto de nome.
  const nameLine = nonEmpty.find(
    (l) => !EMAIL_RE.test(l) && !PHONE_RE.test(l) && /[A-Za-zÀ-ÿ]/.test(l)
  );
  if (nameLine) result.nomeCompleto = nameLine;

  // Habilidades: procura cabeçalho de skills e lê a(s) linha(s) seguinte(s).
  for (let i = 0; i < lines.length; i++) {
    const header = normalizeHeader(lines[i]);
    const isSkillHeader = SKILL_HEADERS.some(
      (h) => header === h || header.startsWith(`${h}:`) || header.startsWith(`${h} `)
    );
    if (!isSkillHeader) continue;

    // Só trata como "inline" quando há dois-pontos (ex.: "Skills: Go, Docker").
    let content = /:/.test(lines[i]) ? lines[i].replace(/^[^:]*:/, '').trim() : '';
    if (!content) {
      const next = lines.slice(i + 1).find((l) => l.length > 0);
      content = next ?? '';
    }
    const skills = content
      .split(/[,;|•·]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (skills.length > 0) {
      result.habilidades = skills;
      break;
    }
  }

  // Resumo: linha seguinte ao cabeçalho de resumo.
  for (let i = 0; i < lines.length; i++) {
    const header = normalizeHeader(lines[i]);
    if (SUMMARY_HEADERS.includes(header)) {
      const next = lines.slice(i + 1).find((l) => l.length > 0);
      if (next) result.resumoProfissional = next;
      break;
    }
  }

  return result;
}

export class CurriculoService implements ICurriculoService {
  private readonly idGen: () => string;
  private readonly extractPdfText: ExtractPdfText;

  constructor(
    private readonly repo: ICurriculoRepository,
    deps: CurriculoServiceDeps = {}
  ) {
    this.idGen = deps.idGen ?? randomUUID;
    this.extractPdfText = deps.extractPdfText ?? defaultExtractPdfText;
  }

  async loadCurriculo(userId: string): Promise<Curriculo | null> {
    return this.repo.findByIdUser(userId);
  }

  async saveCurriculo(
    userId: string,
    data: Partial<CurriculoProps>
  ): Promise<Curriculo> {
    const existing = await this.repo.findByIdUser(userId);

    // Merge: campos enviados sobrescrevem; ausentes herdam do existente.
    const merged: CurriculoProps = {
      id: existing?.id ?? data.id ?? this.idGen(),
      userId,
      nomeCompleto: data.nomeCompleto ?? existing?.nomeCompleto ?? '',
      email: data.email ?? existing?.email ?? '',
      telefone: data.telefone ?? existing?.telefone,
      resumoProfissional: data.resumoProfissional ?? existing?.resumoProfissional,
      experiencias: data.experiencias ?? existing?.experiencias ?? [],
      educacao: data.educacao ?? existing?.educacao ?? [],
      habilidades: data.habilidades ?? existing?.habilidades ?? [],
      idiomas: data.idiomas ?? existing?.idiomas ?? [],
      formacaoAcademica: data.formacaoAcademica ?? existing?.formacaoAcademica,
    };

    // Validação dos obrigatórios ANTES de criar/persistir.
    curriculoSaveSchema.parse({
      nomeCompleto: merged.nomeCompleto,
      email: merged.email,
      habilidades: merged.habilidades,
      experiencias: merged.experiencias,
    });

    const curriculo = Curriculo.create(merged);
    return this.repo.save(curriculo);
  }

  validateForMatching(curriculo: Curriculo): boolean {
    return curriculo.isReadyForMatching();
  }

  async parseFromFile(fileBuffer: Buffer): Promise<Partial<CurriculoProps>> {
    const text = isPdf(fileBuffer)
      ? await this.extractPdfText(fileBuffer)
      : fileBuffer.toString('utf8');
    return parseCurriculoText(text);
  }
}
