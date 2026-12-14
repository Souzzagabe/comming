"use client";

import { useEffect, useRef } from "react";

/**
 * Animações do exemplo Premium: entrada das seções, contadores, faixa que acelera com a rolagem,
 * manifesto que acende, método que rola de lado, carrossel, cursor, botões magnéticos e luz nos cartões.
 * Sem JavaScript a página continua completa. Com "reduzir movimento" ligado, quase nada se mexe.
 */
export default function Efeitos() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const raiz = ref.current?.closest<HTMLElement>(".vp");
    if (!raiz) return;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const largo = window.matchMedia("(min-width: 900px)");
    raiz.setAttribute("data-js", "");
    const limpar: (() => void)[] = [];
    const ouvir = <K extends keyof WindowEventMap>(
      alvo: Window | HTMLElement,
      tipo: K,
      fn: (e: WindowEventMap[K]) => void,
      opcoes?: AddEventListenerOptions,
    ) => {
      alvo.addEventListener(tipo, fn as EventListener, opcoes);
      limpar.push(() => alvo.removeEventListener(tipo, fn as EventListener, opcoes));
    };

    /* entrada das seções */
    const revelar = raiz.querySelectorAll<HTMLElement>("[data-rv]");
    if (calmo) {
      revelar.forEach((el) => el.classList.add("vp-in"));
    } else {
      const obs = new IntersectionObserver(
        (itens) => {
          for (const it of itens) {
            if (!it.isIntersecting) continue;
            it.target.classList.add("vp-in");
            obs.unobserve(it.target);
          }
        },
        { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
      );
      revelar.forEach((el) => obs.observe(el));
      limpar.push(() => obs.disconnect());
    }

    /* contadores */
    if (!calmo) {
      const contadores = raiz.querySelectorAll<HTMLElement>("[data-conta]");
      const formatar = (v: number, casas: number) => v.toFixed(casas).replace(".", ",");
      contadores.forEach((el) => {
        if (el.getBoundingClientRect().top > window.innerHeight) el.textContent = formatar(0, Number(el.dataset.casas));
      });
      const obsConta = new IntersectionObserver(
        (itens) => {
          for (const it of itens) {
            if (!it.isIntersecting) continue;
            obsConta.unobserve(it.target);
            const el = it.target as HTMLElement;
            const alvo = Number(el.dataset.conta);
            const casas = Number(el.dataset.casas);
            const inicio = performance.now();
            const passo = (agora: number) => {
              const t = Math.min(1, (agora - inicio) / 1400);
              el.textContent = formatar(alvo * (1 - Math.pow(1 - t, 4)), casas);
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

    /* rolagem: barra de progresso, topo, foto do topo, manifesto e método de lado */
    const topo = raiz.querySelector<HTMLElement>(".vp-topo");
    const hero = raiz.querySelector<HTMLElement>(".vp-hero");
    const manifesto = raiz.querySelector<HTMLElement>("[data-manifesto]");
    const lado = raiz.querySelector<HTMLElement>("[data-lado]");
    const trilho = raiz.querySelector<HTMLElement>("[data-lado-trilho]");
    let quadroRolagem = 0;

    const rolagem = () => {
      quadroRolagem = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const total = document.documentElement.scrollHeight - vh;
      raiz.style.setProperty("--progresso", String(total > 0 ? y / total : 0));
      topo?.toggleAttribute("data-rolou", y > 40);
      if (calmo) return;
      if (hero && y < vh * 1.2) hero.style.setProperty("--hy", `${y * 0.3}px`);
      if (manifesto) {
        const r = manifesto.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.25)));
        manifesto.style.setProperty("--p", p.toFixed(3));
      }
      if (lado && trilho) {
        if (largo.matches) {
          const r = lado.getBoundingClientRect();
          const p = Math.min(1, Math.max(0, -r.top / (r.height - vh)));
          const distancia = trilho.scrollWidth - trilho.clientWidth;
          trilho.style.transform = `translate3d(${-p * distancia}px,0,0)`;
          lado.style.setProperty("--mp", p.toFixed(3));
        } else {
          trilho.style.transform = "";
        }
      }
    };
    const pedirRolagem = () => {
      if (!quadroRolagem) quadroRolagem = requestAnimationFrame(rolagem);
    };
    ouvir(window, "scroll", pedirRolagem, { passive: true });
    ouvir(window, "resize", pedirRolagem);
    rolagem();
    limpar.push(() => cancelAnimationFrame(quadroRolagem));

    /* faixa que corre: acelera e muda de sentido com a rolagem */
    if (!calmo) {
      const faixa = raiz.querySelector<HTMLElement>(".vp-corre");
      const trilhos = Array.from(raiz.querySelectorAll<HTMLElement>("[data-corre]"));
      let visivel = false;
      let deslocamento = 0;
      let velocidade = 0;
      let sentido = 1;
      let ultimoY = window.scrollY;
      let ultimoT = performance.now();
      let quadro = 0;
      const animar = (agora: number) => {
        const dt = Math.min(64, agora - ultimoT);
        ultimoT = agora;
        const y = window.scrollY;
        const dy = y - ultimoY;
        ultimoY = y;
        if (dy !== 0) sentido = dy > 0 ? 1 : -1;
        velocidade += (Math.min(60, Math.abs(dy)) - velocidade) * 0.12;
        deslocamento += sentido * (0.05 + velocidade * 0.035) * dt;
        for (const t of trilhos) {
          const grupo = t.firstElementChild as HTMLElement | null;
          const w = grupo?.offsetWidth ?? 0;
          if (!w) continue;
          const dir = Number(t.dataset.corre);
          const x = (((deslocamento * dir) % w) + w) % w;
          t.style.transform = `translate3d(${-x}px,0,0)`;
        }
        if (visivel) quadro = requestAnimationFrame(animar);
      };
      if (faixa) {
        const obsFaixa = new IntersectionObserver(([it]) => {
          visivel = it.isIntersecting;
          if (visivel && !quadro) {
            ultimoT = performance.now();
            ultimoY = window.scrollY;
            quadro = requestAnimationFrame(animar);
          } else if (!visivel) {
            cancelAnimationFrame(quadro);
            quadro = 0;
          }
        });
        obsFaixa.observe(faixa);
        limpar.push(() => {
          obsFaixa.disconnect();
          cancelAnimationFrame(quadro);
        });
      }
    }

    /* carrossel de depoimentos */
    const lista = raiz.querySelector<HTMLElement>("[data-carrossel-lista]");
    ouvir(raiz, "click", (e) => {
      const botao = (e.target as Element).closest<HTMLElement>("[data-carrossel]");
      if (!botao || !lista) return;
      const item = lista.firstElementChild as HTMLElement | null;
      const passo = (item?.offsetWidth ?? 320) + 24;
      lista.scrollBy({ left: Number(botao.dataset.carrossel) * passo, behavior: calmo ? "auto" : "smooth" });
    });

    /* mouse: cursor, botões magnéticos, luz nos cartões e cartão do app inclinando */
    if (fino && !calmo) {
      raiz.classList.add("vp-com-cursor");
      const cursor = raiz.querySelector<HTMLElement>(".vp-cursor");
      const rotulo = cursor?.querySelector("span");
      const app = raiz.querySelector<HTMLElement>(".vp-app");
      let alvoX = -100;
      let alvoY = -100;
      let x = -100;
      let y = -100;
      let ultimo: PointerEvent | null = null;
      let ima: HTMLElement | null = null;
      let quadro = 0;

      const seguir = () => {
        x += (alvoX - x) * 0.2;
        y += (alvoY - y) * 0.2;
        if (cursor) cursor.style.transform = `translate3d(${x}px,${y}px,0)`;
        quadro = Math.abs(alvoX - x) + Math.abs(alvoY - y) > 0.3 ? requestAnimationFrame(seguir) : 0;
      };

      const aplicar = () => {
        const e = ultimo;
        if (!e) return;
        alvoX = e.clientX;
        alvoY = e.clientY;
        if (!quadro) quadro = requestAnimationFrame(seguir);

        const el = e.target instanceof Element ? e.target : null;
        const sobre = el?.closest<HTMLElement>("a, button, label, [data-cursor]");
        cursor?.toggleAttribute("data-grande", Boolean(sobre));
        const texto = sobre?.dataset.cursor ?? "";
        if (rotulo && rotulo.textContent !== texto) rotulo.textContent = texto;
        cursor?.toggleAttribute("data-texto", Boolean(texto));

        const luz = el?.closest<HTMLElement>("[data-luz]");
        if (luz) {
          const r = luz.getBoundingClientRect();
          luz.style.setProperty("--mx", `${e.clientX - r.left}px`);
          luz.style.setProperty("--my", `${e.clientY - r.top}px`);
        }

        const novoIma = el?.closest<HTMLElement>("[data-ima]") ?? null;
        if (ima && ima !== novoIma) ima.style.transform = "";
        ima = novoIma;
        if (ima) {
          const r = ima.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          ima.style.transform = `translate(${dx * 0.22}px, ${dy * 0.32}px)`;
        }

        if (app && hero) {
          const r = hero.getBoundingClientRect();
          if (e.clientY < r.bottom) {
            const rx = ((e.clientY - r.top) / r.height - 0.5) * -8;
            const ry = ((e.clientX - r.left) / r.width - 0.5) * 10;
            app.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
            app.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
          }
        }
      };

      ouvir(
        window,
        "pointermove",
        (e) => {
          ultimo = e;
          aplicar();
        },
        { passive: true },
      );
      ouvir(document.documentElement, "pointerleave", () => {
        alvoX = alvoY = -100;
        if (ima) ima.style.transform = "";
        ima = null;
      });
      limpar.push(() => {
        cancelAnimationFrame(quadro);
        raiz.classList.remove("vp-com-cursor");
      });
    }

    const mudouLargura = () => pedirRolagem();
    largo.addEventListener("change", mudouLargura);
    limpar.push(() => largo.removeEventListener("change", mudouLargura));

    return () => {
      for (const fn of limpar) fn();
      raiz.removeAttribute("data-js");
    };
  }, []);

  return <span ref={ref} hidden />;
}
