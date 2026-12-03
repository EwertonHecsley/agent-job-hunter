import type { CurriculoProps } from '@/domain/entities/curriculo';

/**
 * Mapeamento entre o shape do formulário (snake_case, pt-BR) e as props de
 * domínio do Currículo (camelCase). Mantido como funções puras para permitir
 * testes unitários sem o runtime de server actions.
 */

/** Shape do formulário usado pelo client (CurriculoForm). */
export interface CurriculoFormData {
  nome_completo: string;
  email: string;
  telefone: string;
  resumo_profissional: string;
  experiencias: Array<{
    titulo: string;
    empresa: string;
    data_inicio: string;
    data_fim?: string;
    descricao?: string;
  }>;
  educacao: Array<{
    curso: string;
    instituicao: string;
    ano_conclusao: string;
    tipo?: string;
  }>;
  habilidades: string[];
  idiomas: Array<{
    idioma: string;
    fluencia: string;
  }>;
}

/**
 * Converte o input do formulário para as props de domínio aceitas por
 * `CurriculoService.saveCurriculo`.
 */
export function formDataToCurriculoProps(data: CurriculoFormData): Partial<CurriculoProps> {
  return {
    nomeCompleto: data.nome_completo,
    email: data.email,
    telefone: data.telefone,
    resumoProfissional: data.resumo_profissional,
    experiencias: data.experiencias.map((e) => ({
      empresa: e.empresa,
      cargo: e.titulo,
      inicio: e.data_inicio,
      fim: e.data_fim || undefined,
      descricao: e.descricao || undefined,
    })),
    educacao: data.educacao.map((e) => ({
      instituicao: e.instituicao,
      curso: e.curso,
      grau: e.tipo || 'graduacao',
      fim: e.ano_conclusao,
    })),
    habilidades: data.habilidades,
    idiomas: data.idiomas.map((i) => ({
      idioma: i.idioma,
      nivel: i.fluencia,
    })),
  };
}

/** Entidade Curriculo mínima necessária para serializar ao formulário. */
export interface CurriculoLike {
  id: string;
  nomeCompleto: string;
  email: string;
  telefone?: string;
  resumoProfissional?: string;
  experiencias: Array<{
    empresa: string;
    cargo: string;
    inicio: string;
    fim?: string;
    descricao?: string;
  }>;
  educacao: Array<{ instituicao: string; curso: string; grau: string; fim?: string }>;
  habilidades: string[];
  idiomas: Array<{ idioma: string; nivel: string }>;
}

/**
 * Converte a entidade Curriculo (camelCase) para o shape do formulário
 * (snake_case) trafegável entre server action e client component.
 */
export function curriculoToFormData(curriculo: CurriculoLike) {
  return {
    id: curriculo.id,
    nome_completo: curriculo.nomeCompleto,
    email: curriculo.email,
    telefone: curriculo.telefone ?? '',
    resumo_profissional: curriculo.resumoProfissional ?? '',
    experiencias: curriculo.experiencias.map((e) => ({
      titulo: e.cargo,
      empresa: e.empresa,
      data_inicio: e.inicio,
      data_fim: e.fim ?? '',
      descricao: e.descricao ?? '',
    })),
    educacao: curriculo.educacao.map((e) => ({
      curso: e.curso,
      instituicao: e.instituicao,
      ano_conclusao: e.fim ?? '',
      tipo: e.grau,
    })),
    habilidades: curriculo.habilidades,
    idiomas: curriculo.idiomas.map((i) => ({
      idioma: i.idioma,
      fluencia: i.nivel,
    })),
  };
}
