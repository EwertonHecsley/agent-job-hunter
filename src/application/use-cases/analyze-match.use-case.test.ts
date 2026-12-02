import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Vaga } from '../../domain/entities/vaga';
import { Curriculo } from '../../domain/entities/curriculo';
import { Match } from '../../domain/entities/match';
import { AnalyzeMatchUseCase } from './analyze-match.use-case';
import { IMatchRepository } from '../../domain/repositories/imatch-repository';

/**
 * Testes para AnalyzeMatchUseCase - Caso de uso para análise de matching IA.
 *
 * Sprint 4 - Fase de implementação completa
 */

describe('AnalyzeMatchUseCase', () => {
  let useCase: AnalyzeMatchUseCase;
  let mockMatchRepository: MockMatchRepository;

  class MockMatchRepository implements IMatchRepository {
    private findByVagaAndCurriculoFn: ((vagaId: string, curriculoId: string) => Promise<Match | null>) | null = null;
    private saveFn: ((match: Match) => Promise<Match>) | null = null;

    setFindByVagaAndCurriculo(fn: (vagaId: string, curriculoId: string) => Promise<Match | null>) {
      this.findByVagaAndCurriculoFn = fn;
    }

    setSave(fn: (match: Match) => Promise<Match>) {
      this.saveFn = fn;
    }

    async findByVagaAndCurriculo(vagaId: string, curriculoId: string): Promise<Match | null> {
      return this.findByVagaAndCurriculoFn ? await this.findByVagaAndCurriculoFn(vagaId, curriculoId) : null;
    }

    async save(match: Match): Promise<Match> {
      return this.saveFn ? await this.saveFn(match) : match;
    }

    async findByVagaId(vagaId: string): Promise<Match | null> {
      return null;
    }

    async findByCurriculoId(curriculoId: string): Promise<Match[]> {
      return [];
    }

    async delete(id: string): Promise<void> {}

    async findByCurriculoIdOrderedByScore(curriculoId: string): Promise<Match[]> {
      return [];
    }
  }

  const mockCurriculo = Curriculo.create({
    id: 'c1',
    userId: 'u1',
    nomeCompleto: 'Test User',
    email: 'test@example.com',
    habilidades: ['React', 'TypeScript', 'Node.js'],
    experiencias: [
      {
        empresa: 'Tech Corp',
        cargo: 'Developer',
        inicio: '2020',
        fim: '2022',
      },
    ],
  });

  const mockVagas: Vaga[] = [
    Vaga.create({
      id: 'v1',
      titulo: 'Senior React Developer',
      empresa: 'Tech Corp',
      descricao: 'Looking for React developer with TypeScript experience',
      local: 'Remote',
      tipoContrato: 'FULLTIME',
      senioridade: 'Senior',
      urlApply: 'https://example.com/apply/v1',
      source: 'jsearch',
      dataPostagem: new Date('2024-01-15'),
      salaryRange: '$5,000-$8,000',
      keywords: ['React', 'TypeScript', 'JavaScript'],
      location: 'Remote',
    }),
    Vaga.create({
      id: 'v2',
      titulo: 'Junior Python Developer',
      empresa: 'Startup XYZ',
      descricao: 'Python developer for backend services',
      local: 'São Paulo, SP',
      tipoContrato: 'PJ',
      senioridade: 'Junior',
      urlApply: 'https://example.com/apply/v2',
      source: 'jsearch',
      dataPostagem: new Date('2024-01-16'),
      salaryRange: '$3,000-$4,000',
      keywords: ['Python', 'Django', 'FastAPI'],
      location: 'São Paulo, SP',
    }),
    Vaga.create({
      id: 'v3',
      titulo: 'Full Stack Engineer',
      empresa: 'Digital Agency',
      descricao: 'Full stack development with React and Node.js',
      local: 'Remote',
      tipoContrato: 'FULLTIME',
      senioridade: 'Pleno',
      urlApply: 'https://example.com/apply/v3',
      source: 'indeed',
      dataPostagem: new Date('2024-01-17'),
      salaryRange: '$4,500-$6,000',
      keywords: ['React', 'TypeScript', 'Node.js', 'Next.js'],
      location: 'Remote',
    }),
  ];

  beforeEach(() => {
    mockMatchRepository = new MockMatchRepository();
    useCase = new AnalyzeMatchUseCase(mockMatchRepository);
  });

  describe('execute — happy path', () => {
    it('deve analisar vagas e retornar matches ordenados por score', async () => {
      const analyzeSpy = vi.spyOn(useCase as any, 'analyzeVaga');

      analyzeSpy.mockResolvedValueOnce({
        ok: true,
        score: 80,
        justificativa: 'Excelente match',
        gaps: ['AWS'],
        skillsMatch: ['React', 'TypeScript'],
      });

      analyzeSpy.mockResolvedValueOnce({
        ok: true,
        score: 60,
        justificativa: 'Match regular',
        gaps: [],
        skillsMatch: ['Python'],
      });

      analyzeSpy.mockResolvedValueOnce({
        ok: true,
        score: 40,
        justificativa: 'Match baixo',
        gaps: ['React', 'TypeScript'],
        skillsMatch: [],
      });

      const result = await useCase.execute({
        vagas: mockVagas.map(v => v.toPlain()),
        curriculo: mockCurriculo.toPlain(),
      });

      expect(result.totalAnalisado).toBe(3);
      expect(result.totalComMatch).toBe(2);
      expect(result.totalSemMatch).toBe(1);
      expect(result.matches).toHaveLength(3);
      expect(result.matches[0].score).toBe(80);
      expect(result.matches[1].score).toBe(60);
      expect(result.matches[2].score).toBe(40);
    });

    it('deve usar cache quando match existente', async () => {
      const cachedMatch = Match.create({
        id: 'm1',
        vagaId: 'v1',
        curriculoId: 'c1',
        score: 85,
        justificativa: 'Match já cacheado',
        gaps: [],
        skillsMatch: ['React'],
      });

      const analyzeSpy = vi.spyOn(useCase as any, 'analyzeVaga');

      mockMatchRepository.setFindByVagaAndCurriculo(async () => cachedMatch);

      const result = await useCase.execute({
        vagas: mockVagas.map(v => v.toPlain()),
        curriculo: mockCurriculo.toPlain(),
      });

      expect(result.matches).toHaveLength(3);
      expect(analyzeSpy).toHaveBeenCalledTimes(0);
    });
  });

  describe('selectTopRelevantVagas', () => {
    it('deve selecionar top 20 vagas por overlap de keywords', () => {
      const selected = (useCase as any).selectTopRelevantVagas(
        mockVagas.map(v => v.toPlain()),
        mockCurriculo.toPlain()
      );

      expect(selected.length).toBeLessThanOrEqual(20);
    });
  });

  describe('input validation', () => {
    it('deve validar: vagas não vazio', async () => {
      await expect(
        useCase.execute({
          vagas: [],
          curriculo: mockCurriculo.toPlain(),
        })
      ).rejects.toThrow();
    });

    it('deve validar: vagas limite máximo (50)', async () => {
      const manyVagas = Array.from({ length: 51 }, (_, i) => ({
        ...mockVagas[0].toPlain(),
        id: `v${i}`,
      }));

      await expect(
        useCase.execute({
          vagas: manyVagas,
          curriculo: mockCurriculo.toPlain(),
        })
      ).rejects.toThrow();
    });
  });
});
