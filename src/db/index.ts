import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

/**
 * Conexão com PostgreSQL via Drizzle ORM.
 *
 * Sprint 1 — Infrastructure Layer.
 *
 * Usa um singleton para evitar múltiplas conexões em dev (hot reload do Next.js).
 */

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL não definida. Copie .env.example para .env.');
}

// Em desenvolvimento, reaproveita a conexão entre hot reloads.
const globalForDb = globalThis as unknown as {
  __pgClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.__pgClient ??
  postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__pgClient = client;
}

export const db = drizzle(client, { schema });

export type Database = typeof db;

export { schema };
