'use client';

import { History, RotateCcw, MapPin, Building } from 'lucide-react';

export interface SearchHistoryEntry {
  id: string;
  keyword: string;
  location?: string;
  company?: string;
  remote: boolean;
  seniority?: string;
  datePosted?: string;
  resultCount: number;
  searchedAt: string;
}

interface SearchHistoryPanelProps {
  history: SearchHistoryEntry[];
  onReplay: (entry: SearchHistoryEntry) => void;
  isLoading?: boolean;
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffMs = Date.now() - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `há ${days}d`;
  return new Date(iso).toLocaleDateString('pt-BR');
}

/**
 * Histórico das últimas buscas (Sprint 5).
 * Permite reexecutar uma busca anterior com um clique.
 */
export function SearchHistoryPanel({ history, onReplay, isLoading }: SearchHistoryPanelProps) {
  if (history.length === 0) return null;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
        <History className="h-4 w-4" /> Buscas recentes
      </h3>

      <ul className="space-y-2">
        {history.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg px-3 py-2"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate">
                {entry.keyword}
              </p>
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 flex-wrap">
                {entry.location && (
                  <span className="flex items-center gap-0.5">
                    <MapPin className="h-3 w-3" /> {entry.location}
                  </span>
                )}
                {entry.company && (
                  <span className="flex items-center gap-0.5">
                    <Building className="h-3 w-3" /> {entry.company}
                  </span>
                )}
                {entry.remote && <span>Remoto</span>}
                <span>• {entry.resultCount} vagas</span>
                <span>• {relativeTime(entry.searchedAt)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onReplay(entry)}
              disabled={isLoading}
              className="shrink-0 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Repetir
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
