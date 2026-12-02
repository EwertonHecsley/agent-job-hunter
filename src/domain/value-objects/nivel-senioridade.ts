import { z } from 'zod';

/**
 * NivelSenioridade - Value Object para representar o nível de senioridade de uma vaga.
 *
 * Sprint 1 — Domain/Value Objects:
 * - Enum de níveis: Junior, Pleno, Senior, Lead, Staff, Principal, Manager
 * - Validação de valores válidos
 * - Métodos auxiliares para comparação de senioridade
 *
 * Níveis ordenados hierarquicamente (JUNIOR=0 → MANAGER=6).
 */
export const NIVEL_SENIORIDADE_VALUES = [
  'Junior',
  'Pleno',
  'Senior',
  'Lead',
  'Staff',
  'Principal',
  'Manager',
] as const;

export type NivelSenioridadeValue = (typeof NIVEL_SENIORIDADE_VALUES)[number];

export const nivelSenioridadeZodSchema = z.enum(NIVEL_SENIORIDADE_VALUES, {
  errorMap: () => ({
    message: `Senioridade inválida. Valores aceitos: ${NIVEL_SENIORIDADE_VALUES.join(', ')}`,
  }),
});

/**
 * Mapeamento ordinal (menor = mais júnior).
 */
const NIVEL_ORDINAL: Record<NivelSenioridadeValue, number> = {
  Junior: 0,
  Pleno: 1,
  Senior: 2,
  Lead: 3,
  Staff: 4,
  Principal: 5,
  Manager: 6,
};

export class NivelSenioridade {
  public readonly value: NivelSenioridadeValue;

  private constructor(value: NivelSenioridadeValue) {
    this.value = value;
  }

  /**
   * Cria a partir de um valor validado.
   */
  static create(value: string): NivelSenioridade {
    const parsed = nivelSenioridadeZodSchema.parse(value);
    return new NivelSenioridade(parsed);
  }

  /**
   * Parse seguro: tenta normalizar e validar (ex: "sênior" → "Senior").
   */
  static safeParse(value: string): NivelSenioridade | null {
    try {
      return NivelSenioridade.create(NivelSenioridade.normalize(value));
    } catch {
      return null;
    }
  }

  /**
   * Normaliza strings comuns para um nível válido.
   */
  static normalize(value: string): NivelSenioridadeValue {
    const lower = value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''); // remove acentos

    const aliases: Record<string, NivelSenioridadeValue> = {
      junior: 'Junior',
      jr: 'Junior',
      entry: 'Junior',
      trainee: 'Junior',
      pleno: 'Pleno',
      pl: 'Pleno',
      mid: 'Pleno',
      middle: 'Pleno',
      senior: 'Senior',
      sr: 'Senior',
      lead: 'Lead',
      lider: 'Lead',
      tech_lead: 'Lead',
      staff: 'Staff',
      principal: 'Principal',
      manager: 'Manager',
      gerente: 'Manager',
      gestor: 'Manager',
    };

    const normalized = aliases[lower] ?? aliases[lower.replace(/[\s-]/g, '_')];
    if (!normalized) {
      throw new Error(`Nível de senioridade desconhecido: "${value}"`);
    }
    return normalized;
  }

  /**
   * Retorna o índice ordinal (0 = mais júnior).
   */
  ordinal(): number {
    return NIVEL_ORDINAL[this.value];
  }

  /**
   * Compara senioridade: positivo se este é mais sênior que o outro.
   */
  compareTo(other: NivelSenioridade): number {
    return this.ordinal() - other.ordinal();
  }

  /**
   * Verifica se é mais sênior que o outro nível.
   */
  isHigherThan(other: NivelSenioridade): boolean {
    return this.compareTo(other) > 0;
  }

  /**
   * Verifica se é igual.
   */
  equals(other: NivelSenioridade): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
