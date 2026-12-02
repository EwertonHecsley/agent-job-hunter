import { describe, it, expect } from 'vitest';
import {
  buildJSearchParams,
  mapDaysToDatePosted,
  mapExperienceToRequirements,
  buildQuery,
  isValidChannel,
} from './jsearch-filters';

/**
 * Sprint 2 — "Filtros Suportados" mapeados para o contrato REAL da JSearch
 * (GET /jsearch/search-v2).
 */
describe('jsearch-filters', () => {
  describe('mapDaysToDatePosted', () => {
    it('mapeia janelas de dias para a granularidade da JSearch', () => {
      expect(mapDaysToDatePosted(undefined)).toBe('all');
      expect(mapDaysToDatePosted(1)).toBe('today');
      expect(mapDaysToDatePosted(3)).toBe('3days');
      expect(mapDaysToDatePosted(7)).toBe('week');
      expect(mapDaysToDatePosted(30)).toBe('month');
      expect(mapDaysToDatePosted(365)).toBe('all');
    });
  });

  describe('mapExperienceToRequirements', () => {
    it('mapeia senioridade para job_requirements', () => {
      expect(mapExperienceToRequirements('junior')).toBe('under_3_years_experience');
      expect(mapExperienceToRequirements('Júnior')).toBe('under_3_years_experience');
      expect(mapExperienceToRequirements('senior')).toBe('more_than_3_years_experience');
      expect(mapExperienceToRequirements('pleno')).toBe('more_than_3_years_experience');
    });

    it('não inventa filtro para níveis não mapeáveis', () => {
      expect(mapExperienceToRequirements('qualquer')).toBeUndefined();
      expect(mapExperienceToRequirements(undefined)).toBeUndefined();
    });
  });

  describe('buildQuery', () => {
    it('embute empresa e local na string de busca', () => {
      expect(buildQuery('dev backend')).toBe('dev backend');
      expect(buildQuery('dev', 'São Paulo')).toBe('dev in São Paulo');
      expect(buildQuery('dev', 'SP', 'Acme')).toBe('dev at Acme in SP');
    });
  });

  describe('isValidChannel', () => {
    it('aceita canais suportados (case-insensitive)', () => {
      expect(isValidChannel('linkedin')).toBe(true);
      expect(isValidChannel('Indeed')).toBe(true);
      expect(isValidChannel('monster')).toBe(false);
      expect(isValidChannel(undefined)).toBe(false);
    });
  });

  describe('buildJSearchParams', () => {
    it('inclui apenas a query quando não há filtros', () => {
      expect(buildJSearchParams({ query: 'dev' })).toEqual({ query: 'dev' });
    });

    it('mapeia os filtros reais para snake_case e compõe a query', () => {
      const params = buildJSearchParams({
        query: 'dev backend',
        location: 'São Paulo',
        companyName: 'Acme',
        remote: true,
        datePosted: 'week',
        country: 'BR',
        language: 'pt',
        jobRequirements: 'more_than_3_years_experience',
        employmentTypes: 'FULLTIME',
        radius: 30,
        numPages: 2,
        cursor: 'abc',
      });

      expect(params).toEqual({
        query: 'dev backend at Acme in São Paulo',
        country: 'br',
        language: 'pt',
        date_posted: 'week',
        work_from_home: 'true',
        job_requirements: 'more_than_3_years_experience',
        employment_types: 'FULLTIME',
        radius: '30',
        num_pages: '2',
        cursor: 'abc',
      });
    });

    it('ignora date_posted=all e campos vazios', () => {
      const params = buildJSearchParams({
        query: 'dev',
        datePosted: 'all',
        country: '   ',
        language: '',
        cursor: '  ',
      });
      expect(params).toEqual({ query: 'dev' });
    });
  });
});
