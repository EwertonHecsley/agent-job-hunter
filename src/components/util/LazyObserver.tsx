'use client';

import { useRef, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

/**
 * LazyObserver — carrega o children apenas quando o elemento entra na viewport
 * (IntersectionObserver). Reduz JS e tempo de paint em lists longas.
 *
 * Usage:
 *   <LazyObserver><HeavyChart /></LazyObserver>
 *   <LazyObserver threshold={0.1}><StatsDashboard ... /></LazyObserver>
 */
interface LazyObserverProps {
  children: ReactNode;
  /** Fraction of visibility before load (default 0.1 = 10%). */
  threshold?: number;
  /** Delay in ms before triggering (debounce, default 0). */
  rootMargin?: string;
  fallback?: ReactNode;
}

export function LazyObserver({
  children,
  threshold = 0.1,
  rootMargin = '50px',
  fallback = null,
}: LazyObserverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setVisible(true);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  if (!visible) return <div ref={ref}>{fallback ?? <EmptyPlaceholder />}</div>;
  return <>{children}</>;
}

function EmptyPlaceholder() {
  return (
    <div className="h-full w-full bg-zinc-100 dark:bg-zinc-800/50 rounded-xl animate-pulse" />
  );
}
