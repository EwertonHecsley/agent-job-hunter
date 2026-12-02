import { Curriculo } from '../../domain/entities/curriculo';

/**
 * ICurriculoRepository - Interface de Repositório para a entidade Curriculo.
 *
 * Sprint 1 — Domain/Infrastructure (Interface) + Application (Contrato).
 */
export interface ICurriculoRepository {
  /**
   * Busca um Curriculo pelo ID.
   */
  findById(id: string): Promise<Curriculo | null>;

  /**
   * Busca o Curriculo de um usuário específico (por user_id).
   */
  findByIdUser(userId: string): Promise<Curriculo | null>;

  /**
   * Salva ou atualiza um Curriculo.
   */
  save(curriculo: Curriculo): Promise<Curriculo>;

  /**
   * Remove um Curriculo pelo ID.
   */
  delete(id: string): Promise<void>;

  /**
   * Verifica se um usuário já tem um currículo salvo.
   */
  existsByUserId(userId: string): Promise<boolean>;
}
