import { describe, it, expect } from 'vitest';
import { Curriculo, CurriculoProps } from './curriculo';

describe('Curriculo (Entidade)', () => {
  const validProps: CurriculoProps = {
    id: 'cv-1',
    userId: 'user-1',
    nomeCompleto: 'Maria Souza',
    email: 'maria@example.com',
    telefone: '+55 11 98888-7777',
    resumoProfissional: 'Engenheira de software.',
    experiencias: [
      { empresa: 'Acme', cargo: 'Dev', inicio: '2020-01', fim: '2023-01' },
    ],
    educacao: [
      { instituicao: 'USP', curso: 'Computação', grau: 'Bacharelado' },
    ],
    habilidades: ['TypeScript', 'Node.js'],
    idiomas: [{ idioma: 'Português', nivel: 'Nativo' }],
    formacaoAcademica: 'Bacharelado em Computação',
  };

  it('cria currículo válido', () => {
    const cv = Curriculo.create(validProps);
    expect(cv.nomeCompleto).toBe('Maria Souza');
    expect(cv.habilidades).toEqual(['TypeScript', 'Node.js']);
  });

  it('rejeita email inválido', () => {
    expect(() =>
      Curriculo.create({ ...validProps, email: 'invalido' })
    ).toThrow();
  });

  it('rejeita nome vazio', () => {
    expect(() =>
      Curriculo.create({ ...validProps, nomeCompleto: '' })
    ).toThrow();
  });

  it('isReadyForMatching true com nome, habilidades e experiências', () => {
    expect(Curriculo.create(validProps).isReadyForMatching()).toBe(true);
  });

  it('isReadyForMatching false sem habilidades', () => {
    const cv = Curriculo.create({ ...validProps, habilidades: [] });
    expect(cv.isReadyForMatching()).toBe(false);
  });

  it('isReadyForMatching false sem experiências', () => {
    const cv = Curriculo.create({ ...validProps, experiencias: [] });
    expect(cv.isReadyForMatching()).toBe(false);
  });

  it('habilidades são imutáveis (cópia defensiva)', () => {
    const cv = Curriculo.create(validProps);
    cv.habilidades.push('Hack');
    expect(cv.habilidades).toEqual(['TypeScript', 'Node.js']);
  });

  it('toPlain serializa corretamente', () => {
    const cv = Curriculo.create(validProps);
    expect(cv.toPlain()).toMatchObject({
      id: 'cv-1',
      userId: 'user-1',
      nomeCompleto: 'Maria Souza',
    });
  });
});
