import { TIME_ZONE, type DeviceClass, type VitalName } from "@/lib/observability/types";

const integer = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const fmtInt = (value: number) => integer.format(Math.round(value));

export function fmtDec(value: number, digits = 1): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtMs(ms: number | null): string {
  if (ms === null) return "—";
  return ms >= 1000 ? `${fmtDec(ms / 1000, 1)} s` : `${Math.round(ms)} ms`;
}

export function fmtVital(name: VitalName, value: number | null): string {
  if (value === null) return "—";
  return name === "CLS" ? fmtDec(value, 2) : fmtMs(value);
}

export function fmtPct(part: number, total: number): string {
  return total > 0 ? `${fmtDec((part / total) * 100, part / total >= 0.1 ? 0 : 1)}%` : "—";
}

export function fmtDateTime(ms: number | null): string {
  return ms === null ? "—" : dateTime.format(new Date(ms));
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${fmtDec(bytes / 1024, 1)} KB`;
  return `${fmtDec(bytes / (1024 * 1024), 1)} MB`;
}

export function fmtDuration(seconds: number): string {
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} h`;
  return `${Math.floor(seconds / 86_400)} d`;
}

export type Tone = "good" | "bad" | "flat" | "none";

/** Variação contra o período anterior. `upIsGood` indica se subir é bom (visitas) ou ruim (erros). */
export function delta(
  value: number | null,
  prev: number | null,
  upIsGood: boolean,
): { text: string; tone: Tone } {
  if (value === null || prev === null || prev === 0) return { text: "sem base de comparação", tone: "none" };
  const change = ((value - prev) / prev) * 100;
  if (Math.abs(change) < 0.5) return { text: "estável", tone: "flat" };
  const text = `${change > 0 ? "+" : "−"}${fmtDec(Math.abs(change), 0)}%`;
  return { text, tone: change > 0 === upIsGood ? "good" : "bad" };
}

export const DEVICE_LABEL: Record<DeviceClass, string> = {
  m: "Celular",
  t: "Tablet",
  d: "Desktop",
};

export const BROWSER_LABEL: Record<string, string> = {
  chrome: "Chrome",
  safari: "Safari",
  firefox: "Firefox",
  edge: "Edge",
  opera: "Opera",
  other: "Outros",
};

export const SECTION_LABEL: Record<string, string> = {
  sobre: "Sobre",
  sites: "Sites p/ negócios",
  experiencia: "Experiência",
  case: "Case GSEC",
  servicos: "Serviços",
  contato: "Contato",
};
