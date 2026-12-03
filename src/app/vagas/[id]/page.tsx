import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Building,
  MapPin,
  Calendar,
  DollarSign,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Briefcase,
} from 'lucide-react';
import { getVagaById } from '@/app/actions/jobs.actions';

/**
 * Página de detalhes de uma vaga (`/vagas/[id]`) — Sprint 5.
 *
 * Server Component: busca a vaga + match do usuário no servidor e renderiza
 * os detalhes completos. A lista principal continua oferecendo o card
 * expandível; esta rota é o "permalink" da vaga.
 */

export const dynamic = 'force-dynamic';

function scoreBadge(score?: number | null) {
  if (score === undefined || score === null) {
    return (
      <span className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-sm font-semibold px-3 py-1 rounded-full border border-zinc-200 dark:border-zinc-700">
        Não analisado
      </span>
    );
  }
  if (score >= 80) {
    return (
      <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-sm font-bold px-3 py-1 rounded-full border border-emerald-300 dark:border-emerald-800">
        🔥 Match {score}%
      </span>
    );
  }
  if (score >= 50) {
    return (
      <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-sm font-bold px-3 py-1 rounded-full border border-amber-300 dark:border-amber-800">
        ⚡ Match {score}%
      </span>
    );
  }
  return (
    <span className="bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-sm font-bold px-3 py-1 rounded-full border border-rose-300 dark:border-rose-800">
      ⚠️ Match {score}%
    </span>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default async function VagaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getVagaById(id);

  if (!result.success) {
    // Vaga inexistente → 404; outros erros → mensagem amigável.
    if (result.error === 'Vaga não encontrada') {
      notFound();
    }
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-900 rounded-xl p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-rose-500 mx-auto" />
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Não foi possível carregar a vaga
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{result.error}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar para a busca
          </Link>
        </div>
      </div>
    );
  }

  const vaga = result.vaga;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar para a busca
          </Link>
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <Briefcase className="h-4 w-4" /> Detalhes da vaga
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Cabeçalho da vaga */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                  {vaga.titulo}
                </h1>
                {vaga.remote && (
                  <span className="bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-xs font-medium px-2.5 py-0.5 rounded-md border border-blue-200 dark:border-blue-900">
                    Remoto 🌍
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400 flex-wrap">
                <span className="flex items-center gap-1 font-medium text-zinc-800 dark:text-zinc-200">
                  <Building className="h-4 w-4 text-zinc-400" /> {vaga.empresa}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-zinc-400" /> {vaga.local}
                </span>
                {vaga.salaryRange && (
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <DollarSign className="h-4 w-4" /> {vaga.salaryRange}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs text-zinc-400">
                  <Calendar className="h-3.5 w-3.5" /> {formatDate(vaga.dataPostagem)}
                </span>
              </div>
            </div>
            <div className="self-start">{scoreBadge(vaga.match?.score)}</div>
          </div>

          {/* Metadados */}
          <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
            <span className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2.5 py-1 rounded-md">
              {vaga.tipoContrato}
            </span>
            <span className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2.5 py-1 rounded-md">
              {vaga.senioridade}
            </span>
            <span className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2.5 py-1 rounded-md">
              Fonte: {vaga.source}
            </span>
          </div>

          {vaga.keywords.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              {vaga.keywords.map((kw, idx) => (
                <span
                  key={idx}
                  className="bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs px-2.5 py-1 rounded-md"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}

          <a
            href={vaga.urlApply}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors shadow-sm"
          >
            Candidatar-se na {vaga.source} <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        {/* Match IA */}
        {vaga.match && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              🤖 Análise do Agente IA
            </h2>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {vaga.match.justificativa}
            </p>

            {vaga.match.skillsMatch.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Skills atendidas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {vaga.match.skillsMatch.map((skill, idx) => (
                    <span
                      key={idx}
                      className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {vaga.match.gaps.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> Gaps identificados
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {vaga.match.gaps.map((gap, idx) => (
                    <span
                      key={idx}
                      className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800"
                    >
                      {gap}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Descrição completa */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Descrição completa da vaga
          </h2>
          <div className="whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {vaga.descricao}
          </div>
        </div>
      </main>
    </div>
  );
}
