import type { BrowserCode, DeviceClass, StoredEvent, WireEvent } from "./types";

export interface IngestContext {
  t: number;
  v: string;
  d: DeviceClass;
  b: BrowserCode;
}

/** Converte o evento recebido do navegador na linha que vai para o disco. */
export function toStored(event: WireEvent, ctx: IngestContext): StoredEvent {
  switch (event.k) {
    case "pv":
      return { ...ctx, k: "pv", p: event.p, r: event.r ?? "" };
    case "vital":
      return { ...ctx, k: "vital", n: event.n, x: event.x, p: event.p };
    case "err":
      return { ...ctx, k: "err", m: event.m, s: event.s ?? "", p: event.p };
    case "sig":
      return { ...ctx, k: "sig", gl: event.gl, rm: event.rm, ld: event.ld ?? null };
    case "scr":
      return { ...ctx, k: "scr", s: event.s };
    case "cta":
      return { ...ctx, k: "cta", a: event.a };
    case "lang":
      return { ...ctx, k: "lang", l: event.l };
  }
}
