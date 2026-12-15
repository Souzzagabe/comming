"use client";

import { useEffect, useRef } from "react";

/**
 * Efeitos do site de tatuagem: a lanterna do topo segue o mouse ou o dedo (sem interação ela passeia sozinha
 * pelo CSS), cursor de agulha, entrada das seções e barra de progresso.
 * Sem JavaScript a página continua completa. Com "reduzir movimento" ligado, nada se mexe.
 */
export default function EfeitosTattoo() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const raiz = ref.current?.closest<HTMLElement>(".tt");
    if (!raiz) return;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    raiz.setAttribute("data-js", "");
    const limpar: (() => void)[] = [];

    /* entrada das seções */
    const revelar = raiz.querySelectorAll<HTMLElement>("[data-rv]");
    if (calmo) {
      revelar.forEach((el) => el.classList.add("tt-in"));
    } else {
      const obs = new IntersectionObserver(
        (itens) => {
          for (const it of itens) {
            if (!it.isIntersecting) continue;
            it.target.classList.add("tt-in");
            obs.unobserve(it.target);
          }
        },
        { threshold: 0, rootMargin: "0px 0px -12% 0px" },
      );
      revelar.forEach((el) => obs.observe(el));
      limpar.push(() => obs.disconnect());
    }

    /* progresso e topo */
    const topo = raiz.querySelector<HTMLElement>(".tt-topo");
    let quadroRolagem = 0;
    const rolagem = () => {
      quadroRolagem = 0;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      raiz.style.setProperty("--progresso", String(total > 0 ? window.scrollY / total : 0));
      topo?.toggleAttribute("data-rolou", window.scrollY > 40);
    };
    const pedirRolagem = () => {
      if (!quadroRolagem) quadroRolagem = requestAnimationFrame(rolagem);
    };
    window.addEventListener("scroll", pedirRolagem, { passive: true });
    rolagem();
    limpar.push(() => {
      window.removeEventListener("scroll", pedirRolagem);
      cancelAnimationFrame(quadroRolagem);
    });

    /* lanterna do topo: segue o ponteiro com um leve atraso */
    const hero = raiz.querySelector<HTMLElement>(".tt-hero");
    const foto = hero?.querySelector<HTMLElement>(".tt-hero-foto");
    const sombra = hero?.querySelector<HTMLElement>(".tt-hero-sombra");
    if (hero && foto && sombra && !calmo) {
      let alvoX = 0;
      let alvoY = 0;
      let x = 0;
      let y = 0;
      let ativo = false;
      let quadro = 0;
      const passo = () => {
        x += (alvoX - x) * 0.14;
        y += (alvoY - y) * 0.14;
        sombra.style.setProperty("--mx", `${x.toFixed(1)}px`);
        sombra.style.setProperty("--my", `${y.toFixed(1)}px`);
        quadro = Math.abs(alvoX - x) + Math.abs(alvoY - y) > 0.5 ? requestAnimationFrame(passo) : 0;
      };
      const mover = (e: PointerEvent) => {
        const r = foto.getBoundingClientRect();
        alvoX = e.clientX - r.left;
        alvoY = e.clientY - r.top;
        if (!ativo) {
          const atual = getComputedStyle(sombra);
          x = parseFloat(atual.getPropertyValue("--mx")) || alvoX;
          y = parseFloat(atual.getPropertyValue("--my")) || alvoY;
          if (atual.getPropertyValue("--mx").trim().endsWith("%")) {
            x = (r.width * x) / 100;
            y = (r.height * y) / 100;
          }
          ativo = true;
          sombra.setAttribute("data-mao", "");
        }
        if (!quadro) quadro = requestAnimationFrame(passo);
      };
      hero.addEventListener("pointermove", mover, { passive: true });
      hero.addEventListener("pointerdown", mover, { passive: true });
      limpar.push(() => {
        hero.removeEventListener("pointermove", mover);
        hero.removeEventListener("pointerdown", mover);
        cancelAnimationFrame(quadro);
      });
    }

    /* cursor de máquina de tatuagem (caneta): zumbe sobre o que é clicável
       e deixa um ponto de tinta a cada clique */
    const cursor = raiz.querySelector<HTMLElement>(".tt-cursor");
    if (cursor && fino && !calmo) {
      raiz.setAttribute("data-cursor", "");
      cursor.setAttribute("data-fora", "");
      const mover = (e: PointerEvent) => {
        cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        cursor.removeAttribute("data-fora");
        const alvo = e.target instanceof Element ? e.target.closest("a, button, input, textarea, label, [role=tab]") : null;
        cursor.toggleAttribute("data-alvo", Boolean(alvo));
      };
      const apertar = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        cursor.setAttribute("data-aperta", "");
        const tinta = document.createElement("span");
        tinta.className = "tt-tinta";
        tinta.style.left = `${e.clientX}px`;
        tinta.style.top = `${e.clientY}px`;
        window.setTimeout(() => tinta.remove(), 1000);
        raiz.appendChild(tinta);
      };
      const soltar = () => cursor.removeAttribute("data-aperta");
      const sair = () => cursor.toggleAttribute("data-fora", true);
      const entrar = () => cursor.toggleAttribute("data-fora", false);
      window.addEventListener("pointermove", mover, { passive: true });
      window.addEventListener("pointerdown", apertar, { passive: true });
      window.addEventListener("pointerup", soltar, { passive: true });
      document.addEventListener("pointerleave", sair);
      document.addEventListener("pointerenter", entrar);
      limpar.push(() => {
        window.removeEventListener("pointermove", mover);
        window.removeEventListener("pointerdown", apertar);
        window.removeEventListener("pointerup", soltar);
        document.removeEventListener("pointerleave", sair);
        document.removeEventListener("pointerenter", entrar);
        raiz.removeAttribute("data-cursor");
      });
    }

    return () => {
      for (const fn of limpar) fn();
      raiz.removeAttribute("data-js");
    };
  }, []);

  return <span ref={ref} hidden />;
}
