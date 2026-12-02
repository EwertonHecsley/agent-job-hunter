import { describe, it, expect, beforeEach } from 'vitest';
import { TtlCache } from './ttl-cache';

/**
 * Sprint 2 — "Lista de vagas ... em memória (Map) durante sessão" + "TTL simples".
 */
describe('TtlCache', () => {
  let now: number;
  const clock = () => now;

  beforeEach(() => {
    now = 1_000;
  });

  it('armazena e recupera valores', () => {
    const cache = new TtlCache<string>(1_000, clock);
    cache.set('k', 'v');
    expect(cache.get('k')).toBe('v');
    expect(cache.has('k')).toBe(true);
    expect(cache.size).toBe(1);
  });

  it('expira após o TTL', () => {
    const cache = new TtlCache<string>(1_000, clock);
    cache.set('k', 'v');
    now += 999;
    expect(cache.get('k')).toBe('v');
    now += 1; // atinge expiresAt
    expect(cache.get('k')).toBeUndefined();
    expect(cache.size).toBe(0); // removido ao expirar
  });

  it('TTL <= 0 desativa expiração', () => {
    const cache = new TtlCache<string>(0, clock);
    cache.set('k', 'v');
    now += 10_000_000;
    expect(cache.get('k')).toBe('v');
  });

  it('delete e clear funcionam', () => {
    const cache = new TtlCache<number>(1_000, clock);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.delete('a')).toBe(true);
    expect(cache.get('a')).toBeUndefined();
    cache.clear();
    expect(cache.size).toBe(0);
  });
});
