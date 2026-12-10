import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Conexão com o Postgres da Neon (driver HTTP, ideal para serverless/Vercel).
 * Ativa quando `DATABASE_URL` (ou `POSTGRES_URL`, nome usado pela integração da Vercel) existe.
 * Sem a variável, quem chama cai no modo local (arquivos/memória).
 */

type Sql = NeonQueryFunction<false, false>;

let client: Sql | null | undefined;
let schemaReady: Promise<void> | null = null;

function connectionString(): string | null {
  const url = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
  return url || null;
}

export function hasDatabase(): boolean {
  return connectionString() !== null;
}

function getClient(): Sql | null {
  if (client !== undefined) return client;
  const url = connectionString();
  client = url ? neon(url) : null;
  return client;
}

/** Cria as tabelas na primeira chamada de cada instância (idempotente). */
async function ensureSchema(sql: Sql): Promise<void> {
  await sql`CREATE TABLE IF NOT EXISTS obs_events (
    id bigserial PRIMARY KEY,
    t bigint NOT NULL,
    e jsonb NOT NULL
  )`;
  await sql`CREATE INDEX IF NOT EXISTS obs_events_t_idx ON obs_events (t, id)`;
  await sql`CREATE TABLE IF NOT EXISTS obs_days (
    day date PRIMARY KEY,
    bytes bigint NOT NULL DEFAULT 0,
    events integer NOT NULL DEFAULT 0
  )`;
  await sql`CREATE TABLE IF NOT EXISTS rate_limits (
    key text PRIMARY KEY,
    count integer NOT NULL,
    reset_at bigint NOT NULL
  )`;
}

/** Cliente pronto para uso (com tabelas criadas) ou null quando não há banco configurado. */
export async function db(): Promise<Sql | null> {
  const sql = getClient();
  if (!sql) return null;
  if (!schemaReady) {
    schemaReady = ensureSchema(sql).catch((error: unknown) => {
      schemaReady = null; // tenta de novo na próxima chamada
      throw error;
    });
  }
  await schemaReady;
  return sql;
}
