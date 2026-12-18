"use client";

import { useEffect } from "react";

/**
 * Liga os movimentos de rolagem da home (GSAP + ScrollTrigger + Lenis) sem atrasar a abertura:
 * o módulo só é baixado depois que o loader libera a página (body.page-ready) e o navegador
 * fica ocioso. Com movimento reduzido nada é baixado; se a preferência mudar com a página
 * aberta, tudo é desligado e a página volta ao estado parado. Sem JS, o conteúdo já está todo
 * visível no HTML (os estados iniciais das animações só são aplicados pelo próprio módulo).
 */
export default function MotionBoot() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;
    let stop: (() => void) | undefined;
    let idle = 0;
    let timer = 0;
    let observer: MutationObserver | undefined;

    const boot = () => {
      if (cancelled || reduce.matches) return;
      import("./engine")
        .then(({ startMotion }) => startMotion())
        .then((dispose) => {
          if (cancelled || reduce.matches) dispose();
          else stop = dispose;
        })
        .catch(() => {
          /* sem o módulo a página continua completa e parada */
        });
    };

    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(boot, { timeout: 1800 });
      } else {
        timer = window.setTimeout(boot, 400);
      }
    };

    const isReady = () => document.body.classList.contains("page-ready");
    if (!reduce.matches) {
      if (isReady()) schedule();
      else {
        observer = new MutationObserver(() => {
          if (!isReady()) return;
          observer?.disconnect();
          schedule();
        });
        observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      }
    }

    const onReduceChange = () => {
      if (reduce.matches) {
        stop?.();
        stop = undefined;
      } else if (!stop) {
        schedule();
      }
    };
    reduce.addEventListener("change", onReduceChange);

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (idle) window.cancelIdleCallback?.(idle);
      if (timer) window.clearTimeout(timer);
      reduce.removeEventListener("change", onReduceChange);
      stop?.();
    };
  }, []);

  return null;
}
