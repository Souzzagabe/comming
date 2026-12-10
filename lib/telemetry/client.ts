import type { WireEvent } from "@/lib/observability/types";
import { hasConsent } from "./consent";

const ENDPOINT = "/api/telemetry";
const BATCH_SIZE = 20;
const MAX_QUEUE = 60;
const FLUSH_DELAY_MS = 3000;

const queue: WireEvent[] = [];
let timer: number | undefined;

function send(events: WireEvent[]): void {
  const body = JSON.stringify({ e: events });
  try {
    if (
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }))
    ) {
      return;
    }
  } catch {
    /* cai para fetch */
  }
  try {
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* medição nunca pode quebrar a página */
  }
}

/** Envia o que estiver na fila (também usado ao esconder/fechar a aba). */
export function flush(): void {
  if (timer !== undefined) {
    window.clearTimeout(timer);
    timer = undefined;
  }
  while (queue.length > 0) send(queue.splice(0, BATCH_SIZE));
}

/** Enfileira um evento. Sem consentimento, não faz nada. */
export function track(event: WireEvent): void {
  if (!hasConsent() || queue.length >= MAX_QUEUE) return;
  queue.push(event);
  if (queue.length >= BATCH_SIZE) {
    flush();
  } else if (timer === undefined) {
    timer = window.setTimeout(flush, FLUSH_DELAY_MS);
  }
}

export function referrerHost(): string {
  try {
    return document.referrer ? new URL(document.referrer).hostname : "";
  } catch {
    return "";
  }
}
