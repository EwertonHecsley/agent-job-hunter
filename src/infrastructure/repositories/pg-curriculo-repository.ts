import { eq } from 'drizzle-orm';
import type { Database } from '../../db';
import { curriculum } from '../../db/schema';
import { Curriculo, CurriculoProps } from '../../domain/entities/curriculo';
import { ICurriculoRepository } from '../../domain/repositories/icurriculo-repository';

/**
 * PgCurriculoRepository - Implementação concreta de ICurriculoRepository para PostgreSQL.
 *
 * Sprint 1 — Infrastructure Layer (Adapter).
 */
export class PgCurriculoRepository implements ICurriculoRepository {
  constructor(private readonly db: Database) {}

  private toDomain(row: typeof curriculum.$inferSelect): Curriculo {
    const props: CurriculoProps = {
      id: row.id,
      userId: row.user_id,
      nomeCompleto: row.nome_completo,
      email: row.email,
      telefone: row.telefone ?? undefined,
      resumoProfissional: row.resumo_profissional ?? undefined,
      experiencias: row.experiencias ?? [],
      educacao: row.educacao ?? [],
      habilidades: row.habilidades ?? [],
      idiomas: row.idiomas ?? [],
      formacaoAcademica: row.formacao_academica ?? undefined,
    };
    return Curriculo.create(props);
  }

  private toRow(c: Curriculo): typeof curriculum.$inferInsert {
    const p = c.toPlain();
    return {
      id: p.id,
      user_id: p.userId,
      nome_completo: p.nomeCompleto,
      email: p.email,
      telefone: p.telefone ?? null,
      resumo_profissional: p.resumoProfissional ?? null,
      experiencias: p.experiencias,
      educacao: p.educacao,
      habilidades: p.habilidades,
      idiomas: p.idiomas,
      formacao_academica: p.formacaoAcademica ?? null,
    };
  }

  async findById(id: string): Promise<Curriculo | null> {
    const rows = await this.db
      .select()
      .from(curriculum)
      .where(eq(curriculum.id, id))
      .limit(1);
    return rows[0] ? this.toDomain(rows[0]) : null;
  }

  async findByIdUser(userId: string): Promise<Curriculo | null> {
    const rows = await this.db
      .select()
      .from(curriculum)
      .where(eq(curriculum.user_id, userId))
      .limit(1);
    return rows[0] ? this.toDomain(rows[0]) : null;
  }

  async save(c: Curriculo): Promise<Curriculo> {
    const row = this.toRow(c);
    const [saved] = await this.db
      .insert(curriculum)
      .values(row)
      .onConflictDoUpdate({
        target: curriculum.user_id,
        set: {
          nome_completo: row.nome_completo,
          email: row.email,
          telefone: row.telefone,
          resumo_profissional: row.resumo_profissional,
          experiencias: row.experiencias,
          educacao: row.educacao,
          habilidades: row.habilidades,
          idiomas: row.idiomas,
          formacao_academica: row.formacao_academica,
          updated_at: new Date(),
        },
      })
      .returning();
    return this.toDomain(saved);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(curriculum).where(eq(curriculum.id, id));
  }

  async existsByUserId(userId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: curriculum.id })
      .from(curriculum)
      .where(eq(curriculum.user_id, userId))
      .limit(1);
    return rows.length > 0;
  }
}
