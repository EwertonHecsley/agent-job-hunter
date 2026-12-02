import { describe, it, expect } from 'vitest';
import { errorFromStatus, JSearchError, JSearchRateLimitError } from './jsearch-errors';

/**
 * Sprint 2 — Erros tipados da JSearch (429/401/403/404/5xx).
 */
describe('jsearch-errors', () => {
  it('429 → RATE_LIMIT', () => {
    const e = errorFromStatus(429);
    expect(e).toBeInstanceOf(JSearchRateLimitError);
    expect(e.code).toBe('RATE_LIMIT');
  });

  it('401/403 → AUTH', () => {
    expect(errorFromStatus(401).code).toBe('AUTH');
    expect(errorFromStatus(403).code).toBe('AUTH');
  });

  it('404 → NOT_FOUND', () => {
    expect(errorFromStatus(404).code).toBe('NOT_FOUND');
  });

  it('5xx → SERVER preservando statusCode', () => {
    const e = errorFromStatus(503, 'unavailable');
    expect(e).toBeInstanceOf(JSearchError);
    expect(e.code).toBe('SERVER');
    expect(e.statusCode).toBe(503);
    expect(e.message).toContain('unavailable');
  });
});
