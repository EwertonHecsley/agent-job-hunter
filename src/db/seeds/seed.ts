import 'dotenv/config';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from '../schema';
import { randomUUID } from 'node:crypto';

/**
 * Seed de dados de teste para desenvolvimento local.
 *
 * Sprint 1 — Infrastructure: `npm run db:seed`.
 *
 * Insere 1 currículo + 3 vagas + 2 matches. Idempotente via onConflictDoNothing.
 */
async function seed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL não definida.');
  }

  const client = postgres(connectionString, { max: 1 });
  const db = drizzle(client, { schema });

  console.log('🌱 Iniciando seed...');

  const curriculoId = randomUUID();
  const userId = 'demo-user';

  // Currículo
  await db
    .insert(schema.curriculum)
    .values({
      id: curriculoId,
      user_id: userId,
      nome_completo: 'João Silva',
      email: 'joao.silva@example.com',
      telefone: '+55 11 99999-0000',
      resumo_profissional:
        'Desenvolvedor fullstack com 5 anos de experiência em Node.js, TypeScript e React.',
      experiencias: [
        {
          empresa: 'Tech Corp',
          cargo: 'Desenvolvedor Fullstack',
          inicio: '2020-01',
          fim: '2024-06',
          descricao: 'Desenvolvimento de APIs e aplicações web.',
        },
      ],
      educacao: [
        {
          instituicao: 'USP',
          curso: 'Ciência da Computação',
          grau: 'Bacharelado',
          inicio: '2015',
          fim: '2019',
        },
      ],
      habilidades: ['TypeScript', 'Node.js', 'React', 'PostgreSQL', 'Docker'],
      idiomas: [
        { idioma: 'Português', nivel: 'Nativo' },
        { idioma: 'Inglês', nivel: 'Avançado' },
      ],
      formacao_academica: 'Bacharelado em Ciência da Computação',
    })
    .onConflictDoNothing();

  // Vagas
  const vagasData = [
    {
      id: randomUUID(),
      titulo: 'Desenvolvedor Backend Sênior',
      empresa: 'Startup X',
      descricao: 'Buscamos dev backend sênior com Node.js e TypeScript.',
      local: 'São Paulo, SP',
      tipo_contrato: 'CLT',
      senioridade: 'Senior',
      url_apply: 'https://example.com/vagas/1',
      source: 'jsearch',
      data_postagem: new Date(),
      salary_range: 'R$ 12.000 - R$ 18.000',
      keywords: ['Node.js', 'TypeScript', 'PostgreSQL'],
      location: 'São Paulo, BR',
    },
    {
      id: randomUUID(),
      titulo: 'Desenvolvedor Fullstack Pleno',
      empresa: 'Fintech Y',
      descricao: 'Vaga fullstack remota com React e Node.js.',
      local: 'Remoto',
      tipo_contrato: 'PJ',
      senioridade: 'Pleno',
      url_apply: 'https://example.com/vagas/2',
      source: 'jsearch',
      data_postagem: new Date(),
      salary_range: 'R$ 8.000 - R$ 12.000',
      keywords: ['React', 'Node.js', 'TypeScript'],
      location: 'Remoto, BR',
    },
    {
      id: randomUUID(),
      titulo: 'Engenheiro de Software Staff',
      empresa: 'BigTech Z',
      descricao: 'Liderança técnica em sistemas distribuídos.',
      local: 'Rio de Janeiro, RJ',
      tipo_contrato: 'CLT',
      senioridade: 'Staff',
      url_apply: 'https://example.com/vagas/3',
      source: 'linkedin',
      data_postagem: new Date(),
      salary_range: 'R$ 25.000 - R$ 35.000',
      keywords: ['Go', 'Kubernetes', 'Sistemas Distribuídos'],
      location: 'Rio de Janeiro, BR',
    },
  ];

  await db.insert(schema.vagas).values(vagasData).onConflictDoNothing();

  // Matches
  await db
    .insert(schema.matches)
    .values([
      {
        id: randomUUID(),
        vaga_id: vagasData[0].id,
        curriculo_id: curriculoId,
        score: 85,
        justificativa: 'Alta compatibilidade: stack Node.js/TypeScript alinhada.',
        gaps: ['Liderança de equipe'],
        skills_match: ['Node.js', 'TypeScript', 'PostgreSQL'],
        analisado_em: new Date(),
      },
      {
        id: randomUUID(),
        vaga_id: vagasData[1].id,
        curriculo_id: curriculoId,
        score: 72,
        justificativa: 'Boa compatibilidade fullstack, senioridade abaixo.',
        gaps: ['PJ apenas'],
        skills_match: ['React', 'Node.js', 'TypeScript'],
        analisado_em: new Date(),
      },
    ])
    .onConflictDoNothing();

  console.log('✅ Seed concluído: 1 currículo, 3 vagas, 2 matches.');
  await client.end();
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Seed falhou:', err);
    process.exit(1);
  });
