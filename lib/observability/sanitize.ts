import {
  CTA_ACTIONS,
  LANGS,
  SECTIONS,
  VITALS,
  type BrowserCode,
  type DeviceClass,
  type WireEvent,
} from "./types";

export const MAX_BODY_BYTES = 8192;
export const MAX_EVENTS_PER_BATCH = 20;

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
const URL_RE = /https?:\/\/[^\s)'"]+/gi;
const LONG_TOKEN_RE = /\b[0-9a-f]{24,}\b/gi;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function stripControlChars(value: string): string {
  let out = "";
  for (const char of value) {
    const code = char.charCodeAt(0);
    out += code < 32 || code === 127 ? " " : char;
  }
  return out;
}

export function parseUserAgent(ua: string): { d: DeviceClass; b: BrowserCode } {
  const isTablet = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const isMobile = /Mobi|iPhone|iPod|Android/i.test(ua);
  const d: DeviceClass = isTablet ? "t" : isMobile ? "m" : "d";

  let b: BrowserCode = "other";
  if (/Edg\/|EdgA\/|EdgiOS\//.test(ua)) b = "edge";
  else if (/OPR\/|Opera/.test(ua)) b = "opera";
  else if (/Firefox\/|FxiOS\//.test(ua)) b = "firefox";
  else if (/Chrome\/|CriOS\//.test(ua)) b = "chrome";
  else if (/Safari\//.test(ua)) b = "safari";
  return { d, b };
}

/** Só caminhos conhecidos entram; o resto vira "/outro" para não criar cardinalidade infinita. */
export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.split(/[?#]/)[0];
  if (!path.startsWith("/")) return null;
  if (path === "/") return "/";
  if (path.startsWith("/politica-de-cookies")) return "/politica-de-cookies";
  return "/outro";
}

/** Devolve o host do referrer ou "" quando é acesso direto, interno ou inválido. */
export function normalizeHost(raw: unknown, ownHost: string): string {
  if (typeof raw !== "string") return "";
  const host = raw.trim().toLowerCase().replace(/^www\./, "");
  if (!/^[a-z0-9.-]{1,60}$/.test(host)) return "";
  const own = ownHost.trim().toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
  return host === own ? "" : host;
}

/** Remove e-mails, query strings de URLs, identificadores longos e caracteres de controle. */
export function cleanErrorText(raw: unknown, max: number): string {
  if (typeof raw !== "string") return "";
  return stripControlChars(raw)
    .replace(EMAIL_RE, "<email>")
    .replace(URL_RE, (url) => url.split(/[?#]/)[0])
    .replace(LONG_TOKEN_RE, "<id>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function cleanSource(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const withoutOrigin = raw.split(/[?#]/)[0].replace(/^https?:\/\/[^/]+/i, "");
  return stripControlChars(withoutOrigin).trim().slice(-80);
}

export function parseWireEvent(raw: unknown, ownHost: string): WireEvent | null {
  if (!isRecord(raw)) return null;

  switch (raw.k) {
    case "pv": {
      const p = normalizePath(raw.p);
      if (!p) return null;
      return { k: "pv", p, r: normalizeHost(raw.r, ownHost) };
    }
    case "vital": {
      const name = VITALS.find((v) => v === raw.n);
      const p = normalizePath(raw.p);
      if (!name || !p) return null;
      if (name === "CLS") {
        if (!inRange(raw.x, 0, 10)) return null;
        return { k: "vital", n: name, x: Math.round(raw.x * 1000) / 1000, p };
      }
      if (!inRange(raw.x, 0, 120_000)) return null;
      return { k: "vital", n: name, x: Math.round(raw.x), p };
    }
    case "err": {
      const m = cleanErrorText(raw.m, 160);
      if (!m) return null;
      return { k: "err", m, s: cleanSource(raw.s), p: normalizePath(raw.p) ?? "/outro" };
    }
    case "sig": {
      if (typeof raw.gl !== "boolean" || typeof raw.rm !== "boolean") return null;
      const event: Extract<WireEvent, { k: "sig" }> = { k: "sig", gl: raw.gl, rm: raw.rm };
      if (inRange(raw.ld, 0, 120_000)) event.ld = Math.round(raw.ld);
      return event;
    }
    case "scr": {
      const s = SECTIONS.find((section) => section === raw.s);
      return s ? { k: "scr", s } : null;
    }
    case "cta": {
      const a = CTA_ACTIONS.find((action) => action === raw.a);
      return a ? { k: "cta", a } : null;
    }
    case "lang": {
      const l = LANGS.find((lang) => lang === raw.l);
      return l ? { k: "lang", l } : null;
    }
    default:
      return null;
  }
}

/** Aceita `{ "e": [...] }`. Retorna null se o corpo for inválido; eventos inválidos são descartados. */
export function parseBatch(text: string, ownHost: string): WireEvent[] | null {
  if (text.length > MAX_BODY_BYTES) return null;
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(payload) || !Array.isArray(payload.e)) return null;

  const events: WireEvent[] = [];
  for (const item of payload.e.slice(0, MAX_EVENTS_PER_BATCH)) {
    const event = parseWireEvent(item, ownHost);
    if (event) events.push(event);
  }
  return events;
}
