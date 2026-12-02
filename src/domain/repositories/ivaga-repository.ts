import { Vaga } from '../../domain/entities/vaga';

/**
 * IVagaRepository - Interface de Repositório para a entidade Vaga.
 *
 * Sprint 1 — Domain/Infrastructure (Interface) + Application (Contrato).
 *
 * Define os contratos dos repositórios no domínio, permitindo implementações
 * diferentes (PostgreSQL, memory, etc.) sem violar dependências entre camadas.
 */
export interface IVagaRepository {
  /**
   * Busca uma Vaga pelo ID.
   */
  findById(id: string): Promise<Vaga | null>;

  /**
   * Busca Vagas por critérios (filtros: query, location, remote, senioridade, etc.).
   */
  findByCriteria(params: {
    query?: string;
    location?: string;
    remote?: boolean;
    senioridade?: string;
    empresa?: string;
    dataPostagem?: Date;
    source?: string;
  }): Promise<Vaga[]>;

  /**
   * Salva uma nova Vaga ou atualiza se já existir.
   */
  save(vaga: Vaga): Promise<Vaga>;

  /**
   * Busca todas as Vagas (paginado).
   */
  findAll(params?: { limit?: number; offset?: number }): Promise<Vaga[]>;

  /**
   * Remove uma Vaga pelo ID.
   */
  delete(id: string): Promise<void>;

  /**
   * Retorna as keywords únicas de todas as vagas.
   */
  getUniqueKeywords(): Promise<string[]>;
}
