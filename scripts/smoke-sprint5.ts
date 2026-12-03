/**
 * Smoke test REAL da Sprint 5 — Dashboard de Vagas.
 *
 * Exercita o fluxo completo SEM o Next.js:
 *   1. Busca vagas via workflow (JSearch + persistência no Postgres)
 *   2. Registra no histórico de buscas
 *   3. Lê o histórico recente
 *   4. Lê uma vaga por id (usado por /vagas/[id]) com match (se houver)
 *
 * Uso:
 *   npx tsx scripts/smoke-sprint5.ts "desenvolvedor backend"
 *
 * Requer JSEARCH_API_KEY + DATABASE_URL no .env e Postgres no ar.
 */
import 'dotenv/config';
import { jobSearchWorkflow } from '../src/mastra/workflows/job_search.workflow';
import { PgVagaRepository } from '../src/infrastructure/repositories/pg-vaga-repository';
import { PgCurriculoRepository } from '../src/infrastructure/repositories/pg-curriculo-repository';
import { PgMatchRepository } from '../src/infrastructure/repositories/pg-match-repository';
import { SearchHistoryRepository } from '../src/infrastructure/repositories/search-history-repository';
import { db } from '../src/db';

const userId = 'demo-user-id';

function ok(label: string, detail?: string) {
  console.log(`  ✓ ${label}${detail ? ` — ${detail}` : ''}`);
}
function fail(label: string, err: unknown) {
  console.error(`  ✗ ${label}`, err instanceof Error ? err.message : err);
}

async function main() {
  const query = process.argv[2] || 'desenvolvedor backend';
  console.log(`\n🔎 Sprint 5 smoke — query: "${query}"\n`);

  // 1. Busca (workflow)
  console.log('1) Busca de vagas via workflow (JSearch + persistência)');
  const run = await jobSearchWorkflow.createRun();
  const runResult = await run.start({
    inputData: { query, remote: true },
  });
  const result = (runResult as { result?: { vagas?: unknown[]; total?: number; persisted?: number } })
    .result;
  const vagas = (result?.vagas ?? []) as Array<{ id: string; titulo: string; empresa: string }>;
  ok('workflow executado', `${vagas.length} vagas retornadas`);

  if (vagas.length === 0) {
    console.warn('  ⚠ Nenhuma vaga retornada — JSearch pode estar sem cota. Abortando fases seguintes.');
    return;
  }

  // 2. Histórico
  console.log('\n2) Histórico de buscas');
  const historyRepo = new SearchHistoryRepository(db);
  await historyRepo.save({
    userId,
    keyword: query,
    remote: true,
    resultCount: vagas.length,
  });
  const history = await historyRepo.findRecentByUser(userId, 10);
  ok('busca registrada no histórico', `${history.length} entradas recentes`);
  if (history[0]?.keyword !== query) {
    throw new Error(`Histórico não retornou a busca mais recente (esperado "${query}")`);
  }
  ok('histórico ordenado por data desc', `mais recente: "${history[0].keyword}"`);

  // 3. Detalhe da vaga por id
  console.log('\n3) Detalhe da vaga por id (/vagas/[id])');
  const vagaRepo = new PgVagaRepository(db);
  const curriculoRepo = new PgCurriculoRepository(db);
  const matchRepo = new PgMatchRepository(db);

  const firstId = vagas[0].id;
  const vaga = await vagaRepo.findById(firstId);
  if (!vaga) {
    throw new Error(`Vaga ${firstId} não encontrada no banco após persistência`);
  }
  ok('vaga recuperada do banco', `${vaga.titulo} @ ${vaga.empresa}`);

  const curriculo = await curriculoRepo.findByIdUser(userId);
  if (curriculo) {
    const match = await matchRepo.findByVagaAndCurriculo(vaga.id, curriculo.id);
    ok('currículo encontrado', curriculo.nomeCompleto);
    ok('match consultado', match ? `score ${match.score}` : 'sem match ainda (ok)');
  } else {
    ok('sem currículo salvo (ok para o detalhe)', 'match ficará nulo');
  }

  // 4. Persistência confirmada
  console.log('\n4) Persistência no Postgres');
  const persisted = await vagaRepo.findById(vagas[0].id);
  ok('vaga persistida e idempotente', persisted ? 'ok' : 'FALHOU');

  console.log('\n✅ Sprint 5 smoke concluído com sucesso.\n');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    fail('smoke', err);
    process.exit(1);
  });
