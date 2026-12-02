import { describe, it, expect } from 'vitest';
import {
  inferSenioridade,
  formatSalaryRange,
  formatLocation,
  extractKeywords,
  parsePostedDate,
  mapJSearchJobToVaga,
} from './jsearch-mapper';
import type { JSearchJob } from './jsearch-schemas';

/**
 * Sprint 2 — Mapper JSearchJob (contrato real) → Vaga.
 */
const baseJob: JSearchJob = {
  job_id: 'job-1',
  job_title: 'Desenvolvedor Backend Sênior',
  employer_name: 'Acme',
  job_description: 'Node.js e TypeScript',
  job_apply_link: 'https://example.com/apply',
  job_publisher: 'LinkedIn',
  job_employment_type: 'Full-time',
  job_employment_types: ['FULLTIME'],
  job_location: 'São Paulo, SP',
  job_city: 'São Paulo',
  job_state: 'SP',
  job_country: 'BR',
  job_posted_at_timestamp: 1_700_000_000,
  job_min_salary: 12000,
  job_max_salary: 18000,
  job_salary_currency: 'BRL',
  job_salary_period: 'MONTH',
  job_highlights: {
    Qualifications: ['Node.js', 'TypeScript; PostgreSQL'],
  },
};

describe('inferSenioridade', () => {
  it.each([
    ['Estágio em TI', 'Junior'],
    ['Desenvolvedor Júnior', 'Junior'],
    ['Dev Pleno', 'Pleno'],
    ['Sênior Backend', 'Senior'],
    ['Senior Engineer', 'Senior'],
    ['Tech Lead', 'Lead'],
    ['Staff Engineer', 'Staff'],
    ['Principal Engineer', 'Principal'],
    ['Engineering Manager', 'Manager'],
    ['Desenvolvedor', 'Pleno'],
  ])('infere %s → %s', (texto, esperado) => {
    expect(inferSenioridade(texto)).toBe(esperado);
  });
});

describe('formatSalaryRange', () => {
  it('prioriza job_salary_string quando presente', () => {
    expect(formatSalaryRange({ ...baseJob, job_salary_string: '$135K-YEAR' })).toBe('$135K-YEAR');
  });

  it('formata min-max com moeda e período', () => {
    const s = formatSalaryRange(baseJob);
    expect(s).toContain('BRL');
    expect(s).toContain('-');
    expect(s).toMatch(/\/month/);
  });

  it('formata apenas um valor disponível', () => {
    const s = formatSalaryRange({ ...baseJob, job_max_salary: undefined });
    expect(s).toContain('BRL');
    expect(s).not.toContain('-');
  });

  it('retorna undefined sem salários', () => {
    expect(
      formatSalaryRange({ ...baseJob, job_min_salary: undefined, job_max_salary: undefined })
    ).toBeUndefined();
  });
});

describe('formatLocation', () => {
  it('prioriza job_location (texto pronto)', () => {
    expect(formatLocation(baseJob)).toBe('São Paulo, SP');
  });

  it('monta a partir de cidade/estado/país quando não há job_location', () => {
    expect(formatLocation({ ...baseJob, job_location: undefined })).toBe('São Paulo, SP, BR');
  });

  it('prioriza "Remoto" quando remoto', () => {
    expect(formatLocation({ ...baseJob, job_is_remote: true })).toBe('Remoto');
  });

  it('fallback quando vazio', () => {
    expect(
      formatLocation({
        job_id: 'x',
        job_title: 'x',
        job_location: undefined,
        job_city: undefined,
        job_state: undefined,
        job_country: undefined,
      })
    ).toBe('Não informado');
  });
});

describe('extractKeywords', () => {
  it('extrai, divide e deduplica keywords', () => {
    const kws = extractKeywords({
      ...baseJob,
      job_highlights: { Qualifications: ['Node.js', 'Node.js', 'TypeScript; React'] },
    });
    expect(kws).toContain('Node.js');
    expect(kws).toContain('TypeScript');
    expect(kws).toContain('React');
    expect(kws.filter((k) => k.toLowerCase() === 'node.js')).toHaveLength(1);
  });

  it('retorna [] sem highlights', () => {
    expect(extractKeywords({ job_id: 'x', job_title: 'x' })).toEqual([]);
  });
});

describe('parsePostedDate', () => {
  it('usa datetime_utc quando presente', () => {
    const d = parsePostedDate({
      ...baseJob,
      job_posted_at_datetime_utc: '2024-01-15T10:00:00Z',
    });
    expect(d.toISOString()).toBe('2024-01-15T10:00:00.000Z');
  });

  it('cai para timestamp (segundos)', () => {
    const d = parsePostedDate({ ...baseJob, job_posted_at_datetime_utc: undefined });
    expect(d.getTime()).toBe(1_700_000_000 * 1000);
  });
});

describe('mapJSearchJobToVaga', () => {
  it('mapeia todos os campos para a entidade Vaga', () => {
    const vaga = mapJSearchJobToVaga(baseJob);
    expect(vaga.id).toBe('job-1');
    expect(vaga.titulo).toBe('Desenvolvedor Backend Sênior');
    expect(vaga.empresa).toBe('Acme');
    expect(vaga.senioridade).toBe('Senior');
    expect(vaga.source).toBe('linkedin');
    expect(vaga.urlApply).toBe('https://example.com/apply');
    expect(vaga.location).toBe('São Paulo, SP');
    expect(vaga.salaryRange).toBeDefined();
  });

  it('usa defaults seguros para campos ausentes', () => {
    const vaga = mapJSearchJobToVaga({
      job_id: 'job-2',
      job_title: 'Dev',
      job_apply_link: 'https://example.com/apply',
    });
    expect(vaga.empresa).toBe('Empresa não informada');
    expect(vaga.descricao).toBe('Descrição não disponível');
    expect(vaga.tipoContrato).toBe('Não informado');
    expect(vaga.source).toBe('jsearch');
  });

  it('cai para o site da empresa quando não há link de apply', () => {
    const vaga = mapJSearchJobToVaga({
      job_id: 'job-3',
      job_title: 'Dev',
      employer_website: 'https://acme.com/careers',
    });
    expect(vaga.urlApply).toBe('https://acme.com/careers');
  });

  it('lança quando não há link de apply nem site (vaga descartável)', () => {
    expect(() => mapJSearchJobToVaga({ job_id: 'job-4', job_title: 'Dev' })).toThrow();
  });

  it('infere senioridade a partir do título', () => {
    const vaga = mapJSearchJobToVaga({
      job_id: 'j',
      job_title: 'Estágio em Dados',
      job_apply_link: 'https://example.com/apply',
    });
    expect(vaga.senioridade).toBe('Junior');
  });
});
