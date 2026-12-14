"use client";

import { useEffect, useRef } from "react";

/**
 * Efeitos do pacote Premium que precisam do mouse: luz que segue o cursor no topo, brilho nos
 * cartões e botões "magnéticos". Também pausa as faixas animadas quando saem da tela.
 * Não faz nada em telas de toque nem com "reduzir movimento" ligado.
 */
export default function EfeitosPremium() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const raiz = ref.current?.closest<HTMLElement>(".sn-premium");
    if (!raiz) return;

    const faixas = raiz.querySelectorAll<HTMLElement>(".snp-faixa");
    const observador = new IntersectionObserver((itens) => {
      for (const item of itens) item.target.toggleAttribute("data-fora", !item.isIntersecting);
    });
    faixas.forEach((f) => observador.observe(f));

    const fino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fino || calmo) return () => observador.disconnect();

    const hero = raiz.querySelector<HTMLElement>(".sn-hero");
    let quadro = 0;
    let ultimo: PointerEvent | null = null;

    const aplicar = () => {
      quadro = 0;
      const e = ultimo;
      if (!e) return;
      if (hero) {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty("--sx", `${e.clientX - r.left}px`);
        hero.style.setProperty("--sy", `${e.clientY - r.top}px`);
      }
      const alvo = e.target instanceof Element ? e.target.closest<HTMLElement>(".sn-servico, .sn-aval, .sn-dif") : null;
      if (alvo) {
        const r = alvo.getBoundingClientRect();
        alvo.style.setProperty("--px", `${e.clientX - r.left}px`);
        alvo.style.setProperty("--py", `${e.clientY - r.top}px`);
      }
      const botao = e.target instanceof Element ? e.target.closest<HTMLElement>(".snp-ima") : null;
      if (botao) {
        const r = botao.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.32;
        botao.style.setProperty("--mx", `${Math.max(-10, Math.min(10, dx))}px`);
        botao.style.setProperty("--my", `${Math.max(-7, Math.min(7, dy))}px`);
      }
    };

    const mover = (e: PointerEvent) => {
      ultimo = e;
      if (!quadro) quadro = requestAnimationFrame(aplicar);
    };
    const sair = (e: PointerEvent) => {
      const botao = e.target instanceof Element ? e.target.closest<HTMLElement>(".snp-ima") : null;
      if (botao && !botao.contains(e.relatedTarget as Node | null)) {
        botao.style.setProperty("--mx", "0px");
        botao.style.setProperty("--my", "0px");
      }
    };

    raiz.addEventListener("pointermove", mover, { passive: true });
    raiz.addEventListener("pointerout", sair, { passive: true });
    return () => {
      observador.disconnect();
      raiz.removeEventListener("pointermove", mover);
      raiz.removeEventListener("pointerout", sair);
      cancelAnimationFrame(quadro);
    };
  }, []);

  return <span ref={ref} hidden />;
}
