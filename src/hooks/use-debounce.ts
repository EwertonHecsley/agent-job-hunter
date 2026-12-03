import { useState, useEffect } from 'react';

/**
 * Hook debounced para usar em inputs de busca com delay.
 *
 * Exemplo:
 *   const [value, setValue] = useState('');
 *   const [debouncedValue, setDebouncedValue] = useState(value);
 *   const debounced = useDebounce(debouncedValue, 500);
 */
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(handler);
  }, [value, delayMs]);

  return debouncedValue;
}

