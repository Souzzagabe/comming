import { db } from "@/lib/db/neon";

/**
 * Limitador de janela fixa.
 *  - Com banco (Neon): a contagem é compartilhada entre todas as instâncias serverless.
 *  - Sem banco (dev/VPS): contagem em memória, vale por processo.
 * Se o banco falhar, cai para a memória: serve de freio contra abuso, não de garantia absoluta.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

function purgeExpired(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function incrementMemory(key: string, windowMs: number, now: number): number {
  if (buckets.size >= MAX_KEYS) purgeExpired(now);
  if (buckets.size >= MAX_KEYS) buckets.clear();

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return 1;
  }
  current.count += 1;
  return current.count;
}

function peekMemory(key: string, now: number): number {
  const current = buckets.get(key);
  return current && current.resetAt > now ? current.count : 0;
}

/** Soma 1 à chave e devolve a contagem atual da janela. */
export async function increment(key: string, windowMs: number, now = Date.now()): Promise<number> {
  try {
    const sql = await db();
    if (sql) {
      const resetAt = now + windowMs;
      const [row] = await sql`
        INSERT INTO rate_limits (key, count, reset_at) VALUES (${key}, 1, ${resetAt})
        ON CONFLICT (key) DO UPDATE SET
          count = CASE WHEN rate_limits.reset_at <= ${now} THEN 1 ELSE rate_limits.count + 1 END,
          reset_at = CASE WHEN rate_limits.reset_at <= ${now} THEN ${resetAt} ELSE rate_limits.reset_at END
        RETURNING count`;
      return Number(row?.count ?? 1);
    }
  } catch {
    /* cai para a memória */
  }
  return incrementMemory(key, windowMs, now);
}

/** Contagem atual sem somar. */
export async function peek(key: string, now = Date.now()): Promise<number> {
  try {
    const sql = await db();
    if (sql) {
      const [row] = await sql`
        SELECT count FROM rate_limits WHERE key = ${key} AND reset_at > ${now}`;
      return Number(row?.count ?? 0);
    }
  } catch {
    /* cai para a memória */
  }
  return peekMemory(key, now);
}

export async function reset(key: string): Promise<void> {
  buckets.delete(key);
  try {
    const sql = await db();
    if (sql) await sql`DELETE FROM rate_limits WHERE key = ${key}`;
  } catch {
    /* sem banco: a memória já foi limpa */
  }
}
