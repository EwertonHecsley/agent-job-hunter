import { Match } from '../../domain/entities/match';

/**
 * IMatchRepository - Interface de Repositório para a entidade Match.
 *
 * Sprint 1 — Domain/Infrastructure (Interface) + Application (Contrato).
 */
export interface IMatchRepository {
  /**
   * Busca o Match de uma vaga específica.
   */
  findByVagaId(vagaId: string): Promise<Match | null>;

  /**
   * Busca todos os Matches de um currículo específico.
   */
  findByCurriculoId(curriculoId: string): Promise<Match[]>;

  /**
   * Busca o Match de uma combinação vaga + currículo (para cache).
   */
  findByVagaAndCurriculo(vagaId: string, curriculoId: string): Promise<Match | null>;

  /**
   * Salva ou atualiza um Match.
   */
  save(match: Match): Promise<Match>;

  /**
   * Remove um Match pelo ID.
   */
  delete(id: string): Promise<void>;

  /**
   * Retorna os Matches de um currículo ordenados por score desc.
   */
  findByCurriculoIdOrderedByScore(curriculoId: string): Promise<Match[]>;
}
