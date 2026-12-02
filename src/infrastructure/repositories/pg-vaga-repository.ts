import { eq, and, ilike, gte, desc, sql } from 'drizzle-orm';
import type { Database } from '../../db';
import { vagas } from '../../db/schema';
import { Vaga, VagaProps } from '../../domain/entities/vaga';
import { IVagaRepository } from '../../domain/repositories/ivaga-repository';

/**
 * PgVagaRepository - Implementação concreta de IVagaRepository para PostgreSQL.
 *
 * Sprint 1 — Infrastructure Layer (Adapter).
 */
export class PgVagaRepository implements IVagaRepository {
  constructor(private readonly db: Database) {}

  private toDomain(row: typeof vagas.$inferSelect): Vaga {
    const props: VagaProps = {
      id: row.id,
      titulo: row.titulo,
      empresa: row.empresa,
      descricao: row.descricao,
      local: row.local,
      tipoContrato: row.tipo_contrato,
      senioridade: row.senioridade,
      urlApply: row.url_apply,
      source: row.source,
      dataPostagem: row.data_postagem,
      salaryRange: row.salary_range ?? undefined,
      keywords: row.keywords ?? [],
      location: row.location,
    };
    return Vaga.create(props);
  }

  private toRow(vaga: Vaga): typeof vagas.$inferInsert {
    const p = vaga.toPlain();
    return {
      id: p.id,
      titulo: p.titulo,
      empresa: p.empresa,
      descricao: p.descricao,
      local: p.local,
      tipo_contrato: p.tipoContrato,
      senioridade: p.senioridade,
      url_apply: p.urlApply,
      source: p.source,
      data_postagem: p.dataPostagem,
      salary_range: p.salaryRange ?? null,
      keywords: p.keywords,
      location: p.location,
    };
  }

  async findById(id: string): Promise<Vaga | null> {
    const rows = await this.db.select().from(vagas).where(eq(vagas.id, id)).limit(1);
    return rows[0] ? this.toDomain(rows[0]) : null;
  }

  async findByCriteria(params: {
    query?: string;
    location?: string;
    remote?: boolean;
    senioridade?: string;
    empresa?: string;
    dataPostagem?: Date;
    source?: string;
  }): Promise<Vaga[]> {
    const conditions = [];

    if (params.query) {
      conditions.push(
        sql`(${vagas.titulo} ILIKE ${'%' + params.query + '%'} OR ${vagas.descricao} ILIKE ${'%' + params.query + '%'})`
      );
    }
    if (params.location) {
      conditions.push(ilike(vagas.location, `%${params.location}%`));
    }
    if (params.remote === true) {
      conditions.push(ilike(vagas.local, '%remoto%'));
    }
    if (params.senioridade) {
      conditions.push(eq(vagas.senioridade, params.senioridade));
    }
    if (params.empresa) {
      conditions.push(ilike(vagas.empresa, `%${params.empresa}%`));
    }
    if (params.dataPostagem) {
      conditions.push(gte(vagas.data_postagem, params.dataPostagem));
    }
    if (params.source) {
      conditions.push(eq(vagas.source, params.source));
    }

    const rows =
      conditions.length > 0
        ? await this.db
            .select()
            .from(vagas)
            .where(and(...conditions))
            .orderBy(desc(vagas.data_postagem))
        : await this.db.select().from(vagas).orderBy(desc(vagas.data_postagem));

    return rows.map((r) => this.toDomain(r));
  }

  async save(vaga: Vaga): Promise<Vaga> {
    const row = this.toRow(vaga);
    const [saved] = await this.db
      .insert(vagas)
      .values(row)
      .onConflictDoUpdate({
        target: vagas.id,
        set: {
          titulo: row.titulo,
          empresa: row.empresa,
          descricao: row.descricao,
          local: row.local,
          tipo_contrato: row.tipo_contrato,
          senioridade: row.senioridade,
          url_apply: row.url_apply,
          source: row.source,
          data_postagem: row.data_postagem,
          salary_range: row.salary_range,
          keywords: row.keywords,
          location: row.location,
          updated_at: new Date(),
        },
      })
      .returning();
    return this.toDomain(saved);
  }

  async findAll(params?: { limit?: number; offset?: number }): Promise<Vaga[]> {
    const rows = await this.db
      .select()
      .from(vagas)
      .orderBy(desc(vagas.data_postagem))
      .limit(params?.limit ?? 100)
      .offset(params?.offset ?? 0);
    return rows.map((r) => this.toDomain(r));
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(vagas).where(eq(vagas.id, id));
  }

  async getUniqueKeywords(): Promise<string[]> {
    const rows = await this.db
      .select({ keyword: sql<string>`jsonb_array_elements_text(${vagas.keywords})` })
      .from(vagas);
    return [...new Set(rows.map((r) => r.keyword))];
  }
}
