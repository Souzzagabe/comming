import { db } from "@/lib/db/neon";
import { DAY_MS, STORED_KINDS, type StoredEvent } from "./types";
import type { StorageStats } from "./store";

/**
 * Armazenamento no Postgres da Neon. Mesmo contrato do modo em arquivos:
 * limite de bytes por dia (UTC), retenção em dias e "nunca derrubar a requisição".
 */

const CLEANUP_EVERY_MS = 6 * 3_600_000;
const PAGE_SIZE = 5000;
const KNOWN_KINDS: ReadonlySet<string> = new Set(STORED_KINDS);

const state = {
  lastCleanup: 0,
  lastWriteAt: 0,
  dropped: 0,
  lastError: null as string | null,
};

function dayKeyUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 200) : "erro desconhecido";
}

async function cleanup(now: number, retentionDays: number): Promise<void> {
  if (now - state.lastCleanup < CLEANUP_EVERY_MS) return;
  state.lastCleanup = now;
  try {
    const sql = await db();
    if (!sql) return;
    const limitMs = now - retentionDays * DAY_MS;
    await sql`DELETE FROM obs_events WHERE t < ${limitMs}`;
    await sql`DELETE FROM obs_days WHERE day < ${dayKeyUtc(limitMs)}::date`;
    await sql`DELETE FROM rate_limits WHERE reset_at < ${now}`;
  } catch {
    /* limpeza é oportunista */
  }
}

export async function appendEventsNeon(
  events: StoredEvent[],
  now: number,
  maxDayBytes: number,
  retentionDays: number,
): Promise<boolean> {
  if (events.length === 0) return true;
  const payload = events.map((event) => JSON.stringify(event));
  const bytes = payload.reduce((sum, line) => sum + Buffer.byteLength(line, "utf8") + 1, 0);
  const rows = JSON.stringify(events.map((event) => ({ t: event.t, e: event })));

  try {
    const sql = await db();
    if (!sql) throw new Error("banco não configurado");
    // Uma única instrução: só grava os eventos se a cota do dia comportar (atômico entre instâncias).
    const result = await sql`
      WITH quota AS (
        INSERT INTO obs_days (day, bytes, events)
        VALUES (${dayKeyUtc(now)}::date, ${bytes}, ${events.length})
        ON CONFLICT (day) DO UPDATE
          SET bytes = obs_days.bytes + EXCLUDED.bytes,
              events = obs_days.events + EXCLUDED.events
          WHERE obs_days.bytes + EXCLUDED.bytes <= ${maxDayBytes}
        RETURNING day
      )
      INSERT INTO obs_events (t, e)
      SELECT r.t, r.e
      FROM jsonb_to_recordset(${rows}::jsonb) AS r(t bigint, e jsonb), quota
      RETURNING id`;
    if (result.length === 0) {
      state.dropped += events.length;
      return false;
    }
    state.lastWriteAt = now;
    state.lastError = null;
    await cleanup(now, retentionDays);
    return true;
  } catch (error) {
    state.dropped += events.length;
    state.lastError = errorText(error);
    return false;
  }
}

function isStoredEvent(value: unknown): value is StoredEvent {
  if (typeof value !== "object" || value === null) return false;
  const record = value as { t?: unknown; k?: unknown };
  return typeof record.t === "number" && typeof record.k === "string" && KNOWN_KINDS.has(record.k);
}

/** Lê em páginas (paginação por chave) para não trazer tudo de uma vez. */
export async function forEachEventNeon(
  from: number,
  to: number,
  visit: (event: StoredEvent) => void,
): Promise<void> {
  let sql;
  try {
    sql = await db();
  } catch (error) {
    state.lastError = errorText(error);
    return;
  }
  if (!sql) return;

  let lastT = from - 1;
  let lastId = 0;
  for (;;) {
    let page: Record<string, unknown>[];
    try {
      page = await sql`
        SELECT id, t, e FROM obs_events
        WHERE t >= ${from} AND t < ${to} AND (t, id) > (${lastT}, ${lastId})
        ORDER BY t, id
        LIMIT ${PAGE_SIZE}`;
    } catch (error) {
      state.lastError = errorText(error);
      return;
    }
    for (const row of page) {
      if (isStoredEvent(row.e)) visit(row.e);
    }
    if (page.length < PAGE_SIZE) return;
    const last = page[page.length - 1];
    lastT = Number(last.t);
    lastId = Number(last.id);
  }
}

export async function storageStatsNeon(
  retentionDays: number,
  maxDayBytes: number,
): Promise<StorageStats> {
  let writable = false;
  let files = 0;
  let bytes = 0;
  let oldestDay: string | null = null;
  let newestDay: string | null = null;
  try {
    const sql = await db();
    if (sql) {
      const [days] = await sql`
        SELECT count(*)::int AS days,
               min(day)::text AS oldest,
               max(day)::text AS newest
        FROM obs_days`;
      const [size] = await sql`
        SELECT (pg_total_relation_size('obs_events') + pg_total_relation_size('obs_days'))::bigint AS bytes`;
      writable = true;
      files = Number(days?.days ?? 0);
      oldestDay = (days?.oldest as string | null) ?? null;
      newestDay = (days?.newest as string | null) ?? null;
      bytes = Number(size?.bytes ?? 0);
    }
  } catch (error) {
    state.lastError = errorText(error);
  }

  return {
    backend: "neon",
    writable,
    files,
    bytes,
    oldestDay,
    newestDay,
    droppedSinceStart: state.dropped,
    lastError: state.lastError,
    lastWriteAt: state.lastWriteAt || null,
    retentionDays,
    maxDayBytes,
  };
}
