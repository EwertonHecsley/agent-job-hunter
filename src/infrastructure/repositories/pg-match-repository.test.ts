import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PgMatchRepository } from './pg-match-repository';
import { Match, MatchProps } from '../../domain/entities/match';

/**
 * Testes unitários de PgMatchRepository com mock do client Drizzle.
 */

function makeMatchProps(overrides: Partial<MatchProps> = {}): MatchProps {
  return {
    id: 'match-1',
    vagaId: 'vaga-1',
    curriculoId: 'cv-1',
    score: 85,
    justificativa: 'Boa compatibilidade.',
    gaps: ['Kubernetes'],
    skillsMatch: ['Node.js'],
    analisadoEm: new Date('2024-01-01'),
    ...overrides,
  };
}

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'match-1',
    vaga_id: 'vaga-1',
    curriculo_id: 'cv-1',
    score: 85,
    justificativa: 'Boa compatibilidade.',
    gaps: ['Kubernetes'],
    skills_match: ['Node.js'],
    analisado_em: new Date('2024-01-01'),
    created_at: new Date(),
    ...overrides,
  };
}

function makeDbMock(rows: unknown[]) {
  const chain: Record<string, unknown> = {};
  chain.from = vi.fn().mockReturnValue(chain);
  chain.where = vi.fn().mockReturnValue(chain);
  chain.orderBy = vi.fn().mockReturnValue(chain);
  chain.limit = vi.fn().mockReturnValue(chain);
  chain.offset = vi.fn().mockReturnValue(chain);
  chain.values = vi.fn().mockReturnValue(chain);
  chain.onConflictDoUpdate = vi.fn().mockReturnValue(chain);
  chain.returning = vi.fn().mockResolvedValue(rows);
  chain.then = (resolve: (v: unknown) => unknown) =>
    Promise.resolve(rows).then(resolve);

  return {
    select: vi.fn().mockReturnValue(chain),
    insert: vi.fn().mockReturnValue(chain),
    update: vi.fn().mockReturnValue(chain),
    delete: vi.fn().mockReturnValue(chain),
    _chain: chain,
  };
}

describe('PgMatchRepository', () => {
  let dbMock: ReturnType<typeof makeDbMock>;

  beforeEach(() => {
    dbMock = makeDbMock([makeRow()]);
  });

  it('findByVagaId retorna Match de domínio', async () => {
    const repo = new PgMatchRepository(dbMock as never);
    const m = await repo.findByVagaId('vaga-1');
    expect(m).toBeInstanceOf(Match);
    expect(m?.score).toBe(85);
  });

  it('findByVagaId retorna null quando vazio', async () => {
    const repo = new PgMatchRepository(makeDbMock([]) as never);
    expect(await repo.findByVagaId('x')).toBeNull();
  });

  it('findByCurriculoId retorna lista', async () => {
    const repo = new PgMatchRepository(dbMock as never);
    const list = await repo.findByCurriculoId('cv-1');
    expect(list).toHaveLength(1);
    expect(list[0]).toBeInstanceOf(Match);
  });

  it('findByVagaAndCurriculo retorna Match', async () => {
    const repo = new PgMatchRepository(dbMock as never);
    const m = await repo.findByVagaAndCurriculo('vaga-1', 'cv-1');
    expect(m).toBeInstanceOf(Match);
  });

  it('save faz upsert e retorna Match', async () => {
    const repo = new PgMatchRepository(dbMock as never);
    const saved = await repo.save(Match.create(makeMatchProps()));
    expect(saved).toBeInstanceOf(Match);
    expect(dbMock.insert).toHaveBeenCalled();
  });

  it('findByCurriculoIdOrderedByScore retorna ordenado', async () => {
    const rows = [makeRow({ score: 90 }), makeRow({ id: 'match-2', score: 60 })];
    const repo = new PgMatchRepository(makeDbMock(rows) as never);
    const list = await repo.findByCurriculoIdOrderedByScore('cv-1');
    expect(list).toHaveLength(2);
    expect(list[0].score).toBe(90);
  });

  it('delete executa delete', async () => {
    const repo = new PgMatchRepository(dbMock as never);
    await repo.delete('match-1');
    expect(dbMock.delete).toHaveBeenCalled();
  });
});
