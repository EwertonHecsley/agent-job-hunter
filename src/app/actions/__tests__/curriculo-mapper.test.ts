import { describe, it, expect } from 'vitest';
import {
  formDataToCurriculoProps,
  curriculoToFormData,
  type CurriculoFormData,
} from '../curriculo-mapper';

/**
 * Testes do mapeamento entre o formulário (snake_case) e o domínio (camelCase).
 * Sprint 5 — Perfil do Usuário / Currículo.
 */

const formData: CurriculoFormData = {
  nome_completo: 'João Silva',
  email: 'joao@example.com',
  telefone: '(11) 99999-9999',
  resumo_profissional: 'Dev Full Stack com 5 anos de experiência',
  experiencias: [
    {
      titulo: 'Desenvolvedor Senior',
      empresa: 'Tech Solutions',
      data_inicio: '2022-01-01',
      data_fim: '2024-06-01',
      descricao: 'Liderança técnica',
    },
    {
      titulo: 'Desenvolvedor Pleno',
      empresa: 'Startup XYZ',
      data_inicio: '2020-01-01',
      data_fim: '',
      descricao: '',
    },
  ],
  educacao: [
    {
      curso: 'Ciência da Computação',
      instituicao: 'Universidade Federal',
      ano_conclusao: '2020',
      tipo: 'graduacao',
    },
  ],
  habilidades: ['React', 'TypeScript', 'Node.js'],
  idiomas: [
    { idioma: 'Inglês', fluencia: 'Fluente' },
    { idioma: 'Espanhol', fluencia: 'Intermediário' },
  ],
};

describe('formDataToCurriculoProps', () => {
  it('mapeia os campos pessoais para camelCase', () => {
    const props = formDataToCurriculoProps(formData);

    expect(props.nomeCompleto).toBe('João Silva');
    expect(props.email).toBe('joao@example.com');
    expect(props.telefone).toBe('(11) 99999-9999');
    expect(props.resumoProfissional).toBe('Dev Full Stack com 5 anos de experiência');
  });

  it('mapeia experiências (titulo→cargo, data_inicio→inicio)', () => {
    const props = formDataToCurriculoProps(formData);

    expect(props.experiencias).toHaveLength(2);
    expect(props.experiencias![0]).toEqual({
      empresa: 'Tech Solutions',
      cargo: 'Desenvolvedor Senior',
      inicio: '2022-01-01',
      fim: '2024-06-01',
      descricao: 'Liderança técnica',
    });
  });

  it('converte data_fim/descricao vazias em undefined', () => {
    const props = formDataToCurriculoProps(formData);

    expect(props.experiencias![1].fim).toBeUndefined();
    expect(props.experiencias![1].descricao).toBeUndefined();
  });

  it('mapeia educação e usa grau padrão quando tipo ausente', () => {
    const props = formDataToCurriculoProps(formData);

    expect(props.educacao).toHaveLength(1);
    expect(props.educacao![0]).toEqual({
      instituicao: 'Universidade Federal',
      curso: 'Ciência da Computação',
      grau: 'graduacao',
      fim: '2020',
    });
  });

  it('usa "graduacao" como grau padrão quando tipo não informado', () => {
    const props = formDataToCurriculoProps({
      ...formData,
      educacao: [{ curso: 'X', instituicao: 'Y', ano_conclusao: '2021' }],
    });

    expect(props.educacao![0].grau).toBe('graduacao');
  });

  it('mapeia habilidades e idiomas (fluencia→nivel)', () => {
    const props = formDataToCurriculoProps(formData);

    expect(props.habilidades).toEqual(['React', 'TypeScript', 'Node.js']);
    expect(props.idiomas).toEqual([
      { idioma: 'Inglês', nivel: 'Fluente' },
      { idioma: 'Espanhol', nivel: 'Intermediário' },
    ]);
  });
});

describe('curriculoToFormData', () => {
  const curriculo = {
    id: 'c1',
    nomeCompleto: 'Maria Souza',
    email: 'maria@example.com',
    telefone: '11988887777',
    resumoProfissional: 'Engenheira de Software',
    experiencias: [
      {
        empresa: 'Big Corp',
        cargo: 'Staff Engineer',
        inicio: '2021-03-01',
        fim: '2023-12-01',
        descricao: 'Arquitetura de sistemas',
      },
    ],
    educacao: [{ instituicao: 'USP', curso: 'Engenharia', grau: 'mestrado', fim: '2019' }],
    habilidades: ['Go', 'Kubernetes'],
    idiomas: [{ idioma: 'Inglês', nivel: 'Avançado' }],
  };

  it('mapeia campos para snake_case', () => {
    const form = curriculoToFormData(curriculo);

    expect(form.id).toBe('c1');
    expect(form.nome_completo).toBe('Maria Souza');
    expect(form.email).toBe('maria@example.com');
    expect(form.telefone).toBe('11988887777');
    expect(form.resumo_profissional).toBe('Engenheira de Software');
  });

  it('mapeia experiências para o shape do formulário', () => {
    const form = curriculoToFormData(curriculo);

    expect(form.experiencias[0]).toEqual({
      titulo: 'Staff Engineer',
      empresa: 'Big Corp',
      data_inicio: '2021-03-01',
      data_fim: '2023-12-01',
      descricao: 'Arquitetura de sistemas',
    });
  });

  it('mapeia educação e idiomas', () => {
    const form = curriculoToFormData(curriculo);

    expect(form.educacao[0]).toEqual({
      curso: 'Engenharia',
      instituicao: 'USP',
      ano_conclusao: '2019',
      tipo: 'mestrado',
    });
    expect(form.idiomas[0]).toEqual({ idioma: 'Inglês', fluencia: 'Avançado' });
  });

  it('usa strings vazias para campos opcionais ausentes', () => {
    const form = curriculoToFormData({
      ...curriculo,
      telefone: undefined,
      resumoProfissional: undefined,
      experiencias: [
        { empresa: 'E', cargo: 'C', inicio: '2020-01-01' },
      ],
      educacao: [{ instituicao: 'I', curso: 'C', grau: 'graduacao' }],
    });

    expect(form.telefone).toBe('');
    expect(form.resumo_profissional).toBe('');
    expect(form.experiencias[0].data_fim).toBe('');
    expect(form.experiencias[0].descricao).toBe('');
    expect(form.educacao[0].ano_conclusao).toBe('');
  });

  it('faz round-trip form → props → form preservando os dados essenciais', () => {
    const props = formDataToCurriculoProps(formData);
    const form = curriculoToFormData({
      id: 'generated',
      nomeCompleto: props.nomeCompleto!,
      email: props.email!,
      telefone: props.telefone,
      resumoProfissional: props.resumoProfissional,
      experiencias: props.experiencias!,
      educacao: props.educacao!.map((e) => ({
        instituicao: e.instituicao,
        curso: e.curso,
        grau: e.grau,
        fim: e.fim,
      })),
      habilidades: props.habilidades!,
      idiomas: props.idiomas!,
    });

    expect(form.nome_completo).toBe(formData.nome_completo);
    expect(form.habilidades).toEqual(formData.habilidades);
    expect(form.experiencias[0].titulo).toBe(formData.experiencias[0].titulo);
    expect(form.idiomas[0].fluencia).toBe(formData.idiomas[0].fluencia);
  });
});
