/**
 * SkipLink — link de acesso rápido para navegação por teclado (WCAG 2.1 AA).
 * Oculto visualmente até receber focus, permitindo pular direto para o conteúdo principal.
 */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 
                 z-[9999] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 
                 px-4 py-2 rounded-lg shadow-md font-medium text-sm transition-shadow 
                 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      Pular para o conteúdo principal
    </a>
  );
}
