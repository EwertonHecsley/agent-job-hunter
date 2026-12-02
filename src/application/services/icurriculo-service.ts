import type { Curriculo, CurriculoProps } from '../../domain/entities/curriculo';

/**
 * ICurriculoService - Interface de serviço de aplicação para o Currículo.
 *
 * Sprint 1 — Application Layer (Contrato).
 * Sprint 3 — Application Layer (Implementação: load/save/parse/validate).
 *
 * O `saveCurriculo` recebe um subconjunto das PROPRIEDADES do domínio
 * (`Partial<CurriculoProps>`), não um `Partial<Curriculo>` (a classe exige
 * métodos e construtor privado — usar a classe como tipo parcial quebra a
 * validação Zod do `Curriculo.create`).
 */
export interface ICurriculoService {
  /**
   * Carrega o currículo de um usuário.
   */
  loadCurriculo(userId: string): Promise<Curriculo | null>;

  /**
   * Salva ou atualiza o currículo de um usuário (upsert por user_id).
   * Faz merge com o registro existente e valida antes de persistir.
   */
  saveCurriculo(userId: string, data: Partial<CurriculoProps>): Promise<Curriculo>;

  /**
   * Valida se o currículo está pronto para matching
   * (nome + ao menos 1 habilidade + ao menos 1 experiência).
   */
  validateForMatching(curriculo: Curriculo): boolean;

  /**
   * Faz parse de um arquivo PDF/texto do currículo, retornando as
   * propriedades extraídas (sem id/userId — o serviço atribui no save).
   */
  parseFromFile(fileBuffer: Buffer): Promise<Partial<CurriculoProps>>;
}
