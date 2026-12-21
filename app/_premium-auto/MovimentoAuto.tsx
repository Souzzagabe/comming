"use client";

import { useEffect } from "react";

/**
 * Liga o movimento do site automotivo sem atrasar a abertura.
 * - Leve, logo de cara: marca o topo como "rolou" e acende o brilho dos cartões sob o ponteiro.
 * - Pesado, depois: GSAP + ScrollTrigger + Lenis (./motor) só são baixados quando a página terminou de
 *   carregar e o navegador ficou ocioso. Com movimento reduzido nada disso é baixado.
 * Sem JavaScript o conteúdo já está todo visível: os estados iniciais só existem dentro do motor.
 */
export default function MovimentoAuto() {
  useEffect(() => {
    const raiz = document.querySelector<HTMLElement>(".ps");
    if (!raiz) return;
    raiz.dataset.js = "1";

    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelado = false;
    let parar: (() => void) | undefined;
    let ocioso = 0;
    let relogio = 0;

    /* topo: fundo sólido depois do primeiro scroll */
    let pedido = 0;
    const marcarTopo = () => {
      pedido = 0;
      raiz.classList.toggle("ps-rolou", window.scrollY > 24);
    };
    const aoRolar = () => {
      if (!pedido) pedido = requestAnimationFrame(marcarTopo);
    };
    marcarTopo();
    window.addEventListener("scroll", aoRolar, { passive: true });

    /* brilho dos cartões segue o ponteiro (só mouse/trackpad) */
    const fino = window.matchMedia("(pointer: fine)").matches;
    const aoMover = (e: PointerEvent) => {
      const alvo = (e.target as Element | null)?.closest<HTMLElement>(".ps-cartao-foto");
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      alvo.style.setProperty("--bx", `${((e.clientX - r.left) / r.width) * 100}%`);
      alvo.style.setProperty("--by", `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    if (fino) raiz.addEventListener("pointermove", aoMover, { passive: true });

    const ligar = () => {
      if (cancelado || reduzir.matches) return;
      import("./motor")
        .then(({ ligarMotor }) => ligarMotor(raiz))
        .then((desligar) => {
          if (cancelado || reduzir.matches) desligar();
          else parar = desligar;
        })
        .catch(() => {
          /* sem o motor a página continua completa e parada */
        });
    };
    const agendar = () => {
      if (typeof window.requestIdleCallback === "function") ocioso = window.requestIdleCallback(ligar, { timeout: 1500 });
      else relogio = window.setTimeout(ligar, 300);
    };
    const aoCarregar = () => agendar();
    if (!reduzir.matches) {
      if (document.readyState === "complete") agendar();
      else window.addEventListener("load", aoCarregar, { once: true });
    }

    const aoMudarPreferencia = () => {
      if (reduzir.matches) {
        parar?.();
        parar = undefined;
      } else if (!parar) agendar();
    };
    reduzir.addEventListener("change", aoMudarPreferencia);

    return () => {
      cancelado = true;
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("load", aoCarregar);
      raiz.removeEventListener("pointermove", aoMover);
      if (pedido) cancelAnimationFrame(pedido);
      if (ocioso) window.cancelIdleCallback?.(ocioso);
      if (relogio) window.clearTimeout(relogio);
      reduzir.removeEventListener("change", aoMudarPreferencia);
      parar?.();
      delete raiz.dataset.js;
    };
  }, []);

  return null;
}
