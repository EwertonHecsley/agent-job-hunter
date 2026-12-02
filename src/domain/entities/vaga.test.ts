import { describe, it, expect } from 'vitest';
import { Vaga, VagaProps } from './vaga';

describe('Vaga (Entidade)', () => {
  const validProps: VagaProps = {
    id: 'vaga-1',
    titulo: 'Dev Backend',
    empresa: 'Acme',
    descricao: 'Vaga para dev backend.',
    local: 'São Paulo, SP',
    tipoContrato: 'CLT',
    senioridade: 'Senior',
    urlApply: 'https://example.com/apply',
    source: 'jsearch',
    dataPostagem: new Date('2024-01-01'),
    salaryRange: 'R$ 10.000',
    keywords: ['Node.js', 'TypeScript'],
    location: 'São Paulo, BR',
  };

  it('cria vaga válida', () => {
    const vaga = Vaga.create(validProps);
    expect(vaga.id).toBe('vaga-1');
    expect(vaga.titulo).toBe('Dev Backend');
    expect(vaga.keywords).toEqual(['Node.js', 'TypeScript']);
  });

  it('rejeita id vazio', () => {
    expect(() => Vaga.create({ ...validProps, id: '' })).toThrow();
  });

  it('rejeita título vazio', () => {
    expect(() => Vaga.create({ ...validProps, titulo: '' })).toThrow();
  });

  it('rejeita URL inválida', () => {
    expect(() =>
      Vaga.create({ ...validProps, urlApply: 'not-a-url' })
    ).toThrow();
  });

  it('rejeita senioridade inválida', () => {
    expect(() =>
      Vaga.create({ ...validProps, senioridade: 'Overlord' })
    ).toThrow();
  });

  it('expõe senioridade como Value Object', () => {
    const vaga = Vaga.create(validProps);
    expect(vaga.senioridadeVO.value).toBe('Senior');
  });

  it('keywords são imutáveis (cópia defensiva)', () => {
    const vaga = Vaga.create(validProps);
    const kw = vaga.keywords;
    kw.push('Hack');
    expect(vaga.keywords).toEqual(['Node.js', 'TypeScript']);
  });

  it('toPlain serializa corretamente', () => {
    const vaga = Vaga.create(validProps);
    const plain = vaga.toPlain();
    expect(plain).toMatchObject({
      id: 'vaga-1',
      titulo: 'Dev Backend',
      senioridade: 'Senior',
    });
  });
});
