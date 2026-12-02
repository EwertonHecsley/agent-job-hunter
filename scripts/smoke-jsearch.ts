/**
 * Smoke test REAL da integração JSearch (Sprint 2 — critério de aceite).
 *
 * Uso:
 *   npm run smoke:jsearch -- "desenvolvedor backend"
 *   npm run smoke:jsearch -- "dev backend" --country=BR --days=30 --remote
 *
 * Requer `JSEARCH_API_KEY` no .env (free tier em
 * https://app.openwebninja.com/api/jsearch). Sem a chave, sai com erro claro.
 */
import 'dotenv/config';
import { JSearchService } from '../src/infrastructure/services/jsearch.service';
import { JSearchError } from '../src/infrastructure/services/jsearch-errors';

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const [k, v] = arg.slice(2).split('=');
      flags[k] = v ?? true;
    } else {
      positional.push(arg);
    }
  }
  return { query: positional.join(' ') || 'desenvolvedor backend', flags };
}

async function main() {
  const { query, flags } = parseArgs(process.argv.slice(2));
  const apiKey = process.env.JSEARCH_API_KEY ?? '';
  if (!apiKey) {
    console.error('❌ JSEARCH_API_KEY ausente. Configure no .env antes do smoke test.');
    process.exit(2);
  }

  const service = new JSearchService({ apiKey, cacheTtlMs: 0, timeoutMs: 30_000 });
  console.log(`🔎 Buscando: "${query}" ...`);

  const { vagas, cursor } = await service.search(query, {
    country: String(flags.country ?? 'BR'),
    datePostedDays: flags.days ? Number(flags.days) : 30,
    remote: flags.remote === true,
  });

  console.log(`✅ ${vagas.length} vaga(s) | cursor: ${cursor ?? 'null'}`);
  for (const v of vagas.slice(0, 10)) {
    console.log(
      `- [${v.senioridade}] ${v.titulo} @ ${v.empresa}\n` +
        `    local: ${v.location} | fonte: ${v.source} | salário: ${v.salaryRange ?? '—'}\n` +
        `    apply: ${v.urlApply}`
    );
  }
}

main().catch((err) => {
  if (err instanceof JSearchError) {
    console.error(`❌ JSearchError [${err.code}]${err.statusCode ? ` HTTP ${err.statusCode}` : ''}: ${err.message}`);
  } else {
    console.error('❌ Erro inesperado:', err);
  }
  process.exit(1);
});
