import { z } from 'zod';
import { Match } from '../../domain/entities/match';
import { IMatchRepository } from '../../domain/repositories/imatch-repository';
import { makeAnalyzeMatchTool } from '../../mastra/tools/analyze-match.tool';

/**
 * IAnalyzeMatchUseCase - Interface de caso de uso para análise de matching IA.
 *
 * Sprint 1 — Application Layer (Contrato).
 * Sprint 4 — Implementação.
 *
 * Analisa cada vaga contra o currículo, gerando score + justificativa.
 * Retorna lista ordenada por score desc.
 */

/** Schema de validação de entrada. */
export const analyzeMatchParamsSchema = z.object({
  vagas: z
    .array(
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
        dataPostagem: z.date(),
        salaryRange: z.string().optional(),
        keywords: z.array(z.string()),
        location: z.string(),
      })
    )
    .min(1, 'Pelo menos uma vaga é obrigatória')
    .max(50, 'Máximo de 50 vagas por análise'),
  curriculo: z.object({
    id: z.string(),
    nomeCompleto: z.string(),
    email: z.string(),
    telefone: z.string().optional(),
    resumoProfissional: z.string().optional(),
    experiencias: z.array(
      z.object({
        empresa: z.string(),
        cargo: z.string(),
        inicio: z.string(),
        fim: z.string().optional(),
        descricao: z.string().optional(),
      })
    ).optional(),
    educacao: z.array(
      z.object({
        instituicao: z.string(),
        curso: z.string(),
        grau: z.string(),
        inicio: z.string().optional(),
        fim: z.string().optional(),
      })
    ).optional(),
    habilidades: z.array(z.string()).optional(),
    idiomas: z.array(
      z.object({
        idioma: z.string(),
        nivel: z.string(),
      })
    ).optional(),
  }).refine(
    (val) => {
      // Validação: curriculo deve ter ao menos nome, email ou habilidades
      return val.nomeCompleto || val.email || (val.habilidades && val.habilidades.length > 0);
    },
    { message: 'Curriculo deve ter nome, email ou habilidades' }
  ),
});

export type AnalyzeMatchParams = z.infer<typeof analyzeMatchParamsSchema>;

export type AnalyzeMatchResult = {
  matches: Match[];
  totalAnalisado: number;
  totalComMatch: number;
  totalSemMatch: number;
};

export interface IAnalyzeMatchUseCase {
  execute(params: AnalyzeMatchParams): Promise<AnalyzeMatchResult>;
}

/**
 * AnalyzeMatchUseCase - Caso de uso para análise de matching IA.
 *
 * Funções:
 * - Recebe lista de vagas + curriculo
 * - Para cada vaga: orquestra analyzeMatchTool
 * - Salva resultado como entidade Match
 * - Retorna lista ordenada por score desc
 *
 * Otimizações:
 * - Limita a top 20 por relevância textual (TF-IDF simples ou keyword overlap)
 * - Cache de matches (usando IMatchRepository.findByVagaAndCurriculo)
 */
export class AnalyzeMatchUseCase implements IAnalyzeMatchUseCase {
  constructor(
    private readonly matchRepository: IMatchRepository,
    private readonly analyzeMatchTool = makeAnalyzeMatchTool()
  ) {}

  async execute(params: AnalyzeMatchParams): Promise<AnalyzeMatchResult> {
    // Valida input
    const validated = analyzeMatchParamsSchema.parse(params);

    // Se houver muitas vagas, prioriza por relevância textual
    let vagas = validated.vagas;
    if (vagas.length > 20) {
      vagas = this.selectTopRelevantVagas(vagas, validated.curriculo);
    }

    // Busca matches existentes no cache
    const matchesToCreate: Match[] = [];
    const matchesFromCache: Match[] = [];

    for (const vaga of vagas) {
      // Busca cache
      const cachedMatch = await this.matchRepository.findByVagaAndCurriculo(
        vaga.id,
        validated.curriculo.id
      );

      if (cachedMatch) {
        matchesFromCache.push(cachedMatch);
      } else {
        // Analisa se não existe cache
        const result = await this.analyzeVaga(vaga, validated.curriculo);
        if (result.ok) {
          const match = Match.create({
            id: crypto.randomUUID(),
            vagaId: vaga.id,
            curriculoId: validated.curriculo.id,
            score: result.score,
            justificativa: result.justificativa,
            gaps: result.gaps,
            skillsMatch: result.skillsMatch,
            analisadoEm: new Date(),
          });
          matchesToCreate.push(match);
        }
      }
    }

    // Salva novos matches
    const savedMatches: Match[] = [];
    for (const match of matchesToCreate) {
      const saved = await this.matchRepository.save(match);
      savedMatches.push(saved);
    }

    // Combina cache + novos matches
    const allMatches = [...matchesFromCache, ...savedMatches];

    // Ordena por score desc
    allMatches.sort((a, b) => b.score - a.score);

    return {
      matches: allMatches,
      totalAnalisado: allMatches.length,
      totalComMatch: allMatches.filter((m) => m.score >= 50).length,
      totalSemMatch: allMatches.filter((m) => m.score < 50).length,
    };
  }

  /**
   * Seleciona as 20 vagas mais relevantes por relevância textual.
   * Usa overlap simples de keywords.
   */
  private selectTopRelevantVagas(
    vagas: AnalyzeMatchParams['vagas'],
    curriculo: AnalyzeMatchParams['curriculo']
  ): AnalyzeMatchParams['vagas'] {
    const skills = new Set<string>([
      ...(curriculo.habilidades || []),
      ...(curriculo.experiencias?.map((e) => e.cargo) || []),
    ]);

    return vagas
      .map((vaga) => {
        const vagaText = `${vaga.titulo} ${vaga.empresa} ${vaga.descricao}`.toLowerCase();
        let overlapCount = 0;

        for (const skill of skills) {
          if (vagaText.includes(skill.toLowerCase())) {
            overlapCount++;
          }
        }

        return { vaga, overlapCount };
      })
      .sort((a, b) => b.overlapCount - a.overlapCount)
      .slice(0, 20)
      .map((item) => item.vaga);
  }

  /**
   * Analisa uma vaga contra um curriculo usando a tool Mastra.
   */
  private async analyzeVaga(
    vaga: AnalyzeMatchParams['vagas'][number],
    curriculo: AnalyzeMatchParams['curriculo']
  ): Promise<{
    ok: boolean;
    score: number;
    justificativa: string;
    gaps: string[];
    skillsMatch: string[];
  }> {
    try {
      // Prepara contexto completo do curriculo
      const curriculoContext = `
        Nome: ${curriculo.nomeCompleto}
        Email: ${curriculo.email}
        Resumo: ${curriculo.resumoProfissional}
        Experiências: ${curriculo.experiencias
          ?.map((e) => `${e.cargo} em ${e.empresa}`)
          .join(', ') || 'Nenhuma'}
        Habilidades: ${curriculo.habilidades?.join(', ') || 'Nenhuma'}
        Idiomas: ${curriculo.idiomas?.map((i) => `${i.idioma} (${i.nivel})`).join(', ') || 'Nenhuma'}
      `;

      // Chama a tool Mastra (`execute` é opcional no tipo Tool, mas a tool sempre o define)
      const result = await this.analyzeMatchTool.execute!({
        vagaId: vaga.id,
        curriculoId: curriculo.id,
        vaga: `${vaga.titulo} em ${vaga.empresa} - ${vaga.local}`,
        curriculo: curriculoContext,
      });

      // O `execute` do Tool pode retornar void/ValidationError; tratamos como erro.
      if (!result || typeof result !== 'object' || !('ok' in result)) {
        throw new Error('Resposta inválida da tool de análise');
      }

      if (!result.ok) {
        throw new Error(result.error?.message || 'Erro ao analisar matching');
      }

      return result;
    } catch (err) {
      console.error('[AnalyzeMatchUseCase] erro ao analisar vaga', {
        vagaId: vaga.id,
        error: err,
      });

      // Retorna resultado de erro tratado
      return {
        ok: false,
        score: 0,
        justificativa: 'Erro ao analisar this vaga',
        gaps: [],
        skillsMatch: [],
      };
    }
  }
}
