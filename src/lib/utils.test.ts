import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('cn (class merging utility)', () => {
  it('should return an empty string when no classes are provided', () => {
    expect(cn()).toBe('');
  });

  it('should merge multiple class strings', () => {
    expect(cn('px-2', 'py-1')).toBe('px-2 py-1');
  });

  it('should resolve conflicting Tailwind classes keeping the last one', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('should handle conditional classes', () => {
    expect(cn('base', false && 'hidden', 'active')).toBe('base active');
  });
});