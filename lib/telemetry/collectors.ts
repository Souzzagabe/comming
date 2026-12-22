import { SECTIONS, VITALS, type VitalName, type WireEvent } from "@/lib/observability/types";
import { flush, track } from "./client";

/**
 * Coletores do navegador: Web Vitals, erros, seções vistas, início do formulário e sinais do site.
 * Iniciam uma única vez por página, e só depois de o visitante aceitar os cookies opcionais.
 * Nada aqui lê conteúdo digitado nem dados pessoais.
 */

let started = false;

type Metrics = Partial<Record<VitalName, number>>;

interface ObserveInit {
  type: string;
  buffered: boolean;
  durationThreshold?: number;
}
interface LayoutShiftLike extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
}
interface EventTimingLike extends PerformanceEntry {
  interactionId?: number;
}

function observe(
  type: string,
  callback: (entries: PerformanceEntry[]) => void,
  durationThreshold?: number,
): boolean {
  try {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return false;
    const init: ObserveInit = { type, buffered: true };
    if (durationThreshold !== undefined) init.durationThreshold = durationThreshold;
    new PerformanceObserver((list) => callback(list.getEntries())).observe(
      init as PerformanceObserverInit,
    );
    return true;
  } catch {
    return false;
  }
}

function startVitals(): void {
  const metrics: Metrics = {};
  const sent: Metrics = {};
  let lcpFinal = false;

  try {
    const nav = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (nav && nav.responseStart > 0) metrics.TTFB = Math.round(nav.responseStart);
  } catch {
    /* sem Navigation Timing */
  }

  observe("paint", (entries) => {
    for (const entry of entries) {
      if (entry.name === "first-contentful-paint") metrics.FCP = Math.round(entry.startTime);
    }
  });

  observe("largest-contentful-paint", (entries) => {
    const last = entries[entries.length - 1];
    if (!lcpFinal && last) metrics.LCP = Math.round(last.startTime);
  });
  const finishLcp = () => {
    lcpFinal = true;
  };
  for (const type of ["keydown", "pointerdown"]) {
    window.addEventListener(type, finishLcp, { once: true, capture: true, passive: true });
  }

  // CLS: maior "janela de sessão" de deslocamentos (intervalo < 1 s, janela < 5 s)
  let sessionValue = 0;
  let sessionStart = 0;
  let sessionLast = 0;
  let cls = 0;
  if (
    observe("layout-shift", (entries) => {
      for (const raw of entries) {
        const entry = raw as LayoutShiftLike;
        if (entry.hadRecentInput) continue;
        if (
          sessionValue > 0 &&
          entry.startTime - sessionLast < 1000 &&
          entry.startTime - sessionStart < 5000
        ) {
          sessionValue += entry.value;
        } else {
          sessionValue = entry.value;
          sessionStart = entry.startTime;
        }
        sessionLast = entry.startTime;
        cls = Math.max(cls, sessionValue);
      }
      metrics.CLS = Math.round(cls * 1000) / 1000;
    })
  ) {
    metrics.CLS = 0;
  }

  // INP: a pior interação (ou a 98ª percentil, quando há muitas)
  const interactions = new Map<number, number>();
  observe(
    "event",
    (entries) => {
      for (const raw of entries) {
        const entry = raw as EventTimingLike;
        if (!entry.interactionId) continue;
        interactions.set(
          entry.interactionId,
          Math.max(interactions.get(entry.interactionId) ?? 0, entry.duration),
        );
      }
      if (interactions.size === 0) return;
      const sorted = [...interactions.values()].sort((a, b) => b - a);
      metrics.INP = Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length / 50))]);
    },
    40,
  );

  const reportVitals = () => {
    for (const name of VITALS) {
      const value = metrics[name];
      if (value === undefined || sent[name] === value) continue;
      sent[name] = value;
      track({ k: "vital", n: name, x: value, p: location.pathname });
    }
  };

  // sinais do site: WebGL2 ativo, movimento reduzido e tempo até o loader liberar a página
  let signalsSent = false;
  let loaderMs: number | undefined;
  const sendSignals = () => {
    if (signalsSent) return;
    signalsSent = true;
    const signal: Extract<WireEvent, { k: "sig" }> = {
      k: "sig",
      gl: Boolean(document.querySelector('[data-stones="webgl"]')),
      rm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    };
    if (loaderMs !== undefined) signal.ld = loaderMs;
    track(signal);
  };

  if (!document.body.classList.contains("page-ready")) {
    const watcher = new MutationObserver(() => {
      if (document.body.classList.contains("page-ready")) {
        loaderMs = Math.round(performance.now());
        watcher.disconnect();
      }
    });
    watcher.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
  // no celular as pedras 3D só entram alguns segundos depois da abertura
  window.setTimeout(sendSignals, 9000);

  const onHide = () => {
    sendSignals();
    reportVitals();
    flush();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") onHide();
  });
  window.addEventListener("pagehide", onHide);
}

function startErrors(): void {
  let count = 0;
  const ignored = (message: string) =>
    message === "Script error." || message.includes("ResizeObserver loop");

  window.addEventListener("error", (event: ErrorEvent) => {
    if (count >= 5 || typeof event.message !== "string" || ignored(event.message)) return;
    count += 1;
    track({ k: "err", m: event.message, s: event.filename, p: location.pathname });
  });

  window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
    if (count >= 5) return;
    const reason: unknown = event.reason;
    const message =
      reason instanceof Error ? reason.message : typeof reason === "string" ? reason : "";
    if (!message || ignored(message)) return;
    count += 1;
    track({ k: "err", m: message, s: "promise", p: location.pathname });
  });
}

function startSectionReach(): void {
  if (typeof IntersectionObserver === "undefined") return;
  // dispara quando o topo da seção entra nos 65% superiores da tela (funciona em seções altas)
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.id;
        const section = SECTIONS.find((item) => item === id);
        if (section) track({ k: "scr", s: section });
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -35% 0px", threshold: 0 },
  );
  for (const id of SECTIONS) {
    const element = document.getElementById(id);
    if (element) observer.observe(element);
  }
}

function startContactStart(): void {
  const onFocus = (event: FocusEvent) => {
    const target = event.target;
    if (target instanceof Element && target.closest("#contato form")) {
      track({ k: "cta", a: "start" });
      document.removeEventListener("focusin", onFocus, true);
    }
  };
  document.addEventListener("focusin", onFocus, true);
}

export function startCollectors(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  for (const start of [startVitals, startErrors, startSectionReach, startContactStart]) {
    try {
      start();
    } catch {
      /* uma falha de coleta não pode afetar a página nem as outras coletas */
    }
  }
}
