/**
 * TtlCache - Cache em memória (Map) com expiração por TTL.
 *
 * Sprint 2 — "Lista de vagas buscadas salva em memória (Map) durante sessão"
 * e "TTL simples para cache de resultados".
 *
 * Genérico para reuso (vagas, respostas de API, etc.). Não substitui um cache
 * distribuído; serve para evitar chamadas repetidas dentro da sessão.
 */
export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  /**
   * @param ttlMs Tempo de vida em milissegundos. `<= 0` desativa expiração
   *              (entradas duram o quanto o cache viver).
   * @param now   Injetável para testes determinísticos.
   */
  constructor(
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now
  ) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (this.ttlMs > 0 && entry.expiresAt <= this.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  set(key: string, value: T): void {
    this.store.set(key, {
      value,
      expiresAt: this.ttlMs > 0 ? this.now() + this.ttlMs : Number.POSITIVE_INFINITY,
    });
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}
