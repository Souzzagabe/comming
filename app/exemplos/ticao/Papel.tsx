"use client";

import { useEffect, useRef, useState } from "react";
import type { Fogo } from "./fogo";

/** Abertura: o papel cobre a foto e o visitante põe fogo nele. */
export default function Papel() {
  const secao = useRef<HTMLElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const parado = useRef<HTMLCanvasElement>(null);
  const fogo = useRef<Fogo | null>(null);
  const ligar = useRef<() => void>(() => {});
  const pediu = useRef(false);
  const [aceso, setAceso] = useState(false);
  const [fase, setFase] = useState<"foto" | "papel" | "aberto">("foto");
  const [calmo, setCalmo] = useState(false);

  useEffect(() => {
    let vivo = true;
    let aberto = false;
    let espera = 0;
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cs = getComputedStyle(secao.current!);
    const familia = (v: string) => cs.getPropertyValue(v).trim() || "serif";
    const titulo = familia("--tc-titulo");
    const mao = familia("--tc-mao");
    let visivel = true;
    const olho = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      fogo.current?.ativo(visivel);
    });
    olho.observe(secao.current!);
    // 1. o papel aparece parado, num canvas simples e leve
    const mostrarPapel = async () => {
      const [{ desenharPapel }] = await Promise.all([
        import("./desenho"),
        document.fonts.load(`80px ${titulo.split(",")[0]}`),
        document.fonts.load(`40px ${mao.split(",")[0]}`),
      ]);
      const c = parado.current;
      if (!vivo || !c) return;
      const escala = Math.min(window.devicePixelRatio || 1, c.clientWidth < 760 ? 1.6 : 1.5);
      const [w, h] = [c.clientWidth, c.clientHeight];
      c.width = Math.round(w * escala);
      c.height = Math.round(h * escala);
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.scale(escala, escala);
      for (const _ of desenharPapel(g, w, h, titulo, mao)) {
        void _;
        await new Promise((r) => setTimeout(r, 0));
        if (!vivo) return;
      }
      setCalmo(reduzir);
      setFase((f) => (f === "foto" ? "papel" : f));
      if (window.innerWidth >= 760) ligar.current();
      else espera = window.setTimeout(() => ligar.current(), 4000);
    };
    // 2. o fogo só é ligado quando alguém toca, ou sozinho depois de alguns segundos
    let chamou = false;
    ligar.current = async () => {
      if (chamou) return;
      chamou = true;
      clearTimeout(espera);
      const [{ criarFogo }, { desenharPapel }] = await Promise.all([import("./fogo"), import("./desenho")]);
      if (!vivo || !tela.current) return;
      const f = await criarFogo(tela.current, {
        calmo: reduzir,
        desenhar: (g, w, h) => desenharPapel(g, w, h, titulo, mao),
        aoQueimar: (fr) => {
          const sim = fr > 0.5;
          if (sim === aberto) return;
          aberto = sim;
          if (vivo) setFase(sim ? "aberto" : "papel");
        },
        aoPronto: () =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              if (!vivo) return;
              setAceso(true);
              if (pediu.current) fogo.current?.acenderTudo();
            }),
          ),
      });
      if (!vivo) return f?.destruir();
      // sem WebGL não há fogo: fica a foto com o convite para reservar
      if (!f) return setFase("foto");
      fogo.current = f;
      f.ativo(visivel);
    };
    // a foto e o texto carregam primeiro
    if (document.readyState === "complete") mostrarPapel();
    else window.addEventListener("load", mostrarPapel, { once: true });
    return () => {
      vivo = false;
      window.removeEventListener("load", mostrarPapel);
      clearTimeout(espera);
      olho.disconnect();
      fogo.current?.destruir();
      fogo.current = null;
    };
  }, []);

  const queimar = () => {
    if (calmo) return setFase("aberto");
    if (aceso) return fogo.current?.acenderTudo();
    pediu.current = true;
    ligar.current();
  };
  const refazer = () => {
    fogo.current?.papelNovo();
    setFase("papel");
  };

  return (
    <section ref={secao} className={`tc-abre tc-${fase} ${calmo ? "tc-calmo" : ""}`}>
      <picture>
        <source media="(max-width: 760px) and (orientation: portrait)" srcSet="/modelos/ticao/grelha-cel.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/modelos/premium-bar/grelha.webp" alt="Corte de carne com osso na grelha, com fogo embaixo" width={1400} height={933} fetchPriority="high" />
      </picture>
      <div className="tc-abre-txt">
        <h1>
          <span className="vt-sr">Tição, parrilla de lenha. </span>
          Agora tá no ponto.
        </h1>
        <p>Carne na lenha, de quarta a domingo, a partir das 19h.</p>
        <a className="tc-botao" href="#tc-mesa">
          Reservar mesa
        </a>
      </div>
      {!aceso && <canvas ref={parado} className="tc-parado" aria-hidden="true" />}
      <canvas ref={tela} aria-hidden="true" onPointerDown={() => ligar.current()} />
      {fase !== "foto" && (
        <button type="button" className="tc-isqueiro" onClick={fase === "papel" ? queimar : refazer}>
          {fase === "papel" ? "Queimar tudo" : "Papel novo"}
        </button>
      )}
    </section>
  );
}
