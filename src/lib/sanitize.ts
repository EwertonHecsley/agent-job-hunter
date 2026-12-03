/**
 * Sanitize utilitário para evitar XSS em conteúdo renderizado como texto.
 *
 * Escape HTML entities básico: < > & " ' /
 */
export function sanitizeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Remove tags HTML de uma string (unsafe markup).
 * Útil para limpar campos antes de persistir ou exibir.
 */
export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, '').trim();
}

/**
 * Valida se um campo parece conter HTML injetado (suspeito de XSS).
 * Retorna true se seguro, false se suspeito.
 */
export function isSafeText(input: string): boolean {
  if (!input) return true;
  // Regex que detecta tags HTML, event handlers e javascript: URI
  const dangerous = /<\s*(?:script|img|svg|iframe|object|embed|form|input|button|link|meta|base|body|html|head)[\s/>]|on\w+\s*=|javascript\s*:/i;
  return !dangerous.test(input);
}
