import { Curriculo } from '../../domain/entities/curriculo';

/**
 * ICurriculoService - Interface de serviço de aplicação para o Currículo.
 *
 * Sprint 1 — Application Layer (Contrato).
 *
 * Será implementado na Sprint 3 (upload, parse de PDF, validação),
 * mas o contrato é definido já na Sprint 1.
 */
export interface ICurriculoService {
  /**
   * Carrega o currículo de um usuário.
   */
  loadCurriculo(userId: string): Promise<Curriculo | null>;

  /**
   * Salva ou atualiza o currículo de um usuário.
   */
  saveCurriculo(userId: string, data: Partial<Curriculo>): Promise<Curriculo>;

  /**
   * Valida se o currículo está pronto para matching.
   */
  validateForMatching(curriculo: Curriculo): boolean;

  /**
   * Faz parse de um arquivo PDF/texto do currículo.
   * (Implementação real na Sprint 3)
   */
  parseFromFile(fileBuffer: Buffer): Promise<Partial<Curriculo>>;
}
