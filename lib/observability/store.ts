import { hasDatabase } from "@/lib/db/neon";
import { appendEventsFile, forEachEventFile, storageStatsFile } from "./store-file";
import { appendEventsNeon, forEachEventNeon, storageStatsNeon } from "./store-neon";
import type { StoredEvent } from "./types";

/**
 * Fachada do armazenamento das medições. Escolhe o modo pelo ambiente:
 *  - `DATABASE_URL`/`POSTGRES_URL` definida: Postgres da Neon (produção na Vercel);
 *  - sem banco: arquivos JSONL em `.data/observability` (dev local ou VPS com disco).
 *
 * Regra de ouro: observabilidade nunca derruba a requisição. Toda escrita captura o erro.
 */

export interface StorageStats {
  backend: "neon" | "file";
  writable: boolean;
  /** Dias com dados guardados (no modo arquivo, um arquivo por dia). */
  files: number;
  bytes: number;
  oldestDay: string | null;
  newestDay: string | null;
  droppedSinceStart: number;
  lastError: string | null;
  lastWriteAt: number | null;
  retentionDays: number;
  maxDayBytes: number;
}

export function retentionDays(): number {
  const value = Number(process.env.OBS_RETENTION_DAYS);
  if (!Number.isFinite(value) || value <= 0) return 65;
  return Math.min(365, Math.max(7, Math.floor(value)));
}

/** Padrão: 2 MB/dia no banco (cabe folgado nos 0,5 GB do plano grátis da Neon), 4 MB/dia em arquivo. */
export function maxDayBytes(): number {
  const value = Number(process.env.OBS_MAX_DAY_BYTES);
  if (Number.isFinite(value) && value > 0) return value;
  return hasDatabase() ? 2 * 1024 * 1024 : 4 * 1024 * 1024;
}

/** Grava os eventos. Retorna false se foram descartados (limite diário ou erro). */
export async function appendEvents(events: StoredEvent[], now = Date.now()): Promise<boolean> {
  return hasDatabase()
    ? appendEventsNeon(events, now, maxDayBytes(), retentionDays())
    : appendEventsFile(events, now, maxDayBytes(), retentionDays());
}

/** Lê os eventos com from <= t < to, chamando `visit` para cada um, em ordem de tempo. */
export async function forEachEvent(
  from: number,
  to: number,
  visit: (event: StoredEvent) => void,
): Promise<void> {
  return hasDatabase() ? forEachEventNeon(from, to, visit) : forEachEventFile(from, to, visit);
}

export async function storageStats(): Promise<StorageStats> {
  return hasDatabase()
    ? storageStatsNeon(retentionDays(), maxDayBytes())
    : storageStatsFile(retentionDays(), maxDayBytes());
}
