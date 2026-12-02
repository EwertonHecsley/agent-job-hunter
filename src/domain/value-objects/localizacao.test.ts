import { describe, it, expect } from 'vitest';
import { Localizacao } from './localizacao';

describe('Localizacao (Value Object)', () => {
  const valid = {
    cidade: 'São Paulo',
    estado: 'SP',
    pais: 'BR',
    remoto: false,
    tipo: 'ON_SITE' as const,
  };

  describe('create', () => {
    it('cria localização válida', () => {
      const loc = Localizacao.create(valid);
      expect(loc.cidade).toBe('São Paulo');
      expect(loc.estado).toBe('SP');
      expect(loc.pais).toBe('BR');
      expect(loc.remoto).toBe(false);
    });

    it('aplica defaults de país, remoto e tipo', () => {
      const loc = Localizacao.create({ cidade: 'Recife', estado: 'PE' });
      expect(loc.pais).toBe('BR');
      expect(loc.remoto).toBe(false);
      expect(loc.tipo).toBe('ON_SITE');
    });

    it('rejeita cidade vazia', () => {
      expect(() => Localizacao.create({ ...valid, cidade: '' })).toThrow();
    });

    it('rejeita estado vazio', () => {
      expect(() => Localizacao.create({ ...valid, estado: '' })).toThrow();
    });

    it('rejeita tipo inválido', () => {
      expect(() =>
        Localizacao.create({ ...valid, tipo: 'ANYWHERE' as never })
      ).toThrow();
    });
  });

  describe('safeParse', () => {
    it('retorna instância para dados válidos', () => {
      expect(Localizacao.safeParse(valid)).not.toBeNull();
    });

    it('retorna null para dados inválidos', () => {
      expect(Localizacao.safeParse({ cidade: '' })).toBeNull();
    });
  });

  describe('formatação', () => {
    it('toString inclui cidade e país', () => {
      expect(Localizacao.create(valid).toString()).toContain('São Paulo');
      expect(Localizacao.create(valid).toString()).toContain('BR');
    });

    it('toString marca remoto', () => {
      const loc = Localizacao.create({ ...valid, remoto: true });
      expect(loc.toString()).toContain('remoto');
    });

    it('toUrlParam formata cidade,estado', () => {
      expect(Localizacao.create(valid).toUrlParam()).toBe('São Paulo,SP');
    });
  });

  describe('isRemote', () => {
    it('true quando remoto=true', () => {
      expect(Localizacao.create({ ...valid, remoto: true }).isRemote()).toBe(true);
    });

    it('true quando tipo=REMOTE', () => {
      expect(Localizacao.create({ ...valid, tipo: 'REMOTE' }).isRemote()).toBe(true);
    });

    it('false quando presencial', () => {
      expect(Localizacao.create(valid).isRemote()).toBe(false);
    });
  });
});
