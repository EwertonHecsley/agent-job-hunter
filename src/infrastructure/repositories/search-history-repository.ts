import { eq, desc } from 'drizzle-orm';
import type { Database } from '../../db';
import { searchHistory } from '../../db/schema';

/**
 * SearchHistoryRepository — persistência do histórico de buscas (Sprint 5).
 *
 * Mantém as últimas N buscas por usuário. Simples e focado: não é uma entidade
 * de domínio com regras, apenas um registro de telemetria de uso.
 */

export interface SearchHistoryEntry {
  id: string;
  userId: string;
  keyword: string;
  location?: string;
  company?: string;
  remote: boolean;
  seniority?: string;
  datePosted?: string;
  resultCount: number;
  searchedAt: Date;
}

export interface SaveSearchHistoryInput {
  userId: string;
  keyword: string;
  location?: string;
  company?: string;
  remote?: boolean;
  seniority?: string;
  datePosted?: string;
  resultCount: number;
}

export class SearchHistoryRepository {
  constructor(private readonly db: Database) {}

  private toDomain(row: typeof searchHistory.$inferSelect): SearchHistoryEntry {
    return {
      id: row.id,
      userId: row.user_id,
      keyword: row.keyword,
      location: row.location ?? undefined,
      company: row.company ?? undefined,
      remote: row.remote === 1,
      seniority: row.seniority ?? undefined,
      datePosted: row.date_posted ?? undefined,
      resultCount: row.result_count,
      searchedAt: row.searched_at,
    };
  }

  async save(input: SaveSearchHistoryInput): Promise<SearchHistoryEntry> {
    const [row] = await this.db
      .insert(searchHistory)
      .values({
        id: crypto.randomUUID(),
        user_id: input.userId,
        keyword: input.keyword,
        location: input.location ?? null,
        company: input.company ?? null,
        remote: input.remote ? 1 : 0,
        seniority: input.seniority ?? null,
        date_posted: input.datePosted ?? null,
        result_count: input.resultCount,
      })
      .returning();
    return this.toDomain(row);
  }

  /** Retorna as últimas N buscas do usuário (default 10). */
  async findRecentByUser(userId: string, limit = 10): Promise<SearchHistoryEntry[]> {
    const rows = await this.db
      .select()
      .from(searchHistory)
      .where(eq(searchHistory.user_id, userId))
      .orderBy(desc(searchHistory.searched_at))
      .limit(limit);
    return rows.map((r) => this.toDomain(r));
  }
}
