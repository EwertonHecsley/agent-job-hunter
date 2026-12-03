'use client';

import React, { useState } from 'react';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import toast from 'react-hot-toast';
import {
  Search, MapPin, Building, Briefcase, SlidersHorizontal,
  Loader2, XCircle, RefreshCcw,
} from 'lucide-react';
import type { SearchJobsInput } from '@/app/actions/jobs.types';

interface SearchFormProps {
  onSearch: (filters: SearchJobsInput) => Promise<void>;
  isLoading: boolean;
}

export function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('Brasil');
  const [company, setCompany] = useState('');
  const [remote, setRemote] = useState(true);
  const [seniority, setSeniority] = useState<NonNullable<SearchJobsInput['seniority']> | ''>('');
  const [datePosted, setDatePosted] = useState<NonNullable<SearchJobsInput['datePosted']> | ''>('7');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Debounce keyword so rapid typing doesn't trigger search — user still hits Enter or button.
  const debouncedKeyword = useDebounce(keyword, 400);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!debouncedKeyword.trim()) {
      toast.error('Digite uma palavra-chave para buscar vagas.');
      return;
    }

    try {
      await onSearch({
        keyword: debouncedKeyword,
        location,
        company,
        remote,
        seniority: (seniority || undefined) as SearchJobsInput['seniority'],
        datePosted: (datePosted || undefined) as SearchJobsInput['datePosted'],
      });
      toast.success(`Buscando vagas para "${debouncedKeyword}"… aguarde.`);
    } catch {
      // handled by parent
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-800 p-4 sm:p-6 space-y-4">
      <div className="flex flex-col md:flex-row gap-3">
        {/* Keyword Search */}
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
            <Search className="h-5 w-5" />
          </div>
          <input
            type="text"
            value={debouncedKeyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Cargo, tecnologia ou palavra-chave…"
            className="w-full pl-10 pr-4 py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            required
            disabled={isLoading}
            aria-label="Palavra-chave da busca"
          />
        </div>

        {/* Location */}
        <div className="w-full md:w-64 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
            <MapPin className="h-5 w-5" />
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Cidade, Estado ou País"
            className="w-full pl-10 pr-4 py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
            disabled={isLoading}
            aria-label="Localização"
          />
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading || !debouncedKeyword.trim()}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-400 disabled:cursor-not-allowed text-white font-medium px-6 sm:px-8 py-3 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
          aria-label="Buscar vagas"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Buscando…
            </>
          ) : (
            <>
              <RefreshCcw className="h-4 w-4" />
              Buscar Vagas
            </>
          )}
        </Button>
      </div>

      {/* Quick Filters / Advanced Toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-zinc-700 dark:text-zinc-300 select-none">
            <input
              type="checkbox"
              checked={remote}
              onChange={(e) => setRemote(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-zinc-300 focus:ring-blue-500"
              disabled={isLoading}
            />
            Apenas Remoto 🌍
          </label>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            disabled={isLoading}
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 disabled:opacity-50"
            aria-expanded={showAdvanced}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {showAdvanced ? 'Ocultar Filtros Avançados' : 'Filtros Avançados'}
          </button>
        </div>

        <div className="text-xs text-zinc-500 dark:text-zinc-400">
          Powered by JSearch API & Mastra AI
        </div>
      </div>

      {/* Advanced Filters Section */}
      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 animate-fadeIn">
          {/* Company */}
          <div>
            <label htmlFor="filter-company" className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
              Empresa
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                <Building className="h-4 w-4" />
              </div>
              <input
                id="filter-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Ex: Google, Nubank…"
                className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Seniority */}
          <div>
            <label htmlFor="filter-seniority" className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
              Senioridade
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                <Briefcase className="h-4 w-4" />
              </div>
              <select
                id="filter-seniority"
                value={seniority}
                onChange={(e) => setSeniority(e.target.value as NonNullable<SearchJobsInput['seniority']> | '')}
                className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow appearance-none"
                disabled={isLoading}
              >
                <option value="">Qualquer Senioridade</option>
                <option value="JUNIOR">Júnior</option>
                <option value="PLENO">Pleno</option>
                <option value="SENIOR">Sênior</option>
                <option value="LEAD">Lead / Tech Lead</option>
                <option value="STAFF">Staff</option>
              </select>
            </div>
          </div>

          {/* Date Posted */}
          <div>
            <label htmlFor="filter-date" className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
              Publicado em
            </label>
            <select
              id="filter-date"
              value={datePosted}
              onChange={(e) => setDatePosted(e.target.value as NonNullable<SearchJobsInput['datePosted']> | '')}
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow appearance-none"
              disabled={isLoading}
            >
              <option value="1">Últimas 24 horas</option>
              <option value="3">Últimos 3 dias</option>
              <option value="7">Última semana</option>
              <option value="30">Último mês</option>
            </select>
          </div>
        </div>
      )}
    </form>
  );
}

/**
 * Empty state component displayed when no results are found.
 */
export function SearchEmptyState({ hasResults }: { hasResults: boolean }) {
  return (
    <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 space-y-3">
      <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/50 text-blue-500 rounded-full flex items-center justify-center mx-auto">
        <XCircle className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        {hasResults
          ? 'Nenhuma vaga corresponde aos filtros'
          : 'Nenhuma vaga buscada ainda'}
      </h3>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
        {hasResults
          ? 'Tente ajustar os filtros ou buscar com outros termos para encontrar mais oportunidades.'
          : 'Preencha os filtros acima e clique em "Buscar Vagas" para encontrar oportunidades com JSearch e Mastra AI.'}
      </p>
    </div>
  );
}
