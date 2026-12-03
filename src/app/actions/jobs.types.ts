import { z } from 'zod';
import type { SerializedVaga } from '@/mastra/workflows/vaga-serialization';

/**
 * Schemas e tipos das server actions de vagas/currículo (Sprint 5).
 *
 * Mantidos FORA de `jobs.actions.ts` porque um arquivo `'use server'` só pode
 * exportar funções async — exportar schemas (objetos) ou tipos quebra o build
 * do Next.js quando o arquivo é importado por um Server Component.
 */

// ============================================
// SEARCH JOBS
// ============================================

export const SearchJobsSchema = z.object({
  keyword: z.string().min(1, 'Palavra-chave é obrigatória').optional(),
  location: z.string().optional(),
  company: z.string().optional(),
  remote: z.boolean().optional(),
  seniority: z
    .enum(['JUNIOR', 'PLENO', 'SENIOR', 'LEAD', 'STAFF', 'PRINCIPAL', 'MANAGER'])
    .optional(),
  datePosted: z.enum(['1', '3', '7', '30']).optional(), // dias
  channels: z.array(z.string()).optional(),
});

export type SearchJobsInput = z.infer<typeof SearchJobsSchema>;

export type SearchJobsResult =
  | {
      success: true;
      jobs: SerializedVaga[];
      cursor: string | null;
      count: number;
    }
  | {
      success: false;
      error: string;
    };

// ============================================
// ANALYZE MATCHES
// ============================================

export const AnalyzeMatchesSchema = z.object({
  jobIds: z.array(z.string()).min(1, 'Selecione pelo menos uma vaga'),
  curriculoId: z.string().min(1, 'Currículo não encontrado'),
});

export type AnalyzeMatchesInput = z.infer<typeof AnalyzeMatchesSchema>;

export type SerializedMatch = {
  id: string;
  vagaId: string;
  curriculoId: string;
  score: number;
  justificativa: string;
  gaps: string[];
  skillsMatch: string[];
  analisadoEm: string;
};

export type AnalyzeMatchesResult =
  | {
      success: true;
      matches: SerializedMatch[];
      count: number;
    }
  | {
      success: false;
      error: string;
    };

// ============================================
// CURRICULO
// ============================================

export const UpdateCurriculoSchema = z.object({
  nome_completo: z.string().min(2),
  email: z.string().email('Email inválido'),
  telefone: z.string().min(10),
  resumo_profissional: z.string().max(5000),
  experiencias: z.array(
    z.object({
      titulo: z.string(),
      empresa: z.string(),
      data_inicio: z.string(),
      data_fim: z.string().optional(),
      descricao: z.string().optional(),
    })
  ),
  educacao: z.array(
    z.object({
      curso: z.string(),
      instituicao: z.string(),
      ano_conclusao: z.string(),
      tipo: z.string().optional(),
    })
  ),
  habilidades: z.array(z.string()),
  idiomas: z.array(
    z.object({
      idioma: z.string(),
      fluencia: z.string(),
    })
  ),
});

export type UpdateCurriculoInput = z.infer<typeof UpdateCurriculoSchema>;

// ============================================
// SEARCH HISTORY
// ============================================

export type SearchHistoryEntryDTO = {
  id: string;
  keyword: string;
  location?: string;
  company?: string;
  remote: boolean;
  seniority?: string;
  datePosted?: string;
  resultCount: number;
  searchedAt: string;
};

export type GetSearchHistoryResult =
  | { success: true; history: SearchHistoryEntryDTO[] }
  | { success: false; error: string };

// ============================================
// VAGA DETAIL
// ============================================

export type VagaDetailDTO = {
  id: string;
  titulo: string;
  empresa: string;
  descricao: string;
  local: string;
  tipoContrato: string;
  senioridade: string;
  urlApply: string;
  source: string;
  dataPostagem: string;
  salaryRange?: string;
  keywords: string[];
  location: string;
  remote: boolean;
  match?: {
    score: number;
    justificativa: string;
    gaps: string[];
    skillsMatch: string[];
    analisadoEm: string;
  } | null;
};

export type GetVagaByIdResult =
  | { success: true; vaga: VagaDetailDTO }
  | { success: false; error: string };
