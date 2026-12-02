import { describe, it, expect } from 'vitest';
import {
  NivelSenioridade,
  NIVEL_SENIORIDADE_VALUES,
} from './nivel-senioridade';

describe('NivelSenioridade (Value Object)', () => {
  describe('create', () => {
    it('cria um nível válido', () => {
      const nivel = NivelSenioridade.create('Senior');
      expect(nivel.value).toBe('Senior');
      expect(nivel.toString()).toBe('Senior');
    });

    it('rejeita nível inválido', () => {
      expect(() => NivelSenioridade.create('Super-Senior')).toThrow();
    });

    it('aceita todos os níveis do enum', () => {
      for (const v of NIVEL_SENIORIDADE_VALUES) {
        expect(NivelSenioridade.create(v).value).toBe(v);
      }
    });
  });

  describe('normalize', () => {
    it.each([
      ['sênior', 'Senior'],
      ['SENIOR', 'Senior'],
      ['jr', 'Junior'],
      ['Pleno', 'Pleno'],
      ['tech lead', 'Lead'],
      ['gerente', 'Manager'],
      ['staff', 'Staff'],
    ])('normaliza "%s" para "%s"', (input, expected) => {
      expect(NivelSenioridade.normalize(input)).toBe(expected);
    });

    it('lança para valor desconhecido', () => {
      expect(() => NivelSenioridade.normalize('astronauta')).toThrow();
    });
  });

  describe('safeParse', () => {
    it('retorna instância para valor válido', () => {
      const n = NivelSenioridade.safeParse('pleno');
      expect(n).not.toBeNull();
      expect(n?.value).toBe('Pleno');
    });

    it('retorna null para valor inválido', () => {
      expect(NivelSenioridade.safeParse('xyz')).toBeNull();
    });
  });

  describe('comparação ordinal', () => {
    it('ordinal cresce com senioridade', () => {
      expect(NivelSenioridade.create('Junior').ordinal()).toBe(0);
      expect(NivelSenioridade.create('Manager').ordinal()).toBe(6);
    });

    it('isHigherThan compara corretamente', () => {
      const senior = NivelSenioridade.create('Senior');
      const pleno = NivelSenioridade.create('Pleno');
      expect(senior.isHigherThan(pleno)).toBe(true);
      expect(pleno.isHigherThan(senior)).toBe(false);
    });

    it('compareTo retorna 0 para iguais', () => {
      const a = NivelSenioridade.create('Lead');
      const b = NivelSenioridade.create('Lead');
      expect(a.compareTo(b)).toBe(0);
      expect(a.equals(b)).toBe(true);
    });
  });
});
