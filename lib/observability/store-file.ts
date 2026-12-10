import { access, appendFile, constants, mkdir, readdir, readFile, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { DAY_MS, STORED_KINDS, type StoredEvent } from "./types";
import type { StorageStats } from "./store";

/**
 * Armazenamento em arquivos JSONL, um por dia (UTC): events-YYYY-MM-DD.jsonl.
 * Precisa de disco gravável e persistente (VPS, Docker com volume, Railway/Fly com volume).
 * Em hospedagem serverless (ex.: Vercel) o disco some entre execuções: lá vale o modo Neon
 * (store-neon.ts), escolhido automaticamente por store.ts quando há DATABASE_URL.
 *
 * Regra de ouro: observabilidade nunca derruba a requisição. Toda escrita captura o erro.
 */

const FILE_RE = /^events-(\d{4}-\d{2}-\d{2})\.jsonl$/;
const CLEANUP_EVERY_MS = 6 * 3_600_000;
const KNOWN_KINDS: ReadonlySet<string> = new Set(STORED_KINDS);

function dataDir(): string {
  const custom = process.env.OBS_DATA_DIR?.trim();
  return custom ? path.resolve(custom) : path.join(process.cwd(), ".data", "observability");
}

function dayKeyUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

const state = {
  dirReady: false,
  sizes: new Map<string, number>(),
  lastCleanup: 0,
  lastWriteAt: 0,
  dropped: 0,
  lastError: null as string | null,
};

async function fileSize(file: string): Promise<number> {
  try {
    return (await stat(file)).size;
  } catch {
    return 0;
  }
}

async function cleanupOldFiles(now: number, retentionDays: number): Promise<void> {
  if (now - state.lastCleanup < CLEANUP_EVERY_MS) return;
  state.lastCleanup = now;
  const limit = dayKeyUtc(now - retentionDays * DAY_MS);
  try {
    for (const name of await readdir(dataDir())) {
      const match = FILE_RE.exec(name);
      if (match && match[1] < limit) await unlink(path.join(dataDir(), name));
    }
  } catch {
    /* limpeza é oportunista */
  }
}

/** Grava os eventos. Retorna false se foram descartados (disco, limite diário ou erro). */
export async function appendEventsFile(
  events: StoredEvent[],
  now: number,
  maxDayBytes: number,
  retentionDays: number,
): Promise<boolean> {
  if (events.length === 0) return true;
  const day = dayKeyUtc(now);
  const dir = dataDir();
  const file = path.join(dir, `events-${day}.jsonl`);

  try {
    if (!state.dirReady) {
      await mkdir(dir, { recursive: true });
      state.dirReady = true;
    }
    let size = state.sizes.get(day);
    if (size === undefined) {
      size = await fileSize(file);
      state.sizes.set(day, size);
    }
    const payload = `${events.map((event) => JSON.stringify(event)).join("\n")}\n`;
    const bytes = Buffer.byteLength(payload, "utf8");
    if (size + bytes > maxDayBytes) {
      state.dropped += events.length;
      return false;
    }
    await appendFile(file, payload, "utf8");
    state.sizes.set(day, size + bytes);
    state.lastWriteAt = now;
    state.lastError = null;
    await cleanupOldFiles(now, retentionDays);
    return true;
  } catch (error) {
    state.dropped += events.length;
    state.lastError = error instanceof Error ? error.message.slice(0, 200) : "erro desconhecido";
    state.dirReady = false;
    return false;
  }
}

function isStoredEvent(value: unknown): value is StoredEvent {
  if (typeof value !== "object" || value === null) return false;
  const record = value as { t?: unknown; k?: unknown };
  return typeof record.t === "number" && typeof record.k === "string" && KNOWN_KINDS.has(record.k);
}

/** Lê os eventos com from <= t < to, um arquivo por vez, chamando `visit` para cada um. */
export async function forEachEventFile(
  from: number,
  to: number,
  visit: (event: StoredEvent) => void,
): Promise<void> {
  let names: string[];
  try {
    names = await readdir(dataDir());
  } catch {
    return;
  }
  const files = names
    .map((name) => ({ name, match: FILE_RE.exec(name) }))
    .filter((entry): entry is { name: string; match: RegExpExecArray } => entry.match !== null)
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const { name, match } of files) {
    const dayStart = Date.parse(`${match[1]}T00:00:00.000Z`);
    if (Number.isNaN(dayStart) || dayStart + DAY_MS <= from || dayStart >= to) continue;
    let content: string;
    try {
      content = await readFile(path.join(dataDir(), name), "utf8");
    } catch {
      continue;
    }
    for (const line of content.split("\n")) {
      if (!line) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(line);
      } catch {
        continue;
      }
      if (isStoredEvent(parsed) && parsed.t >= from && parsed.t < to) visit(parsed);
    }
  }
}

export async function storageStatsFile(
  retentionDays: number,
  maxDayBytes: number,
): Promise<StorageStats> {
  const dir = dataDir();
  let writable = false;
  try {
    await mkdir(dir, { recursive: true });
    await access(dir, constants.W_OK);
    writable = true;
  } catch {
    writable = false;
  }

  let files = 0;
  let bytes = 0;
  const days: string[] = [];
  try {
    for (const name of await readdir(dir)) {
      const match = FILE_RE.exec(name);
      if (!match) continue;
      files += 1;
      days.push(match[1]);
      bytes += await fileSize(path.join(dir, name));
    }
  } catch {
    /* diretório inexistente: nada a contar */
  }
  days.sort();

  return {
    backend: "file",
    writable,
    files,
    bytes,
    oldestDay: days[0] ?? null,
    newestDay: days[days.length - 1] ?? null,
    droppedSinceStart: state.dropped,
    lastError: state.lastError,
    lastWriteAt: state.lastWriteAt || null,
    retentionDays,
    maxDayBytes,
  };
}
