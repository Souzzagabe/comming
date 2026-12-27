"use client";

import { useEffect, useRef, useState } from "react";
import { SABORES } from "./dados";
import type { Palco } from "./palco";

const FAIXA = 44;
const degrau = (a: number, b: number, x: number) => {
  const f = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return f * f * (3 - 2 * f);
};

/** Palco fixo: rolar a página troca o sabor; arrastar gira a lata. */
export default function Lata() {
  const secao = useRef<HTMLElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);
  const [atual, setAtual] = useState(0);

  useEffect(() => {
    const sec = secao.current!;
    const cx = caixa.current!;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const camadas = [...sec.querySelectorAll<HTMLElement>(".xd-camada")];
    const textos = [...sec.querySelectorAll<HTMLElement>(".xd-info")];
    let palco: Palco | null = null;
    let vivo = true;
    let quadro = 0;
    let ultimo = -1;

    const posicionar = () => {
      quadro = 0;
      const curso = sec.offsetHeight - window.innerHeight + FAIXA;
      const p = Math.min(1, Math.max(0, (FAIXA - sec.getBoundingClientRect().top) / curso)) * (SABORES.length - 1);
      const i = Math.min(SABORES.length - 2, Math.floor(p));
      const t = i + (calmo ? (p - i > 0.5 ? 1 : 0) : degrau(0.22, 0.78, p - i));
      camadas.forEach((c, k) => {
        c.style.transform = `translate3d(0,${Math.max(0, Math.min(1, k - t)) * 112}%,0)`;
      });
      textos.forEach((x, k) => {
        const d = k - t;
        x.style.opacity = String(Math.max(0, 1 - Math.abs(d) * 2.6));
        x.style.transform = `translate3d(0,${d * 70}px,0)`;
      });
      const n = Math.round(t);
      if (n !== ultimo) {
        ultimo = n;
        setAtual(n);
      }
      palco?.ir(t);
    };
    const aoRolar = () => {
      if (!quadro) quadro = requestAnimationFrame(posicionar);
    };
    posicionar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    let visivel = true;
    const olho = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      palco?.ativo(visivel);
    });
    olho.observe(sec);

    const carregar = async () => {
      try {
        const fonte = getComputedStyle(cx).getPropertyValue("--xd-titulo").trim() || "serif";
        const [{ criarPalco }] = await Promise.all([import("./palco"), document.fonts.load(`100px ${fonte.split(",")[0]}`)]);
        if (!vivo) return;
        const novo = await criarPalco(cx, {
          leve: window.innerWidth < 760,
          calmo,
          fonte,
          vivo: () => vivo,
          aoPronto: () => vivo && setPronto(true),
        });
        if (!vivo) return novo?.destruir();
        palco = novo;
        palco?.ativo(visivel);
        posicionar();
      } catch (erro) {
        if (process.env.NODE_ENV !== "production") console.error(erro);
        // Sem WebGL, a imagem da lata continua no lugar.
      }
    };
    const quando = () => ("requestIdleCallback" in window ? window.requestIdleCallback(carregar, { timeout: 1500 }) : setTimeout(carregar, 300));
    // no celular a imagem da lata já está na tela: o 3D vem no primeiro toque ou rolagem, ou sozinho depois de alguns segundos
    const gestos = ["pointerdown", "scroll", "keydown"] as const;
    let espera = 0;
    let chamou = false;
    const chamar = () => {
      if (chamou) return;
      chamou = true;
      clearTimeout(espera);
      gestos.forEach((g) => window.removeEventListener(g, chamar));
      quando();
    };
    const ocioso = () => {
      if (window.innerWidth >= 760) return chamar();
      gestos.forEach((g) => window.addEventListener(g, chamar, { passive: true }));
      espera = window.setTimeout(chamar, 4000);
    };
    if (document.readyState === "complete") ocioso();
    else window.addEventListener("load", ocioso, { once: true });

    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
      olho.disconnect();
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      window.removeEventListener("load", ocioso);
      gestos.forEach((g) => window.removeEventListener(g, chamar));
      clearTimeout(espera);
      palco?.destruir();
    };
  }, []);

  const ir = (i: number) => {
    const sec = secao.current!;
    const curso = sec.offsetHeight - window.innerHeight + FAIXA;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: sec.offsetTop - FAIXA + (curso * i) / (SABORES.length - 1), behavior: calmo ? "instant" : "smooth" });
  };

  return (
    <section ref={secao} className="xd-secao" aria-label="Sabores">
      <div className="xd-palco" style={{ "--tinta": SABORES[atual].tinta, "--fundo": SABORES[atual].fundo } as React.CSSProperties}>
        <h1 className="vt-sr">Xodó, refrigerante de fruta brasileira</h1>
        {SABORES.map((s, i) => (
          <div key={s.id} className="xd-camada" aria-hidden="true" style={{ "--f": s.fundo, "--l": s.letra, zIndex: i } as React.CSSProperties}>
            {i > 0 && (
              <svg className="xd-onda" viewBox="0 0 1200 60" preserveAspectRatio="none">
                <path d="M0 62V34Q75 4 150 34T300 34T450 34T600 34T750 34T900 34T1050 34T1200 34V62z" fill={s.fundo} />
              </svg>
            )}
            <span style={{ "--n": s.nome.length } as React.CSSProperties}>{s.nome}</span>
          </div>
        ))}

        <div ref={caixa} className={`xd-3d ${pronto ? "xd-pronto" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/modelos/xodo/lata-2.webp" alt="Lata vermelha e amarela do refrigerante Xodó, sabor caju" width={560} height={1000} fetchPriority="high" />
        </div>

        <header className="xd-topo">
          <span className="xd-logo" aria-hidden="true">
            Xodó
          </span>
          <a href="#xd-caixa">Montar minha caixa</a>
        </header>

        {SABORES.map((s, i) => (
          <article key={s.id} className="xd-info" inert={i !== atual} style={{ color: s.tinta }}>
            <h2>
              <span className="vt-sr">{s.nome}: </span>
              {s.chamada}
            </h2>
            <p>{s.texto}</p>
          </article>
        ))}

        <nav className="xd-sabores" aria-label="Escolher sabor">
          {SABORES.map((s, i) => (
            <button key={s.id} type="button" aria-current={i === atual ? "true" : undefined} onClick={() => ir(i)}>
              <i style={{ background: s.rotulo[0], borderColor: s.rotulo[1] }} />
              {s.nome}
            </button>
          ))}
        </nav>
        <p className="xd-dica">Arraste para girar a lata</p>
      </div>
    </section>
  );
}
