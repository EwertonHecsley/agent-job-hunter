import { Vaga } from '../../domain/entities/vaga';

/**
 * ISearchJobsUseCase - Interface de caso de uso para busca de vagas.
 *
 * Sprint 1 — Application Layer (Contrato).
 *
 * Será implementado na Sprint 2/3, mas o contrato é definido já na Sprint 1
 * para desacoplar a camada de aplicação da infraestrutura.
 */
export interface SearchJobsParams {
  query: string;
  location?: string;
  remote?: boolean;
  senioridade?: string;
  empresa?: string;
  dataPostagem?: Date;
  country?: string;
  channel?: string;
  limit?: number;
}

export interface SearchJobsResult {
  vagas: Vaga[];
  total: number;
  fonte: string;
}

export interface ISearchJobsUseCase {
  /**
   * Executa a busca de vagas com base nos parâmetros fornecidos.
   */
  execute(params: SearchJobsParams): Promise<SearchJobsResult>;
}
