import { Vaga } from '../../domain/entities/vaga';
import { Curriculo } from '../../domain/entities/curriculo';
import { Match } from '../../domain/entities/match';

/**
 * IAnalyzeMatchUseCase - Interface de caso de uso para análise de matching IA.
 *
 * Sprint 1 — Application Layer (Contrato).
 *
 * Será implementado na Sprint 4, mas o contrato é definido já na Sprint 1.
 */
export interface AnalyzeMatchParams {
  vagas: Vaga[];
  curriculo: Curriculo;
}

export interface AnalyzeMatchResult {
  matches: Match[];
  totalAnalisado: number;
}

export interface IAnalyzeMatchUseCase {
  /**
   * Analisa cada vaga contra o currículo, gerando score + justificativa.
   * Retorna lista ordenada por score desc.
   */
  execute(params: AnalyzeMatchParams): Promise<AnalyzeMatchResult>;
}
