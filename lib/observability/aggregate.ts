import { forEachEvent, storageStats, type StorageStats } from "./store";
import {
  DAY_MS,
  HOUR_MS,
  SECTIONS,
  TIME_ZONE,
  VITALS,
  VITAL_THRESHOLDS,
  rateVital,
  type BrowserCode,
  type DeviceClass,
  type Lang,
  type RangeKey,
  type Rating,
  type SectionId,
  type StoredEvent,
  type VitalName,
} from "./types";

/* ─── Janelas de tempo ─── */

export interface TimeWindow {
  start: number;
  end: number;
  bucketMs: number;
  buckets: number;
}

const RANGE_CONFIG: Record<RangeKey, { bucketMs: number; buckets: number }> = {
  "24h": { bucketMs: HOUR_MS, buckets: 24 },
  "7d": { bucketMs: DAY_MS, buckets: 7 },
  "30d": { bucketMs: DAY_MS, buckets: 30 },
};

const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function msSinceLocalMidnight(ms: number): number {
  const parts = clockFormat.formatToParts(new Date(ms));
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const millis = ((ms % 1000) + 1000) % 1000;
  return ((read("hour") * 60 + read("minute")) * 60 + read("second")) * 1000 + millis;
}

/** Horas alinhadas à hora cheia; dias alinhados à meia-noite de Brasília. */
export function computeWindow(range: RangeKey, now: number): TimeWindow {
  const { bucketMs, buckets } = RANGE_CONFIG[range];
  const end =
    bucketMs === HOUR_MS
      ? (Math.floor(now / HOUR_MS) + 1) * HOUR_MS
      : now - msSinceLocalMidnight(now) + DAY_MS;
  return { start: end - buckets * bucketMs, end, bucketMs, buckets };
}

const hourLabel = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  hourCycle: "h23",
});
const dayLabel = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
});

function bucketLabels(win: TimeWindow): string[] {
  return Array.from({ length: win.buckets }, (_, index) => {
    const start = win.start + index * win.bucketMs;
    return win.bucketMs === HOUR_MS
      ? `${hourLabel.format(new Date(start))}h`
      : dayLabel.format(new Date(start + 12 * HOUR_MS));
  });
}

/* ─── Utilidades ─── */

export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

const REFERRER_LABELS: Array<[RegExp, string]> = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)whatsapp\.com$|^wa\.me$/, "WhatsApp"],
  [/(^|\.)facebook\.com$|^fb\.me$/, "Facebook"],
  [/(^|\.)(twitter\.com|x\.com)$|^t\.co$/, "X / Twitter"],
];

export function referrerLabel(host: string): string {
  if (!host) return "Direto";
  for (const [pattern, label] of REFERRER_LABELS) {
    if (pattern.test(host)) return label;
  }
  return host;
}

/* ─── Acumulador ─── */

const DEVICES: DeviceClass[] = ["m", "t", "d"];
const BROWSERS: BrowserCode[] = ["chrome", "safari", "firefox", "edge", "opera", "other"];
const MAX_ERROR_GROUPS = 200;

interface ErrorGroupAcc {
  message: string;
  source: string;
  count: number;
  visitors: Set<string>;
  browsers: Set<BrowserCode>;
  firstSeen: number;
  lastSeen: number;
}

export interface Acc {
  total: number;
  first: number | null;
  last: number | null;
  visitors: Set<string>;
  pageviews: number;
  errors: number;
  errorsLastHour: number;
  intents: number;
  byBucket: {
    visitors: Array<Set<string>>;
    pageviews: number[];
    errors: number[];
    intents: number[];
    vitals: Record<VitalName, number[][]>;
  };
  vitals: Record<VitalName, number[]>;
  vitalsByDevice: Record<VitalName, Record<DeviceClass, number[]>>;
  devices: Record<DeviceClass, Set<string>>;
  browsers: Record<BrowserCode, Set<string>>;
  referrers: Map<string, Set<string>>;
  reach: Record<SectionId, Set<string>>;
  started: Set<string>;
  emailed: Set<string>;
  whatsapped: Set<string>;
  lang: Record<Lang, number>;
  langVisitors: Set<string>;
  glYes: number;
  glNo: number;
  rmYes: number;
  rmNo: number;
  loader: number[];
  errorGroups: Map<string, ErrorGroupAcc>;
  auth: { ok: number; fail: number; locked: number; failLastHour: number };
  lastOk: number | null;
  lastFail: number | null;
}

function recordOf<K extends string, V>(keys: readonly K[], make: () => V): Record<K, V> {
  const out = {} as Record<K, V>;
  for (const key of keys) out[key] = make();
  return out;
}

export function createAcc(win: TimeWindow): Acc {
  const perBucket = <T>(make: () => T): T[] => Array.from({ length: win.buckets }, make);
  return {
    total: 0,
    first: null,
    last: null,
    visitors: new Set(),
    pageviews: 0,
    errors: 0,
    errorsLastHour: 0,
    intents: 0,
    byBucket: {
      visitors: perBucket(() => new Set<string>()),
      pageviews: perBucket(() => 0),
      errors: perBucket(() => 0),
      intents: perBucket(() => 0),
      vitals: recordOf(VITALS, () => perBucket(() => [] as number[])),
    },
    vitals: recordOf(VITALS, () => [] as number[]),
    vitalsByDevice: recordOf(VITALS, () => recordOf(DEVICES, () => [] as number[])),
    devices: recordOf(DEVICES, () => new Set<string>()),
    browsers: recordOf(BROWSERS, () => new Set<string>()),
    referrers: new Map(),
    reach: recordOf(SECTIONS, () => new Set<string>()),
    started: new Set(),
    emailed: new Set(),
    whatsapped: new Set(),
    lang: { pt: 0, en: 0 },
    langVisitors: new Set(),
    glYes: 0,
    glNo: 0,
    rmYes: 0,
    rmNo: 0,
    loader: [],
    errorGroups: new Map(),
    auth: { ok: 0, fail: 0, locked: 0, failLastHour: 0 },
    lastOk: null,
    lastFail: null,
  };
}

export function ingest(acc: Acc, event: StoredEvent, win: TimeWindow, now: number): void {
  acc.total += 1;
  if (acc.first === null || event.t < acc.first) acc.first = event.t;
  if (acc.last === null || event.t > acc.last) acc.last = event.t;

  const bucket = Math.min(
    win.buckets - 1,
    Math.max(0, Math.floor((event.t - win.start) / win.bucketMs)),
  );
  const recent = event.t >= now - HOUR_MS;

  switch (event.k) {
    case "auth": {
      acc.auth[event.o] += 1;
      if (event.o === "ok") acc.lastOk = Math.max(acc.lastOk ?? 0, event.t);
      else {
        acc.lastFail = Math.max(acc.lastFail ?? 0, event.t);
        if (recent) acc.auth.failLastHour += 1;
      }
      return;
    }
    case "pv": {
      acc.pageviews += 1;
      acc.byBucket.pageviews[bucket] += 1;
      acc.visitors.add(event.v);
      acc.byBucket.visitors[bucket].add(event.v);
      acc.devices[event.d]?.add(event.v);
      acc.browsers[event.b]?.add(event.v);
      const label = referrerLabel(event.r);
      const set = acc.referrers.get(label) ?? new Set<string>();
      set.add(event.v);
      acc.referrers.set(label, set);
      return;
    }
    case "vital": {
      acc.vitals[event.n]?.push(event.x);
      acc.byBucket.vitals[event.n]?.[bucket].push(event.x);
      acc.vitalsByDevice[event.n]?.[event.d]?.push(event.x);
      return;
    }
    case "err": {
      acc.errors += 1;
      acc.byBucket.errors[bucket] += 1;
      if (recent) acc.errorsLastHour += 1;
      const key = `${event.m}|${event.s}`;
      let group = acc.errorGroups.get(key);
      if (!group) {
        if (acc.errorGroups.size >= MAX_ERROR_GROUPS) return;
        group = {
          message: event.m,
          source: event.s,
          count: 0,
          visitors: new Set(),
          browsers: new Set(),
          firstSeen: event.t,
          lastSeen: event.t,
        };
        acc.errorGroups.set(key, group);
      }
      group.count += 1;
      group.visitors.add(event.v);
      group.browsers.add(event.b);
      group.firstSeen = Math.min(group.firstSeen, event.t);
      group.lastSeen = Math.max(group.lastSeen, event.t);
      return;
    }
    case "sig": {
      if (event.gl) acc.glYes += 1;
      else acc.glNo += 1;
      if (event.rm) acc.rmYes += 1;
      else acc.rmNo += 1;
      if (event.ld !== null) acc.loader.push(event.ld);
      return;
    }
    case "scr": {
      acc.reach[event.s]?.add(event.v);
      return;
    }
    case "cta": {
      if (event.a === "start") acc.started.add(event.v);
      else {
        acc.intents += 1;
        acc.byBucket.intents[bucket] += 1;
        (event.a === "email" ? acc.emailed : acc.whatsapped).add(event.v);
      }
      return;
    }
    case "lang": {
      acc.lang[event.l] += 1;
      acc.langVisitors.add(event.v);
      return;
    }
  }
}

/* ─── Resultado para o painel ─── */

export interface Kpi {
  value: number | null;
  prev: number | null;
  series: number[];
}

export interface VitalSummary {
  name: VitalName;
  samples: number;
  p75: number | null;
  rating: Rating | null;
  good: number;
  ni: number;
  poor: number;
  byDevice: Record<DeviceClass, number | null>;
  series: Array<number | null>;
}

export interface ErrorGroup {
  message: string;
  source: string;
  count: number;
  visitors: number;
  browsers: BrowserCode[];
  firstSeen: number;
  lastSeen: number;
}

export type AlertState = "ok" | "warn" | "crit" | "nodata";

export interface AlertItem {
  id: string;
  label: string;
  detail: string;
  state: AlertState;
}

export interface Dashboard {
  range: RangeKey;
  generatedAt: number;
  windowStart: number;
  windowEnd: number;
  labels: string[];
  bucketUnit: "hora" | "dia";
  kpis: {
    visitors: Kpi;
    pageviews: Kpi;
    contactIntents: Kpi;
    errors: Kpi;
    lcp: Kpi;
  };
  vitals: VitalSummary[];
  funnel: {
    visitors: number;
    reachedContact: number;
    started: number;
    email: number;
    whatsapp: number;
    anyIntent: number;
  };
  reach: Array<{ section: SectionId; visitors: number }>;
  devices: Record<DeviceClass, number>;
  browsers: Array<{ browser: BrowserCode; visitors: number }>;
  referrers: Array<{ label: string; visitors: number }>;
  lang: { toEn: number; toPt: number; visitors: number };
  signals: {
    webgl: { yes: number; no: number };
    reducedMotion: { yes: number; no: number };
    loader: { samples: number; p50: number | null; p75: number | null; p95: number | null };
  };
  errors: { total: number; perThousandViews: number | null; groups: ErrorGroup[] };
  security: {
    ok: number;
    fail: number;
    locked: number;
    failLastHour: number;
    lastOk: number | null;
    lastFail: number | null;
  };
  alerts: AlertItem[];
  system: {
    storage: StorageStats;
    eventsInWindow: number;
    firstEventAt: number | null;
    lastEventAt: number | null;
    nodeVersion: string;
    uptimeSeconds: number;
  };
}

function summarizeVital(name: VitalName, acc: Acc): VitalSummary {
  const values = acc.vitals[name];
  const counts = { good: 0, ni: 0, poor: 0 };
  for (const value of values) counts[rateVital(name, value)] += 1;
  const total = values.length || 1;
  const p75 = percentile(values, 75);
  return {
    name,
    samples: values.length,
    p75,
    rating: p75 === null ? null : rateVital(name, p75),
    good: Math.round((counts.good / total) * 100),
    ni: Math.round((counts.ni / total) * 100),
    poor: Math.round((counts.poor / total) * 100),
    byDevice: {
      m: percentile(acc.vitalsByDevice[name].m, 75),
      t: percentile(acc.vitalsByDevice[name].t, 75),
      d: percentile(acc.vitalsByDevice[name].d, 75),
    },
    series: acc.byBucket.vitals[name].map((bucket) => percentile(bucket, 75)),
  };
}

const MIN_VITAL_SAMPLES = 10;

function vitalAlert(summary: VitalSummary): AlertItem {
  const limit = VITAL_THRESHOLDS[summary.name];
  const unit = summary.name === "CLS" ? "" : " ms";
  const id = `vital-${summary.name.toLowerCase()}`;
  const label = `${summary.name} p75 dentro do limite bom`;
  if (summary.p75 === null || summary.samples < MIN_VITAL_SAMPLES) {
    return { id, label, detail: `Amostras insuficientes (${summary.samples} de ${MIN_VITAL_SAMPLES}).`, state: "nodata" };
  }
  const state: AlertState = summary.rating === "good" ? "ok" : summary.rating === "ni" ? "warn" : "crit";
  return {
    id,
    label,
    detail: `p75 em ${summary.p75}${unit}; limite bom: ${limit.good}${unit}.`,
    state,
  };
}

export function buildDashboard(input: {
  range: RangeKey;
  win: TimeWindow;
  cur: Acc;
  prev: Acc;
  storage: StorageStats;
  now: number;
  uptimeSeconds: number;
  nodeVersion: string;
}): Dashboard {
  const { range, win, cur, prev, storage, now } = input;
  const vitals = VITALS.map((name) => summarizeVital(name, cur));
  const lcpValues = cur.vitals.LCP;
  const prevLcp = percentile(prev.vitals.LCP, 75);

  const alerts: AlertItem[] = [
    {
      id: "storage",
      label: "Armazenamento das medições",
      detail: storage.writable
        ? `Gravável. ${storage.droppedSinceStart} evento(s) descartado(s) desde o início do servidor.`
        : `Sem permissão de escrita. ${storage.lastError ?? ""}`.trim(),
      state: !storage.writable ? "crit" : storage.droppedSinceStart > 0 ? "warn" : "ok",
    },
    {
      id: "collection",
      label: "Coleta recebendo dados",
      detail:
        cur.last === null
          ? "Nenhuma medição no período. Elas começam quando visitantes aceitam os cookies opcionais."
          : `Última medição há ${Math.max(0, Math.round((now - cur.last) / 60_000))} min.`,
      state: cur.last === null ? "nodata" : now - cur.last > DAY_MS ? "warn" : "ok",
    },
    ...vitals.filter((v) => v.name === "LCP" || v.name === "INP" || v.name === "CLS").map(vitalAlert),
    {
      id: "js-errors",
      label: "Erros de JavaScript na última hora",
      detail: `${cur.errorsLastHour} erro(s). Alerta a partir de 20.`,
      state: cur.errorsLastHour >= 50 ? "crit" : cur.errorsLastHour >= 20 ? "warn" : "ok",
    },
    {
      id: "login-failures",
      label: "Falhas de login na última hora",
      detail: `${cur.auth.failLastHour} falha(s). Alerta a partir de 5.`,
      state: cur.auth.failLastHour >= 15 ? "crit" : cur.auth.failLastHour >= 5 ? "warn" : "ok",
    },
  ];

  const groups: ErrorGroup[] = [...cur.errorGroups.values()]
    .sort((a, b) => b.count - a.count || b.lastSeen - a.lastSeen)
    .slice(0, 10)
    .map((group) => ({
      message: group.message,
      source: group.source,
      count: group.count,
      visitors: group.visitors.size,
      browsers: [...group.browsers],
      firstSeen: group.firstSeen,
      lastSeen: group.lastSeen,
    }));

  const anyIntent = new Set([...cur.emailed, ...cur.whatsapped]);

  return {
    range,
    generatedAt: now,
    windowStart: win.start,
    windowEnd: win.end,
    labels: bucketLabels(win),
    bucketUnit: win.bucketMs === HOUR_MS ? "hora" : "dia",
    kpis: {
      visitors: {
        value: cur.visitors.size,
        prev: prev.visitors.size,
        series: cur.byBucket.visitors.map((set) => set.size),
      },
      pageviews: { value: cur.pageviews, prev: prev.pageviews, series: cur.byBucket.pageviews },
      contactIntents: { value: cur.intents, prev: prev.intents, series: cur.byBucket.intents },
      errors: { value: cur.errors, prev: prev.errors, series: cur.byBucket.errors },
      lcp: {
        value: percentile(lcpValues, 75),
        prev: prevLcp,
        series: cur.byBucket.vitals.LCP.map((bucket) => percentile(bucket, 75) ?? 0),
      },
    },
    vitals,
    funnel: {
      visitors: cur.visitors.size,
      reachedContact: cur.reach.contato.size,
      started: cur.started.size,
      email: cur.emailed.size,
      whatsapp: cur.whatsapped.size,
      anyIntent: anyIntent.size,
    },
    reach: SECTIONS.map((section) => ({ section, visitors: cur.reach[section].size })),
    devices: { m: cur.devices.m.size, t: cur.devices.t.size, d: cur.devices.d.size },
    browsers: BROWSERS.map((browser) => ({ browser, visitors: cur.browsers[browser].size }))
      .filter((item) => item.visitors > 0)
      .sort((a, b) => b.visitors - a.visitors),
    referrers: [...cur.referrers.entries()]
      .map(([label, set]) => ({ label, visitors: set.size }))
      .sort((a, b) => b.visitors - a.visitors)
      .slice(0, 8),
    lang: { toEn: cur.lang.en, toPt: cur.lang.pt, visitors: cur.langVisitors.size },
    signals: {
      webgl: { yes: cur.glYes, no: cur.glNo },
      reducedMotion: { yes: cur.rmYes, no: cur.rmNo },
      loader: {
        samples: cur.loader.length,
        p50: percentile(cur.loader, 50),
        p75: percentile(cur.loader, 75),
        p95: percentile(cur.loader, 95),
      },
    },
    errors: {
      total: cur.errors,
      perThousandViews: cur.pageviews > 0 ? (cur.errors / cur.pageviews) * 1000 : null,
      groups,
    },
    security: {
      ok: cur.auth.ok,
      fail: cur.auth.fail,
      locked: cur.auth.locked,
      failLastHour: cur.auth.failLastHour,
      lastOk: cur.lastOk,
      lastFail: cur.lastFail,
    },
    alerts,
    system: {
      storage,
      eventsInWindow: cur.total,
      firstEventAt: cur.first,
      lastEventAt: cur.last,
      nodeVersion: input.nodeVersion,
      uptimeSeconds: input.uptimeSeconds,
    },
  };
}

export async function loadDashboard(range: RangeKey, now = Date.now()): Promise<Dashboard> {
  const win = computeWindow(range, now);
  const prevWin: TimeWindow = { ...win, start: win.start - (win.end - win.start), end: win.start };
  const cur = createAcc(win);
  const prev = createAcc(prevWin);

  await forEachEvent(prevWin.start, win.end, (event) => {
    if (event.t >= win.start) ingest(cur, event, win, now);
    else ingest(prev, event, prevWin, now);
  });

  return buildDashboard({
    range,
    win,
    cur,
    prev,
    storage: await storageStats(),
    now,
    uptimeSeconds: Math.round(process.uptime()),
    nodeVersion: process.version,
  });
}
