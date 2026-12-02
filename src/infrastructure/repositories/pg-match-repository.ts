import { eq, and, desc } from 'drizzle-orm';
import type { Database } from '../../db';
import { matches } from '../../db/schema';
import { Match, MatchProps } from '../../domain/entities/match';
import { IMatchRepository } from '../../domain/repositories/imatch-repository';

/**
 * PgMatchRepository - Implementação concreta de IMatchRepository para PostgreSQL.
 *
 * Sprint 1 — Infrastructure Layer (Adapter).
 */
export class PgMatchRepository implements IMatchRepository {
  constructor(private readonly db: Database) {}

  private toDomain(row: typeof matches.$inferSelect): Match {
    const props: MatchProps = {
      id: row.id,
      vagaId: row.vaga_id,
      curriculoId: row.curriculo_id,
      score: row.score,
      justificativa: row.justificativa,
      gaps: row.gaps ?? [],
      skillsMatch: row.skills_match ?? [],
      analisadoEm: row.analisado_em,
    };
    return Match.create(props);
  }

  private toRow(m: Match): typeof matches.$inferInsert {
    const p = m.toPlain();
    return {
      id: p.id,
      vaga_id: p.vagaId,
      curriculo_id: p.curriculoId,
      score: p.score,
      justificativa: p.justificativa,
      gaps: p.gaps,
      skills_match: p.skillsMatch,
      analisado_em: p.analisadoEm,
    };
  }

  async findByVagaId(vagaId: string): Promise<Match | null> {
    const rows = await this.db
      .select()
      .from(matches)
      .where(eq(matches.vaga_id, vagaId))
      .limit(1);
    return rows[0] ? this.toDomain(rows[0]) : null;
  }

  async findByCurriculoId(curriculoId: string): Promise<Match[]> {
    const rows = await this.db
      .select()
      .from(matches)
      .where(eq(matches.curriculo_id, curriculoId));
    return rows.map((r) => this.toDomain(r));
  }

  async findByVagaAndCurriculo(
    vagaId: string,
    curriculoId: string
  ): Promise<Match | null> {
    const rows = await this.db
      .select()
      .from(matches)
      .where(and(eq(matches.vaga_id, vagaId), eq(matches.curriculo_id, curriculoId)))
      .limit(1);
    return rows[0] ? this.toDomain(rows[0]) : null;
  }

  async save(m: Match): Promise<Match> {
    const row = this.toRow(m);
    const [saved] = await this.db
      .insert(matches)
      .values(row)
      .onConflictDoUpdate({
        target: [matches.vaga_id, matches.curriculo_id],
        set: {
          score: row.score,
          justificativa: row.justificativa,
          gaps: row.gaps,
          skills_match: row.skills_match,
          analisado_em: row.analisado_em,
        },
      })
      .returning();
    return this.toDomain(saved);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(matches).where(eq(matches.id, id));
  }

  async findByCurriculoIdOrderedByScore(curriculoId: string): Promise<Match[]> {
    const rows = await this.db
      .select()
      .from(matches)
      .where(eq(matches.curriculo_id, curriculoId))
      .orderBy(desc(matches.score));
    return rows.map((r) => this.toDomain(r));
  }
}
