'use client';

import React, { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  /** Mensagem exibida ao usuário em caso de erro. */
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary — captura erros de renderização do subtree e exibe um fallback.
 *
 * Padrão shadcn/ui: borda vermelha clara, mensagem legível, botão de retry.
 * Envolve páginas inteiras (layout.tsx) para evitar white-screen em runtime errors.
 */
export class GlobalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[GlobalErrorBoundary] caught:', error, info.componentStack);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const message = this.props.fallbackMessage || 'Algo deu errado. Tente recarregar a página.';
    const errorDetails = process.env.NODE_ENV === 'development' && this.state.error
      ? `\n${this.state.error.message}`
      : '';

    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
        <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/50 rounded-xl shadow-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-950/50 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Erro na aplicação
            </h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {message}
            </p>
            {errorDetails && (
              <pre className="mt-3 text-xs text-red-600 dark:text-red-400 text-left bg-red-50 dark:bg-red-950/30 rounded p-2 overflow-x-auto">
                {errorDetails}
              </pre>
            )}
          </div>
          <button
            onClick={this.handleRetry}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Recarregar página"
          >
            <RefreshCw className="h-4 w-4" />
            Recarregar Página
          </button>
        </div>
      </div>
    );
  }
}
