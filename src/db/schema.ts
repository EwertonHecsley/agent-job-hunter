import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

/**
 * Vaga - Entidade de domínio representando uma vaga de emprego.
 *
 * Sprint 1 — Domain/Infrastructure: tabela `vagas`.
 */
export const vagas = pgTable(
  'vagas',
  {
    id: text('id').primaryKey(),
    titulo: text('titulo').notNull(),
    empresa: text('empresa').notNull(),
    descricao: text('descricao').notNull(),
    local: text('local').notNull(),
    tipo_contrato: text('tipo_contrato').notNull(), // CLT, PJ, Freelance...
    senioridade: text('senioridade').notNull(), // junior | pleno | senior | lead | staff | principal | manager
    url_apply: text('url_apply').notNull(),
    source: text('source').notNull(), // jsearch | linkedin | indeed | glassdoor
    data_postagem: timestamp('data_postagem', { mode: 'date' }).notNull(),
    salary_range: text('salary_range'),
    keywords: jsonb('keywords').$type<string[]>().default([]),
    location: text('location').notNull(),
    created_at: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (table) => ({
    sourceIdx: index('vagas_source_idx').on(table.source),
    senioridadeIdx: index('vagas_senioridade_idx').on(table.senioridade),
    dataPostagemIdx: index('vagas_data_postagem_idx').on(table.data_postagem),
  })
);

/**
 * Curriculo - Entidade de domínio representando o currículo do usuário.
 *
 * Sprint 1 — Domain/Infrastructure: tabela `curriculum`.
 */
export const curriculum = pgTable(
  'curriculum',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    nome_completo: text('nome_completo').notNull(),
    email: text('email').notNull(),
    telefone: text('telefone'),
    resumo_profissional: text('resumo_profissional'),
    experiencias: jsonb('experiencias')
      .$type<
        Array<{
          empresa: string;
          cargo: string;
          inicio: string;
          fim?: string;
          descricao?: string;
        }>
      >()
      .default([]),
    educacao: jsonb('educacao')
      .$type<
        Array<{
          instituicao: string;
          curso: string;
          grau: string;
          inicio?: string;
          fim?: string;
        }>
      >()
      .default([]),
    habilidades: jsonb('habilidades').$type<string[]>().default([]),
    idiomas: jsonb('idiomas')
      .$type<Array<{ idioma: string; nivel: string }>>()
      .default([]),
    formacao_academica: text('formacao_academica'),
    created_at: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: uniqueIndex('curriculum_user_id_idx').on(table.user_id),
  })
);

/**
 * Match - Entidade de domínio representando a análise IA de uma vaga contra um currículo.
 *
 * Sprint 1 — Domain/Infrastructure: tabela `matches`.
 */
export const matches = pgTable(
  'matches',
  {
    id: text('id').primaryKey(),
    vaga_id: text('vaga_id')
      .notNull()
      .references(() => vagas.id, { onDelete: 'cascade' }),
    curriculo_id: text('curriculo_id')
      .notNull()
      .references(() => curriculum.id, { onDelete: 'cascade' }),
    score: integer('score').notNull(), // 0-100
    justificativa: text('justificativa').notNull(),
    gaps: jsonb('gaps').$type<string[]>().default([]),
    skills_match: jsonb('skills_match').$type<string[]>().default([]),
    analisado_em: timestamp('analisado_em', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
    created_at: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (table) => ({
    vagaIdIdx: index('matches_vaga_id_idx').on(table.vaga_id),
    curriculoIdIdx: index('matches_curriculo_id_idx').on(table.curriculo_id),
    // Cache de matches: uma combinação vaga+currículo é única
    vagaCurriculoIdx: uniqueIndex('matches_vaga_curriculo_idx').on(
      table.vaga_id,
      table.curriculo_id
    ),
  })
);

/**
 * SearchHistory - Histórico de buscas realizadas pelo usuário (Sprint 5).
 *
 * Guarda os filtros usados e a contagem de resultados, para exibir as últimas
 * buscas e permitir reexecutá-las.
 */
export const searchHistory = pgTable(
  'search_history',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    keyword: text('keyword').notNull(),
    location: text('location'),
    company: text('company'),
    remote: integer('remote').notNull().default(0), // 0/1 (boolean portável)
    seniority: text('seniority'),
    date_posted: text('date_posted'),
    result_count: integer('result_count').notNull().default(0),
    searched_at: timestamp('searched_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index('search_history_user_id_idx').on(table.user_id),
    searchedAtIdx: index('search_history_searched_at_idx').on(table.searched_at),
  })
);

// Tipos inferidos do schema (usados pela camada de infraestrutura)
export type VagaRow = typeof vagas.$inferSelect;
export type VagaInsert = typeof vagas.$inferInsert;
export type CurriculoRow = typeof curriculum.$inferSelect;
export type CurriculoInsert = typeof curriculum.$inferInsert;
export type MatchRow = typeof matches.$inferSelect;
export type MatchInsert = typeof matches.$inferInsert;
export type SearchHistoryRow = typeof searchHistory.$inferSelect;
export type SearchHistoryInsert = typeof searchHistory.$inferInsert;
