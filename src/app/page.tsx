'use client';

import { useState, useEffect, useTransition, useMemo } from 'react';
import { SearchForm } from '@/components/dashboard/SearchForm';
import { JobCard, JobItem } from '@/components/dashboard/JobCard';
import { StatsDashboard } from '@/components/dashboard/StatsDashboard';
import { CurriculoForm, CurriculoData } from '@/components/dashboard/CurriculoForm';
import { JobFilters, JobFilterState, DEFAULT_JOB_FILTERS } from '@/components/dashboard/JobFilters';
import { Pagination } from '@/components/dashboard/Pagination';
import { SearchHistoryPanel, SearchHistoryEntry } from '@/components/dashboard/SearchHistoryPanel';
import {
  searchJobs,
  analyzeMatches,
  updateCurriculo,
  getCurrentUserCurriculo,
  getSearchHistory,
} from '@/app/actions/jobs.actions';
import type { SearchJobsInput } from '@/app/actions/jobs.types';
import { Briefcase, User, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

const PAGE_SIZE = 10;

export default function Home() {
  const [activeTab, setActiveTab] = useState<'vagas' | 'perfil'>('vagas');
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [curriculo, setCurriculo] = useState<CurriculoData | undefined>(undefined);
  const [isPending, startTransition] = useTransition();

  // Filtros laterais + paginação
  const [filters, setFilters] = useState<JobFilterState>(DEFAULT_JOB_FILTERS);
  const [page, setPage] = useState(1);

  // Histórico de buscas
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);

  // Carregar currículo + histórico iniciais
  useEffect(() => {
    async function loadInitial() {
      const [curriculoRes, historyRes] = await Promise.all([
        getCurrentUserCurriculo(),
        getSearchHistory(10),
      ]);
      if (curriculoRes.success && curriculoRes.curriculo) {
        setCurriculo(curriculoRes.curriculo);
      }
      if (historyRes.success) {
        setHistory(historyRes.history);
      }
    }
    loadInitial();
  }, []);

  // Executar busca de vagas
  const handleSearch = async (searchFilters: SearchJobsInput) => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);
    setPage(1);
    setFilters(DEFAULT_JOB_FILTERS);

    try {
      const result = await searchJobs(searchFilters);

      if (!result.success) {
        setError(result.error || 'Erro ao buscar vagas');
        return;
      }

      const formattedJobs: JobItem[] = (result.jobs || []).map((j) => ({
        id: j.id,
        titulo: j.titulo,
        empresa: j.empresa,
        local: j.local,
        descricao: j.descricao,
        url_apply: j.urlApply,
        source: j.source,
        data_postagem: j.dataPostagem,
        salary_range: j.salaryRange,
        keywords: j.keywords,
        remote:
          (j.location || '').toLowerCase().includes('remote') ||
          j.local.toLowerCase().includes('remoto'),
      }));

      setJobs(formattedJobs);
      setSuccessMessage(`Encontradas ${formattedJobs.length} vagas com sucesso!`);

      // Atualiza histórico após uma busca bem-sucedida
      const historyRes = await getSearchHistory(10);
      if (historyRes.success) setHistory(historyRes.history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setIsLoading(false);
    }
  };

  // Reexecutar uma busca do histórico
  const handleReplaySearch = (entry: SearchHistoryEntry) => {
    handleSearch({
      keyword: entry.keyword,
      location: entry.location,
      company: entry.company,
      remote: entry.remote,
      seniority: (entry.seniority as SearchJobsInput['seniority']) || undefined,
      datePosted: (entry.datePosted as SearchJobsInput['datePosted']) || undefined,
    });
  };

  // Analisar match de uma vaga específica
  const handleAnalyzeMatch = async (jobId: string) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      if (!curriculo) {
        setError('Por favor, preencha seu currículo antes de analisar matches.');
        setActiveTab('perfil');
        return;
      }

      const result = await analyzeMatches({
        jobIds: [jobId],
        curriculoId: 'demo-curriculo-id',
      });

      if (!result.success) {
        setError(result.error || 'Erro ao analisar match');
        return;
      }

      const match = result.matches?.[0];
      if (match) {
        setJobs((prevJobs) =>
          prevJobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  score: match.score,
                  justificativa: match.justificativa,
                  gaps: match.gaps,
                  skillsMatch: match.skillsMatch,
                }
              : j
          )
        );
        setSuccessMessage(`Match analisado com sucesso! Score: ${match.score}%`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao analisar match');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Analisar todas as vagas visíveis
  const handleAnalyzeAllMatches = async () => {
    if (jobs.length === 0) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const jobIds = jobs.map((j) => j.id);
      const result = await analyzeMatches({
        jobIds,
        curriculoId: 'demo-curriculo-id',
      });

      if (!result.success) {
        setError(result.error || 'Erro ao analisar matches');
        return;
      }

      const matchMap = new Map<string, (typeof result.matches)[number]>();
      result.matches?.forEach((m) => {
        matchMap.set(m.vagaId, m);
      });

      setJobs((prevJobs) =>
        prevJobs
          .map((j) => {
            const match = matchMap.get(j.id);
            if (match) {
              return {
                ...j,
                score: match.score,
                justificativa: match.justificativa,
                gaps: match.gaps,
                skillsMatch: match.skillsMatch,
              };
            }
            return j;
          })
          .sort((a, b) => (b.score || 0) - (a.score || 0))
      );

      setSuccessMessage('Análise de IA concluída para todas as vagas! Ordenadas por relevância.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao analisar matches');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Salvar currículo
  const handleSaveCurriculo = async (data: CurriculoData) => {
    startTransition(async () => {
      try {
        const result = await updateCurriculo(data);
        if (result.success) {
          setCurriculo(data);
          setSuccessMessage('Currículo salvo com sucesso!');
          setActiveTab('vagas');
        } else {
          setError(result.error || 'Erro ao salvar currículo');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao salvar currículo');
      }
    });
  };

  // Aplica filtros laterais
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (filters.minScore !== null && (job.score ?? -1) < filters.minScore) return false;
      if (filters.remoteOnly && !job.remote) return false;
      if (
        filters.company.trim() !== '' &&
        !job.empresa.toLowerCase().includes(filters.company.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [jobs, filters]);

  // Paginação client-side sobre os resultados filtrados
  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const companies = useMemo(
    () => [...new Set(jobs.map((j) => j.empresa))].sort((a, b) => a.localeCompare(b)),
    [jobs]
  );

  // Estatísticas
  const analyzedJobs = jobs.filter((j) => j.score !== undefined);
  const averageScore =
    analyzedJobs.length > 0
      ? Math.round(analyzedJobs.reduce((acc, j) => acc + (j.score || 0), 0) / analyzedJobs.length)
      : 0;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              JH
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">JobHunter AI</h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Sprint 5 — Dashboard de Vagas & Match</p>
            </div>
          </div>

          <nav className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('vagas')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'vagas'
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Briefcase className="h-4 w-4" />
              Busca & Vagas
            </button>
            <button
              onClick={() => setActiveTab('perfil')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'perfil'
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <User className="h-4 w-4" />
              Meu Currículo
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        {/* Alerts */}
        {error && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 p-4 rounded-xl flex items-center gap-3 animate-fadeIn">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 p-4 rounded-xl flex items-center gap-3 animate-fadeIn">
            <CheckCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm font-medium">{successMessage}</p>
          </div>
        )}

        {/* VAGAS TAB */}
        {activeTab === 'vagas' && (
          <div className="space-y-6 animate-fadeIn">
            <StatsDashboard
              totalJobsFound={jobs.length}
              averageMatchScore={averageScore}
              totalMatches={analyzedJobs.length}
            />

            <SearchForm onSearch={handleSearch} isLoading={isLoading} />

            <SearchHistoryPanel
              history={history}
              onReplay={handleReplaySearch}
              isLoading={isLoading}
            />

            {jobs.length > 0 && (
              <div className="flex items-center justify-end">
                <Button
                  onClick={handleAnalyzeAllMatches}
                  disabled={isAnalyzing}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-medium px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all shadow-sm"
                >
                  <Sparkles className="h-4 w-4" />
                  {isAnalyzing ? 'Analisando Todas...' : '✨ Analisar Match IA para Todas'}
                </Button>
              </div>
            )}

            {/* Layout: filtros + listagem */}
            <div className={jobs.length > 0 ? 'grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6' : ''}>
              {jobs.length > 0 && (
                <JobFilters
                  filters={filters}
                  onChange={(f) => {
                    setFilters(f);
                    setPage(1);
                  }}
                  companies={companies}
                  totalCount={jobs.length}
                  filteredCount={filteredJobs.length}
                />
              )}

              <div className="space-y-4">
                {jobs.length === 0 && !isLoading && (
                  <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 space-y-3">
                    <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto">
                      <Briefcase className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Nenhuma vaga buscada ainda</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                      Preencha os filtros acima e clique em &quot;Buscar Vagas&quot; para encontrar oportunidades com JSearch e Mastra AI.
                    </p>
                  </div>
                )}

                {isLoading && (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 animate-pulse space-y-3"
                      >
                        <div className="h-6 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
                        <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/2" />
                        <div className="h-12 bg-zinc-100 dark:bg-zinc-800/50 rounded" />
                      </div>
                    ))}
                  </div>
                )}

                {!isLoading && jobs.length > 0 && filteredJobs.length === 0 && (
                  <div className="text-center py-12 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 space-y-2">
                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      Nenhuma vaga corresponde aos filtros selecionados.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_JOB_FILTERS)}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Limpar filtros
                    </button>
                  </div>
                )}

                {!isLoading &&
                  paginatedJobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onAnalyzeMatch={handleAnalyzeMatch}
                      isAnalyzing={isAnalyzing}
                    />
                  ))}

                {!isLoading && filteredJobs.length > PAGE_SIZE && (
                  <Pagination
                    page={currentPage}
                    pageSize={PAGE_SIZE}
                    total={filteredJobs.length}
                    onPageChange={setPage}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* PERFIL TAB */}
        {activeTab === 'perfil' && (
          <div className="animate-fadeIn">
            <CurriculoForm
              onSubmit={handleSaveCurriculo}
              isSubmitting={isPending}
              initialData={curriculo}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
          JobHunter AI • Clean Architecture • Next.js 15 & Mastra • Sprint 5 concluída
        </div>
      </footer>
    </div>
  );
}
