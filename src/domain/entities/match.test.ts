import { describe, it, expect } from 'vitest';
import { Match, MatchProps } from './match';

describe('Match (Entidade)', () => {
  const validProps: MatchProps = {
    id: 'match-1',
    vagaId: 'vaga-1',
    curriculoId: 'cv-1',
    score: 85,
    justificativa: 'Boa compatibilidade de stack.',
    gaps: ['Kubernetes'],
    skillsMatch: ['Node.js', 'TypeScript'],
    analisadoEm: new Date('2024-01-01'),
  };

  it('cria match válido', () => {
    const m = Match.create(validProps);
    expect(m.score).toBe(85);
    expect(m.skillsMatch).toEqual(['Node.js', 'TypeScript']);
  });

  it('rejeita score > 100', () => {
    expect(() => Match.create({ ...validProps, score: 101 })).toThrow();
  });

  it('rejeita score < 0', () => {
    expect(() => Match.create({ ...validProps, score: -1 })).toThrow();
  });

  it('rejeita score não inteiro', () => {
    expect(() => Match.create({ ...validProps, score: 85.5 })).toThrow();
  });

  it('rejeita justificativa vazia', () => {
    expect(() =>
      Match.create({ ...validProps, justificativa: '' })
    ).toThrow();
  });

  it('classificacao verde para score >= 80', () => {
    expect(Match.create({ ...validProps, score: 80 }).classificacao).toBe('verde');
    expect(Match.create({ ...validProps, score: 95 }).classificacao).toBe('verde');
  });

  it('classificacao amarelo para score 50-79', () => {
    expect(Match.create({ ...validProps, score: 50 }).classificacao).toBe('amarelo');
    expect(Match.create({ ...validProps, score: 79 }).classificacao).toBe('amarelo');
  });

  it('classificacao vermelho para score < 50', () => {
    expect(Match.create({ ...validProps, score: 49 }).classificacao).toBe('vermelho');
    expect(Match.create({ ...validProps, score: 0 }).classificacao).toBe('vermelho');
  });

  it('gaps são imutáveis (cópia defensiva)', () => {
    const m = Match.create(validProps);
    m.gaps.push('Hack');
    expect(m.gaps).toEqual(['Kubernetes']);
  });
});
