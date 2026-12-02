import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PgCurriculoRepository } from './pg-curriculo-repository';
import { Curriculo, CurriculoProps } from '../../domain/entities/curriculo';

/**
 * Testes unitários de PgCurriculoRepository com mock do client Drizzle.
 */

function makeCurriculoProps(overrides: Partial<CurriculoProps> = {}): CurriculoProps {
  return {
    id: 'cv-1',
    userId: 'user-1',
    nomeCompleto: 'Maria Souza',
    email: 'maria@example.com',
    telefone: '+55 11 98888-7777',
    resumoProfissional: 'Engenheira.',
    experiencias: [{ empresa: 'Acme', cargo: 'Dev', inicio: '2020-01' }],
    educacao: [],
    habilidades: ['TypeScript'],
    idiomas: [],
    formacaoAcademica: 'Bacharelado',
    ...overrides,
  };
}

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'cv-1',
    user_id: 'user-1',
    nome_completo: 'Maria Souza',
    email: 'maria@example.com',
    telefone: '+55 11 98888-7777',
    resumo_profissional: 'Engenheira.',
    experiencias: [{ empresa: 'Acme', cargo: 'Dev', inicio: '2020-01' }],
    educacao: [],
    habilidades: ['TypeScript'],
    idiomas: [],
    formacao_academica: 'Bacharelado',
    created_at: new Date(),
    updated_at: new Date(),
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

describe('PgCurriculoRepository', () => {
  let dbMock: ReturnType<typeof makeDbMock>;

  beforeEach(() => {
    dbMock = makeDbMock([makeRow()]);
  });

  it('findById retorna Curriculo de domínio', async () => {
    const repo = new PgCurriculoRepository(dbMock as never);
    const cv = await repo.findById('cv-1');
    expect(cv).toBeInstanceOf(Curriculo);
    expect(cv?.userId).toBe('user-1');
  });

  it('findById retorna null quando vazio', async () => {
    const repo = new PgCurriculoRepository(makeDbMock([]) as never);
    expect(await repo.findById('x')).toBeNull();
  });

  it('findByIdUser retorna Curriculo do usuário', async () => {
    const repo = new PgCurriculoRepository(dbMock as never);
    const cv = await repo.findByIdUser('user-1');
    expect(cv).toBeInstanceOf(Curriculo);
  });

  it('save faz upsert e retorna Curriculo', async () => {
    const repo = new PgCurriculoRepository(dbMock as never);
    const saved = await repo.save(Curriculo.create(makeCurriculoProps()));
    expect(saved).toBeInstanceOf(Curriculo);
    expect(dbMock.insert).toHaveBeenCalled();
  });

  it('existsByUserId true quando encontra', async () => {
    const repo = new PgCurriculoRepository(dbMock as never);
    expect(await repo.existsByUserId('user-1')).toBe(true);
  });

  it('existsByUserId false quando vazio', async () => {
    const repo = new PgCurriculoRepository(makeDbMock([]) as never);
    expect(await repo.existsByUserId('nope')).toBe(false);
  });

  it('delete executa delete', async () => {
    const repo = new PgCurriculoRepository(dbMock as never);
    await repo.delete('cv-1');
    expect(dbMock.delete).toHaveBeenCalled();
  });
});
