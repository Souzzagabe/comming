/**
 * Tipos e constantes compartilhados entre coleta (cliente), ingestão (servidor) e painel.
 * Sem dependências: pode ser importado por qualquer camada.
 */

export const SECTIONS = ["sobre", "sites", "experiencia", "case", "servicos", "contato"] as const;
export type SectionId = (typeof SECTIONS)[number];

export const VITALS = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
export type VitalName = (typeof VITALS)[number];

export const CTA_ACTIONS = ["start", "email", "whatsapp"] as const;
export type CtaAction = (typeof CTA_ACTIONS)[number];

export const LANGS = ["pt", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** m = celular, t = tablet, d = desktop */
export type DeviceClass = "m" | "t" | "d";
export type BrowserCode = "chrome" | "safari" | "firefox" | "edge" | "opera" | "other";

/** Evento como o navegador envia (chaves curtas, sem dados pessoais). */
export type WireEvent =
  | { k: "pv"; p: string; r?: string }
  | { k: "vital"; n: VitalName; x: number; p: string }
  | { k: "err"; m: string; s?: string; p: string }
  | { k: "sig"; gl: boolean; rm: boolean; ld?: number }
  | { k: "scr"; s: SectionId }
  | { k: "cta"; a: CtaAction }
  | { k: "lang"; l: Lang };

interface StoredBase {
  /** instante de recebimento no servidor (epoch ms) */
  t: number;
  /** identificador diário irreversível do visitante (HMAC de dia + IP + user agent) */
  v: string;
  d: DeviceClass;
  b: BrowserCode;
}

/** Linha gravada em disco (JSONL). */
export type StoredEvent =
  | (StoredBase & { k: "pv"; p: string; r: string })
  | (StoredBase & { k: "vital"; n: VitalName; x: number; p: string })
  | (StoredBase & { k: "err"; m: string; s: string; p: string })
  | (StoredBase & { k: "sig"; gl: boolean; rm: boolean; ld: number | null })
  | (StoredBase & { k: "scr"; s: SectionId })
  | (StoredBase & { k: "cta"; a: CtaAction })
  | (StoredBase & { k: "lang"; l: Lang })
  | { t: number; k: "auth"; o: "ok" | "fail" | "locked" };

export const STORED_KINDS = ["pv", "vital", "err", "sig", "scr", "cta", "lang", "auth"] as const;

export type Rating = "good" | "ni" | "poor";

/** Limites oficiais do Core Web Vitals (ms; CLS sem unidade). */
export const VITAL_THRESHOLDS: Record<VitalName, { good: number; poor: number }> = {
  LCP: { good: 2500, poor: 4000 },
  INP: { good: 200, poor: 500 },
  CLS: { good: 0.1, poor: 0.25 },
  FCP: { good: 1800, poor: 3000 },
  TTFB: { good: 800, poor: 1800 },
};

export function rateVital(name: VitalName, value: number): Rating {
  const limit = VITAL_THRESHOLDS[name];
  if (value <= limit.good) return "good";
  if (value <= limit.poor) return "ni";
  return "poor";
}

export type RangeKey = "24h" | "7d" | "30d";

export function parseRange(value: unknown): RangeKey {
  return value === "7d" || value === "30d" ? value : "24h";
}

export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;
export const TIME_ZONE = "America/Sao_Paulo";
