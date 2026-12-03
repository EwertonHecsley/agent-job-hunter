'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { TrendingUp, Search, Star } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  change: string;
  icon: ReactNode;
  isPositive?: boolean;
}

function StatCard({ title, value, change, icon, isPositive }: StatCardProps) {
  const isPositiveChange = isPositive !== undefined ? isPositive : change.startsWith('+');

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm hover:shadow-md transition-all p-5 space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{title}</h4>
        <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-lg">
          {icon}
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">{value}</span>
        <span
          className={`text-xs font-medium flex items-center gap-0.5 ${
            isPositiveChange ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {isPositiveChange ? <TrendingUp className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
          {change}
        </span>
      </div>
    </div>
  );
}

interface StatsDashboardProps {
  totalJobsFound?: number;
  averageMatchScore?: number;
  totalMatches?: number;
}

export function StatsDashboard({
  totalJobsFound,
  averageMatchScore,
  totalMatches,
}: StatsDashboardProps) {
  const [stats, setStats] = useState({
    totalJobsFound: totalJobsFound || 0,
    averageMatchScore: averageMatchScore || 0,
    totalMatches: totalMatches || 0,
  });

  // Simulação de atualização de estatísticas
  useEffect(() => {
    if (totalJobsFound) {
      setStats((prev) => ({
        ...prev,
        totalJobsFound,
        totalMatches: Math.floor(totalJobsFound * 0.7), // Simulação: 70% dos jobs têm match
      }));
    }
    if (averageMatchScore) {
      setStats((prev) => ({
        ...prev,
        averageMatchScore,
      }));
    }
  }, [totalJobsFound, averageMatchScore, totalMatches]);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('pt-BR').format(num);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
      <StatCard
        title="Vagas Encontradas"
        value={formatNumber(stats.totalJobsFound)}
        change="na última semana"
        icon={<Search className="h-5 w-5" />}
      />

      <StatCard
        title="Média de Match"
        value={`${stats.averageMatchScore || 0}%`}
        change="+12% vs. anterior"
        icon={<Star className="h-5 w-5" />}
        isPositive={true}
      />

      <StatCard
        title="Vagas com Match"
        value={formatNumber(stats.totalMatches)}
        change="✨ Recentes"
        icon={<TrendingUp className="h-5 w-5" />}
        isPositive={true}
      />
    </div>

    // Cartão de estatísticas avançadas
    // <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl shadow-lg p-6 text-white space-y-4">
    //   <h3 className="text-lg font-bold flex items-center gap-2">
    //     <Users className="h-5 w-5" />
    //     Histórico de Buscas Recentes
    //   </h3>
    //   <div className="space-y-2">
    //     {recentSearches.map((search, idx) => (
    //       <div key={idx} className="flex items-center justify-between text-sm bg-white/10 rounded-lg px-4 py-2">
    //         <span>{search.query}</span>
    //         <span className="text-xs bg-white/20 px-2 py-1 rounded">{search.date}</span>
    //       </div>
    //     ))}
    //   </div>
    // </div>
  );
}
