'use client';

import { SlidersHorizontal, X } from 'lucide-react';

export interface JobFilterState {
  minScore: number | null; // null = todos
  remoteOnly: boolean;
  company: string;
}

export const DEFAULT_JOB_FILTERS: JobFilterState = {
  minScore: null,
  remoteOnly: false,
  company: '',
};

interface JobFiltersProps {
  filters: JobFilterState;
  onChange: (filters: JobFilterState) => void;
  /** Lista de empresas presentes nos resultados, para o select. */
  companies: string[];
  /** Total antes do filtro, para mostrar "X de Y". */
  totalCount: number;
  filteredCount: number;
}

/**
 * Painel de filtros laterais da listagem de vagas — Sprint 5.
 * Filtra por score mínimo, apenas remoto e empresa.
 */
export function JobFilters({
  filters,
  onChange,
  companies,
  totalCount,
  filteredCount,
}: JobFiltersProps) {
  const hasActiveFilters =
    filters.minScore !== null || filters.remoteOnly || filters.company.trim() !== '';

  const reset = () => onChange(DEFAULT_JOB_FILTERS);

  return (
    <aside className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-5 h-fit lg:sticky lg:top-20">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" /> Filtros
        </h3>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={reset}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
          >
            <X className="h-3 w-3" /> Limpar
          </button>
        )}
      </div>

      <div className="text-xs text-zinc-500 dark:text-zinc-400">
        Mostrando <span className="font-semibold text-zinc-800 dark:text-zinc-200">{filteredCount}</span> de{' '}
        {totalCount} vagas
      </div>

      {/* Score mínimo */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
          Score mínimo de match
        </label>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Todos', value: null },
            { label: '≥ 50%', value: 50 },
            { label: '≥ 80%', value: 80 },
          ].map((opt) => (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange({ ...filters, minScore: opt.value })}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                filters.minScore === opt.value
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Apenas remoto */}
      <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={filters.remoteOnly}
          onChange={(e) => onChange({ ...filters, remoteOnly: e.target.checked })}
          className="w-4 h-4 text-blue-600 rounded border-zinc-300 focus:ring-blue-500"
        />
        Apenas remoto 🌍
      </label>

      {/* Empresa */}
      <div className="space-y-2">
        <label htmlFor="filter-company" className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
          Empresa
        </label>
        <input
          id="filter-company"
          type="text"
          value={filters.company}
          onChange={(e) => onChange({ ...filters, company: e.target.value })}
          placeholder="Filtrar por empresa..."
          className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          list="filter-company-options"
        />
        <datalist id="filter-company-options">
          {companies.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
    </aside>
  );
}
