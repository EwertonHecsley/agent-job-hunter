import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CurriculoService, parseCurriculoText } from './curriculo.service';
import { ICurriculoRepository } from '../../domain/repositories/icurriculo-repository';
import { Curriculo, CurriculoProps } from '../../domain/entities/curriculo';

/**
 * Sprint 3 — CurriculoService: load, save (upsert + validação), parse de PDF/texto.
 */

function makeProps(overrides: Partial<CurriculoProps> = {}): CurriculoProps {
  return {
    id: 'cv-1',
    userId: 'user-1',
    nomeCompleto: 'Maria Souza',
    email: 'maria@example.com',
    experiencias: [{ empresa: 'Acme', cargo: 'Dev', inicio: '2020-01' }],
    educacao: [],
    habilidades: ['TypeScript', 'Node.js'],
    idiomas: [],
    ...overrides,
  };
}

function makeRepo(overrides: Partial<ICurriculoRepository> = {}) {
  const repo: ICurriculoRepository = {
    findById: vi.fn(),
    findByIdUser: vi.fn().mockResolvedValue(null),
    save: vi.fn(async (c: Curriculo) => c),
    delete: vi.fn(),
    existsByUserId: vi.fn(),
    ...overrides,
  };
  return repo;
}

describe('CurriculoService.loadCurriculo', () => {
  it('retorna o currículo do usuário', async () => {
    const existing = Curriculo.create(makeProps());
    const repo = makeRepo({ findByIdUser: vi.fn().mockResolvedValue(existing) });
    const svc = new CurriculoService(repo);

    const cv = await svc.loadCurriculo('user-1');
    expect(cv).toBe(existing);
    expect(repo.findByIdUser).toHaveBeenCalledWith('user-1');
  });

  it('retorna null quando não existe', async () => {
    const svc = new CurriculoService(makeRepo());
    expect(await svc.loadCurriculo('nope')).toBeNull();
  });
});

describe('CurriculoService.saveCurriculo', () => {
  let repo: ICurriculoRepository;

  beforeEach(() => {
    repo = makeRepo();
  });

  it('cria novo currículo com id gerado e userId atribuído', async () => {
    const svc = new CurriculoService(repo, { idGen: () => 'generated-id' });

    const saved = await svc.saveCurriculo('user-1', {
      nomeCompleto: 'Maria Souza',
      email: 'maria@example.com',
      habilidades: ['TypeScript'],
      experiencias: [{ empresa: 'Acme', cargo: 'Dev', inicio: '2020-01' }],
    });

    expect(saved.id).toBe('generated-id');
    expect(saved.userId).toBe('user-1');
    expect(repo.save).toHaveBeenCalledOnce();
  });

  it('faz merge com o registro existente e preserva o id', async () => {
    const existing = Curriculo.create(makeProps());
    repo = makeRepo({ findByIdUser: vi.fn().mockResolvedValue(existing) });
    const svc = new CurriculoService(repo);

    const saved = await svc.saveCurriculo('user-1', {
      nomeCompleto: 'Maria Souza Atualizada',
    });

    expect(saved.id).toBe('cv-1');
    expect(saved.nomeCompleto).toBe('Maria Souza Atualizada');
    // Campos não enviados são herdados do registro existente.
    expect(saved.email).toBe('maria@example.com');
    expect(saved.experiencias).toHaveLength(1);
  });

  it('rejeita quando faltam campos obrigatórios (nome/habilidades/experiências)', async () => {
    const svc = new CurriculoService(repo);
    await expect(
      svc.saveCurriculo('user-1', { nomeCompleto: 'X', email: 'x@example.com' })
    ).rejects.toThrow();
  });

  it('rejeita email inválido', async () => {
    const svc = new CurriculoService(repo);
    await expect(
      svc.saveCurriculo('user-1', {
        nomeCompleto: 'Maria',
        email: 'invalido',
        habilidades: ['TS'],
        experiencias: [{ empresa: 'A', cargo: 'Dev', inicio: '2020' }],
      })
    ).rejects.toThrow();
  });
});

describe('CurriculoService.validateForMatching', () => {
  it('true quando nome + habilidades + experiências', () => {
    const svc = new CurriculoService(makeRepo());
    expect(svc.validateForMatching(Curriculo.create(makeProps()))).toBe(true);
  });

  it('false sem experiências', () => {
    const svc = new CurriculoService(makeRepo());
    expect(
      svc.validateForMatching(Curriculo.create(makeProps({ experiencias: [] })))
    ).toBe(false);
  });
});

describe('CurriculoService.parseFromFile', () => {
  it('usa extrator injetado e devolve props parciais (sem id/userId)', async () => {
    const extract = vi.fn().mockResolvedValue(
      'Maria Souza\nmaria@example.com\n+55 11 98888-7777\n\nHabilidades\nTypeScript, Node.js, React'
    );
    const svc = new CurriculoService(makeRepo(), { extractPdfText: extract });

    const result = await svc.parseFromFile(Buffer.from('%PDF-1.7 fake'));

    expect(extract).toHaveBeenCalledOnce();
    expect(result.nomeCompleto).toBe('Maria Souza');
    expect(result.email).toBe('maria@example.com');
    expect(result.habilidades).toEqual(['TypeScript', 'Node.js', 'React']);
    expect(result.id).toBeUndefined();
    expect(result.userId).toBeUndefined();
  });

  it('faz parse de texto puro sem chamar o extrator de PDF', async () => {
    const extract = vi.fn();
    const svc = new CurriculoService(makeRepo(), { extractPdfText: extract });

    const result = await svc.parseFromFile(
      Buffer.from('João Silva\njoao@example.com\n\nSkills: Go, Docker')
    );

    expect(extract).not.toHaveBeenCalled();
    expect(result.nomeCompleto).toBe('João Silva');
    expect(result.email).toBe('joao@example.com');
    expect(result.habilidades).toEqual(['Go', 'Docker']);
  });
});

describe('parseCurriculoText', () => {
  it('extrai telefone quando presente', () => {
    const r = parseCurriculoText('Ana\nana@example.com\n(11) 99999-8888');
    expect(r.telefone).toContain('99999');
  });

  it('extrai resumo profissional após cabeçalho', () => {
    const r = parseCurriculoText(
      'Ana\nana@example.com\nResumo\nEngenheira com 5 anos de experiência.'
    );
    expect(r.resumoProfissional).toContain('Engenheira');
  });

  it('não quebra com texto vazio', () => {
    expect(parseCurriculoText('')).toEqual({});
  });
});
