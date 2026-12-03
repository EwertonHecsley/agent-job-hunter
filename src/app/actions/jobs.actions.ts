'use server';

import {
  SearchJobsSchema,
  AnalyzeMatchesSchema,
  UpdateCurriculoSchema,
  type SearchJobsInput,
  type SearchJobsResult,
  type AnalyzeMatchesInput,
  type AnalyzeMatchesResult,
  type UpdateCurriculoInput,
  type GetSearchHistoryResult,
  type GetVagaByIdResult,
  type VagaDetailDTO,
} from './jobs.types';
import { formDataToCurriculoProps, curriculoToFormData } from './curriculo-mapper';
import { sanitizeHtml, isSafeText } from '@/lib/sanitize';

// ============================================
// SEARCH JOBS ACTION
// ============================================

export async function searchJobs(input: SearchJobsInput): Promise<SearchJobsResult> {
  const validated = SearchJobsSchema.parse(input);

  // Sanitize user inputs before persisting in history (XSS prevention).
  const safeKeyword = validated.keyword && isSafeText(validated.keyword) ? validated.keyword : sanitizeHtml(validated.keyword ?? 'desenvolvedor');
  const safeLocation = validated.location && isSafeText(validated.location) ? validated.location : sanitizeHtml(validated.location ?? '');
  const safeCompany = validated.company && isSafeText(validated.company) ? validated.company : (validated.company ? sanitizeHtml(validated.company) : undefined);

  const userId = await getUserId();
  if (!userId) {
    return { success: false, error: 'Usuário não autenticado' };
  }

  try {
    const { jobSearchWorkflow } = await import('@/mastra/workflows/job_search.workflow');

    const run = await jobSearchWorkflow.createRun();
    const runResult = await run.start({
      inputData: {
        query: validated.keyword || 'desenvolvedor',
        location: validated.location,
        companyName: validated.company,
        remote: validated.remote,
      },
    });

    const searchStepResult =
      (runResult as { result?: { vagas?: import('@/mastra/workflows/vaga-serialization').SerializedVaga[]; cursor?: string | null } })
        .result ?? {};
    const jobsList = searchStepResult.vagas ?? [];

    // Registra a busca no histórico (best-effort: falha não derruba a busca)
    try {
      const { SearchHistoryRepository } = await import(
        '@/infrastructure/repositories/search-history-repository'
      );
      const { db } = await import('@/db');
      const historyRepo = new SearchHistoryRepository(db);
      await historyRepo.save({
        userId,
        keyword: safeKeyword || 'desenvolvedor',
        location: safeLocation,
        company: safeCompany,
        remote: validated.remote,
        seniority: validated.seniority,
        datePosted: validated.datePosted,
        resultCount: jobsList.length,
      });
    } catch (historyError) {
      console.warn('Falha ao salvar histórico de busca (ignorado):', historyError);
    }

    return {
      success: true,
      jobs: jobsList,
      cursor: searchStepResult.cursor ?? null,
      count: jobsList.length,
    };
  } catch (error) {
    console.error('Erro ao buscar vagas:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao buscar vagas',
    };
  }
}

// ============================================
// ANALYZE MATCHES ACTION
// ============================================

export async function analyzeMatches(input: AnalyzeMatchesInput): Promise<AnalyzeMatchesResult> {
  const validated = AnalyzeMatchesSchema.parse(input);

  const userId = await getUserId();
  if (!userId) {
    return { success: false, error: 'Usuário não autenticado' };
  }

  try {
    const { AnalyzeMatchUseCase } = await import('@/application/use-cases/analyze-match.use-case');
    const { PgCurriculoRepository } = await import('@/infrastructure/repositories/pg-curriculo-repository');
    const { PgMatchRepository } = await import('@/infrastructure/repositories/pg-match-repository');
    const { PgVagaRepository } = await import('@/infrastructure/repositories/pg-vaga-repository');
    const { makeAnalyzeMatchTool } = await import('@/mastra/tools/analyze-match.tool');
    const { db } = await import('@/db');

    const curriculoRepo = new PgCurriculoRepository(db);
    const matchRepo = new PgMatchRepository(db);
    const vagaRepo = new PgVagaRepository(db);

    const curriculo = await curriculoRepo.findByIdUser(userId);
    if (!curriculo) {
      return {
        success: false,
        error: 'Currículo não encontrado. Por favor, atualize seu currículo primeiro.',
      };
    }

    const vagas = (
      await Promise.all(validated.jobIds.map((id) => vagaRepo.findById(id)))
    ).filter((v): v is NonNullable<typeof v> => v !== null);

    if (vagas.length === 0) {
      return {
        success: false,
        error: 'Nenhuma vaga encontrada para análise. Faça uma busca primeiro.',
      };
    }

    const analyzeTool = makeAnalyzeMatchTool();
    const analyzeMatchUseCase = new AnalyzeMatchUseCase(matchRepo, analyzeTool);

    const result = await analyzeMatchUseCase.execute({ vagas, curriculo });

    const matches = result.matches.map((m) => ({
      id: m.id,
      vagaId: m.vagaId,
      curriculoId: m.curriculoId,
      score: m.score,
      justificativa: m.justificativa,
      gaps: m.gaps,
      skillsMatch: m.skillsMatch,
      analisadoEm: m.analisadoEm.toISOString(),
    }));

    return { success: true, matches, count: matches.length };
  } catch (error) {
    console.error('Erro ao analisar matches:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao analisar matches',
    };
  }
}

// ============================================
// CURRICULO ACTIONS
// ============================================

export async function updateCurriculo(input: UpdateCurriculoInput) {
  const validated = UpdateCurriculoSchema.parse(input);

  const userId = await getUserId();
  if (!userId) {
    return { success: false, error: 'Usuário não autenticado' };
  }

  try {
    const { CurriculoService } = await import('@/application/services/curriculo.service');
    const { PgCurriculoRepository } = await import('@/infrastructure/repositories/pg-curriculo-repository');
    const { db } = await import('@/db');

    const curriculoRepo = new PgCurriculoRepository(db);
    const curriculoService = new CurriculoService(curriculoRepo);

    const curriculo = await curriculoService.saveCurriculo(
      userId,
      formDataToCurriculoProps(validated)
    );

    return { success: true, curriculo: curriculoToFormData(curriculo) };
  } catch (error) {
    console.error('Erro ao atualizar currículo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao atualizar currículo',
    };
  }
}

export async function getCurrentUserCurriculo() {
  const userId = await getUserId();
  if (!userId) {
    return { success: false, error: 'Usuário não autenticado' };
  }

  try {
    const { PgCurriculoRepository } = await import('@/infrastructure/repositories/pg-curriculo-repository');
    const { db } = await import('@/db');
    const curriculoRepo = new PgCurriculoRepository(db);
    const curriculo = await curriculoRepo.findByIdUser(userId);

    if (!curriculo) {
      return { success: false, error: 'Currículo não encontrado' };
    }

    return { success: true, curriculo: curriculoToFormData(curriculo) };
  } catch (error) {
    console.error('Erro ao buscar currículo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao buscar currículo',
    };
  }
}

// ============================================
// SEARCH HISTORY
// ============================================

export async function getSearchHistory(limit = 10): Promise<GetSearchHistoryResult> {
  const userId = await getUserId();
  if (!userId) {
    return { success: false, error: 'Usuário não autenticado' };
  }

  try {
    const { SearchHistoryRepository } = await import(
      '@/infrastructure/repositories/search-history-repository'
    );
    const { db } = await import('@/db');
    const historyRepo = new SearchHistoryRepository(db);
    const entries = await historyRepo.findRecentByUser(userId, limit);

    return {
      success: true,
      history: entries.map((e) => ({
        id: e.id,
        keyword: e.keyword,
        location: e.location,
        company: e.company,
        remote: e.remote,
        seniority: e.seniority,
        datePosted: e.datePosted,
        resultCount: e.resultCount,
        searchedAt: e.searchedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('Erro ao buscar histórico:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao buscar histórico',
    };
  }
}

// ============================================
// VAGA DETAIL (para /vagas/[id])
// ============================================

export async function getVagaById(id: string): Promise<GetVagaByIdResult> {
  if (!id || id.trim().length === 0) {
    return { success: false, error: 'ID da vaga é obrigatório' };
  }

  const userId = await getUserId();
  if (!userId) {
    return { success: false, error: 'Usuário não autenticado' };
  }

  try {
    const { PgVagaRepository } = await import('@/infrastructure/repositories/pg-vaga-repository');
    const { PgCurriculoRepository } = await import('@/infrastructure/repositories/pg-curriculo-repository');
    const { PgMatchRepository } = await import('@/infrastructure/repositories/pg-match-repository');
    const { db } = await import('@/db');

    const vagaRepo = new PgVagaRepository(db);
    const curriculoRepo = new PgCurriculoRepository(db);
    const matchRepo = new PgMatchRepository(db);

    const vaga = await vagaRepo.findById(id);
    if (!vaga) {
      return { success: false, error: 'Vaga não encontrada' };
    }

    let match: VagaDetailDTO['match'] = null;
    const curriculo = await curriculoRepo.findByIdUser(userId);
    if (curriculo) {
      const found = await matchRepo.findByVagaAndCurriculo(vaga.id, curriculo.id);
      if (found) {
        match = {
          score: found.score,
          justificativa: found.justificativa,
          gaps: found.gaps,
          skillsMatch: found.skillsMatch,
          analisadoEm: found.analisadoEm.toISOString(),
        };
      }
    }

    return {
      success: true,
      vaga: {
        id: vaga.id,
        titulo: vaga.titulo,
        empresa: vaga.empresa,
        descricao: vaga.descricao,
        local: vaga.local,
        tipoContrato: vaga.tipoContrato,
        senioridade: vaga.senioridade,
        urlApply: vaga.urlApply,
        source: vaga.source,
        dataPostagem: vaga.dataPostagem.toISOString(),
        salaryRange: vaga.salaryRange,
        keywords: vaga.keywords,
        location: vaga.location,
        remote:
          (vaga.location || '').toLowerCase().includes('remote') ||
          vaga.local.toLowerCase().includes('remoto'),
        match,
      },
    };
  } catch (error) {
    console.error('Erro ao buscar vaga por id:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido ao buscar vaga',
    };
  }
}

// ============================================
// UTILS
// ============================================

async function getUserId(): Promise<string | null> {
  // TODO: Implementar autenticação real
  // Por enquanto, retorna um ID fake para demonstração
  return 'demo-user-id';
}
