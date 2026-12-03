'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, ChevronDown, ChevronUp, MapPin, Building, Calendar, DollarSign, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface JobItem {
  id: string;
  titulo: string;
  empresa: string;
  local: string;
  descricao: string;
  url_apply: string;
  source: string;
  data_postagem: string;
  salary_range?: string;
  keywords?: string[];
  remote: boolean;
  score?: number;
  justificativa?: string;
  gaps?: string[];
  skillsMatch?: string[];
}

interface JobCardProps {
  job: JobItem;
  onAnalyzeMatch?: (jobId: string) => void;
  isAnalyzing?: boolean;
}

export function JobCard({ job, onAnalyzeMatch, isAnalyzing }: JobCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Determinar cor do badge de score
  const getScoreBadge = (score?: number) => {
    if (score === undefined || score === null) {
      return (
        <span className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-semibold px-3 py-1 rounded-full border border-zinc-200 dark:border-zinc-700">
          Não analisado
        </span>
      );
    }
    if (score >= 80) {
      return (
        <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-sm font-bold px-3 py-1 rounded-full border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 shadow-sm">
          🔥 Match {score}%
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-sm font-bold px-3 py-1 rounded-full border border-amber-300 dark:border-amber-800 flex items-center gap-1 shadow-sm">
          ⚡ Match {score}%
        </span>
      );
    }
    return (
      <span className="bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-sm font-bold px-3 py-1 rounded-full border border-rose-300 dark:border-rose-800 flex items-center gap-1 shadow-sm">
        ⚠️ Match {score}%
      </span>
    );
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm hover:shadow-md transition-all p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={`/vagas/${job.id}`}
              className="text-lg font-bold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 transition-colors"
            >
              {job.titulo}
            </Link>
            {job.remote && (
              <span className="bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-xs font-medium px-2.5 py-0.5 rounded-md border border-blue-200 dark:border-blue-900">
                Remoto 🌍
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400 flex-wrap">
            <span className="flex items-center gap-1 font-medium text-zinc-800 dark:text-zinc-200">
              <Building className="h-4 w-4 text-zinc-400" />
              {job.empresa}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="h-4 w-4 text-zinc-400" />
              {job.local}
            </span>
            {job.salary_range && (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <DollarSign className="h-4 w-4" />
                {job.salary_range}
              </span>
            )}
            <span className="flex items-center gap-1 text-xs text-zinc-400">
              <Calendar className="h-3.5 w-3.5" />
              {job.data_postagem}
            </span>
          </div>
        </div>

        {/* Score & Actions */}
        <div className="flex items-center gap-3 self-start md:self-center">
          {getScoreBadge(job.score)}
        </div>
      </div>

      {/* Keywords / Skills tags */}
      {job.keywords && job.keywords.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          {job.keywords.slice(0, 6).map((kw, idx) => (
            <span
              key={idx}
              className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs px-2.5 py-1 rounded-md"
            >
              {kw}
            </span>
          ))}
          {job.keywords.length > 6 && (
            <span className="text-xs text-zinc-400 px-1">+{job.keywords.length - 6} mais</span>
          )}
        </div>
      )}

      {/* AI Justification / Gaps (if analyzed) */}
      {job.justificativa && (
        <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/50 rounded-lg p-3.5 space-y-2 text-sm">
          <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <span>🤖 Justificativa do Agente IA</span>
          </div>
          <p className="text-zinc-700 dark:text-zinc-300 text-xs md:text-sm leading-relaxed">
            {job.justificativa}
          </p>

          {job.skillsMatch && job.skillsMatch.length > 0 && (
            <div className="flex items-center gap-1 pt-1 flex-wrap">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mr-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Skills atendidas:
              </span>
              {job.skillsMatch.map((skill, idx) => (
                <span key={idx} className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                  {skill}
                </span>
              ))}
            </div>
          )}

          {job.gaps && job.gaps.length > 0 && (
            <div className="flex items-center gap-1 pt-1 flex-wrap">
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1 mr-1">
                <AlertCircle className="h-3.5 w-3.5" /> Gaps identificados:
              </span>
              {job.gaps.map((gap, idx) => (
                <span key={idx} className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800">
                  {gap}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Expandable Description */}
      {isExpanded && (
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3 text-sm text-zinc-700 dark:text-zinc-300 animate-fadeIn">
          <div>
            <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1">Descrição Completa da Vaga</h4>
            <div className="whitespace-pre-line text-xs md:text-sm leading-relaxed max-h-96 overflow-y-auto pr-2 bg-zinc-50 dark:bg-zinc-800/30 p-3 rounded-lg border border-zinc-100 dark:border-zinc-800">
              {job.descricao}
            </div>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-blue-600 flex items-center gap-1 transition-colors"
          >
            {isExpanded ? (
              <>
                Ocultar Detalhes <ChevronUp className="h-4 w-4" />
              </>
            ) : (
              <>
                Ver Detalhes Completos <ChevronDown className="h-4 w-4" />
              </>
            )}
          </button>

          <Link
            href={`/vagas/${job.id}`}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            Ver página completa
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {onAnalyzeMatch && job.score === undefined && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isAnalyzing}
              onClick={() => onAnalyzeMatch(job.id)}
              className="text-xs bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800"
            >
              {isAnalyzing ? 'Analisando...' : '🤖 Analisar Match com IA'}
            </Button>
          )}

          <a
            href={job.url_apply}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
          >
            Candidatar-se na {job.source} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
