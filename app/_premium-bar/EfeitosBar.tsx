"use client";

import { useEffect, useRef } from "react";

type Turno = null | { abre: string; fecha: string };

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

const minutos = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + b;
};
const hora = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return b ? `${a}h${String(b).padStart(2, "0")}` : `${a}h`;
};

/** Diz se a casa está aberta agora, no horário de Brasília, contando turnos que passam da meia-noite. */
function statusHoje(semana: Turno[]): { aberto: boolean; texto: string } {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const valor = (t: string) => partes.find((p) => p.type === t)?.value ?? "";
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(valor("weekday"));
  const agora = Number(valor("hour")) * 60 + Number(valor("minute"));

  const ontem = semana[(dia + 6) % 7];
  if (ontem && minutos(ontem.fecha) <= minutos(ontem.abre) && agora < minutos(ontem.fecha)) {
    return { aberto: true, texto: `Aberto agora · até ${hora(ontem.fecha)}` };
  }
  const hoje = semana[dia];
  if (hoje) {
    const abre = minutos(hoje.abre);
    const fecha = minutos(hoje.fecha);
    const virada = fecha <= abre;
    if (agora >= abre && (virada || agora < fecha)) return { aberto: true, texto: `Aberto agora · até ${hora(hoje.fecha)}` };
    if (agora < abre) return { aberto: false, texto: `Fechado agora · abre hoje às ${hora(hoje.abre)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const t = semana[(dia + i) % 7];
    if (t) {
      const quando = i === 1 ? "amanhã" : DIAS[(dia + i) % 7];
      return { aberto: false, texto: `Fechado agora · abre ${quando} às ${hora(t.abre)}` };
    }
  }
  return { aberto: false, texto: "Fechado agora" };
}

/**
 * Animações discretas do site Premium de bar: entrada das seções, contadores, manifesto que acende,
 * foto do topo com leve paralaxe, luz dourada nos cartões e o status "aberto agora".
 * Sem JavaScript a página continua completa. Com "reduzir movimento" ligado, nada se mexe.
 */
export default function EfeitosBar() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const raiz = ref.current?.closest<HTMLElement>(".bv");
    if (!raiz) return;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    raiz.setAttribute("data-js", "");
    const limpar: (() => void)[] = [];

    /* status de hoje */
    const hojeEl = raiz.querySelector<HTMLElement>("[data-hoje]");
    if (hojeEl) {
      const atualizar = () => {
        try {
          const s = statusHoje(JSON.parse(hojeEl.dataset.hoje ?? "[]") as Turno[]);
          const alvo = hojeEl.querySelector("[data-hoje-texto]");
          if (alvo) alvo.textContent = s.texto;
          hojeEl.toggleAttribute("data-aberto", s.aberto);
          hojeEl.setAttribute("data-pronto", "");
        } catch {
          /* mantém o texto fixo */
        }
      };
      atualizar();
      const id = window.setInterval(atualizar, 60_000);
      limpar.push(() => window.clearInterval(id));
    }

    /* entrada das seções */
    const revelar = raiz.querySelectorAll<HTMLElement>("[data-rv]");
    if (calmo) {
      revelar.forEach((el) => el.classList.add("bv-in"));
    } else {
      const obs = new IntersectionObserver(
        (itens) => {
          for (const it of itens) {
            if (!it.isIntersecting) continue;
            it.target.classList.add("bv-in");
            obs.unobserve(it.target);
          }
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
      revelar.forEach((el) => obs.observe(el));
      limpar.push(() => obs.disconnect());
    }

    /* contadores */
    if (!calmo) {
      const formatar = (v: number, casas: number, milhar: boolean) =>
        v.toLocaleString("pt-BR", {
          minimumFractionDigits: casas,
          maximumFractionDigits: casas,
          useGrouping: milhar,
        });
      const contadores = raiz.querySelectorAll<HTMLElement>("[data-conta]");
      contadores.forEach((el) => {
        if (el.getBoundingClientRect().top > window.innerHeight)
          el.textContent = formatar(0, Number(el.dataset.casas), el.hasAttribute("data-milhar"));
      });
      const obsConta = new IntersectionObserver(
        (itens) => {
          for (const it of itens) {
            if (!it.isIntersecting) continue;
            obsConta.unobserve(it.target);
            const el = it.target as HTMLElement;
            const alvo = Number(el.dataset.conta);
            const casas = Number(el.dataset.casas);
            const milhar = el.hasAttribute("data-milhar");
            const inicio = performance.now();
            const passo = (agora: number) => {
              const t = Math.min(1, (agora - inicio) / 1800);
              el.textContent = formatar(alvo * (1 - Math.pow(1 - t, 4)), casas, milhar);
              if (t < 1) requestAnimationFrame(passo);
            };
            requestAnimationFrame(passo);
          }
        },
        { threshold: 0.6 },
      );
      contadores.forEach((el) => obsConta.observe(el));
      limpar.push(() => obsConta.disconnect());
    }

    /* rolagem: barra de progresso, topo, foto do topo e manifesto */
    const topo = raiz.querySelector<HTMLElement>(".bv-topo");
    const hero = raiz.querySelector<HTMLElement>(".bv-hero");
    const manifesto = raiz.querySelector<HTMLElement>("[data-manifesto]");
    let quadro = 0;
    const rolagem = () => {
      quadro = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const total = document.documentElement.scrollHeight - vh;
      raiz.style.setProperty("--progresso", String(total > 0 ? y / total : 0));
      topo?.toggleAttribute("data-rolou", y > 40);
      if (calmo) return;
      if (hero && y < vh * 1.2) hero.style.setProperty("--hy", `${(y * 0.25).toFixed(1)}px`);
      if (manifesto) {
        const r = manifesto.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
        manifesto.style.setProperty("--p", p.toFixed(3));
      }
    };
    const pedir = () => {
      if (!quadro) quadro = requestAnimationFrame(rolagem);
    };
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    rolagem();
    limpar.push(() => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      cancelAnimationFrame(quadro);
    });

    /* luz dourada que segue o mouse nos cartões */
    if (fino && !calmo) {
      const mover = (e: PointerEvent) => {
        const luz = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-luz]") : null;
        if (!luz) return;
        const r = luz.getBoundingClientRect();
        luz.style.setProperty("--mx", `${e.clientX - r.left}px`);
        luz.style.setProperty("--my", `${e.clientY - r.top}px`);
      };
      raiz.addEventListener("pointermove", mover, { passive: true });
      limpar.push(() => raiz.removeEventListener("pointermove", mover));
    }

    return () => {
      for (const fn of limpar) fn();
      raiz.removeAttribute("data-js");
    };
  }, []);

  return <span ref={ref} hidden />;
}
