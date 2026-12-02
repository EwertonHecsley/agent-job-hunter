import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PgVagaRepository } from './pg-vaga-repository';
import { Vaga, VagaProps } from '../../domain/entities/vaga';

/**
 * Testes unitários de PgVagaRepository com mock do client Drizzle.
 *
 * Sprint 1 — Infrastructure: "Testes unitários dos repositórios (mock de client postgres)".
 */

function makeVagaProps(overrides: Partial<VagaProps> = {}): VagaProps {
  return {
    id: 'vaga-1',
    titulo: 'Dev Backend',
    empresa: 'Acme',
    descricao: 'Desc',
    local: 'São Paulo, SP',
    tipoContrato: 'CLT',
    senioridade: 'Senior',
    urlApply: 'https://example.com/apply',
    source: 'jsearch',
    dataPostagem: new Date('2024-01-01'),
    salaryRange: 'R$ 10.000',
    keywords: ['Node.js'],
    location: 'São Paulo, BR',
    ...overrides,
  };
}

// Mock de uma linha do banco (snake_case)
function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'vaga-1',
    titulo: 'Dev Backend',
    empresa: 'Acme',
    descricao: 'Desc',
    local: 'São Paulo, SP',
    tipo_contrato: 'CLT',
    senioridade: 'Senior',
    url_apply: 'https://example.com/apply',
    source: 'jsearch',
    data_postagem: new Date('2024-01-01'),
    salary_range: 'R$ 10.000',
    keywords: ['Node.js'],
    location: 'São Paulo, BR',
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

/**
 * Cria um mock de Database cujo builder encadeável resolve para um array de linhas.
 * Suporta select (from/where/limit/orderBy/offset) e insert (values/onConflictDoUpdate/returning).
 */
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
  // Torna o chain "thenable" para `await db.select()...`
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

describe('PgVagaRepository', () => {
  let dbMock: ReturnType<typeof makeDbMock>;

  beforeEach(() => {
    dbMock = makeDbMock([makeRow()]);
  });

  it('findById retorna Vaga de domínio quando encontra', async () => {
    const repo = new PgVagaRepository(dbMock as never);
    const vaga = await repo.findById('vaga-1');
    expect(vaga).toBeInstanceOf(Vaga);
    expect(vaga?.id).toBe('vaga-1');
    expect(dbMock.select).toHaveBeenCalled();
  });

  it('findById retorna null quando não encontra', async () => {
    const empty = makeDbMock([]);
    const repo = new PgVagaRepository(empty as never);
    const vaga = await repo.findById('missing');
    expect(vaga).toBeNull();
  });

  it('save faz insert com onConflictDoUpdate e retorna Vaga', async () => {
    const repo = new PgVagaRepository(dbMock as never);
    const vaga = Vaga.create(makeVagaProps());
    const saved = await repo.save(vaga);
    expect(saved).toBeInstanceOf(Vaga);
    expect(dbMock.insert).toHaveBeenCalled();
  });

  it('findAll retorna lista de Vagas', async () => {
    const repo = new PgVagaRepository(dbMock as never);
    const vagas = await repo.findAll({ limit: 10 });
    expect(vagas).toHaveLength(1);
    expect(vagas[0]).toBeInstanceOf(Vaga);
  });

  it('findByCriteria sem filtros retorna todas', async () => {
    const repo = new PgVagaRepository(dbMock as never);
    const vagas = await repo.findByCriteria({});
    expect(vagas).toHaveLength(1);
  });

  it('delete executa delete', async () => {
    const repo = new PgVagaRepository(dbMock as never);
    await repo.delete('vaga-1');
    expect(dbMock.delete).toHaveBeenCalled();
  });
});
