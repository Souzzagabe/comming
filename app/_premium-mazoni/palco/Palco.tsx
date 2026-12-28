"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { OpcoesDiretor } from "./diretor";

const ESTILO: CSSProperties = {
  position: "fixed",
  insetInline: 0,
  top: 0,
  width: "100%",
  height: "100lvh",
  zIndex: 0,
  display: "block",
  pointerEvents: "none",
};

type Conexao = { saveData?: boolean };

/** Dá para ter 3D aqui? Sem movimento reduzido, sem economia de dados e com WebGL2. */
function podeTer3d(): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if ((navigator as Navigator & { connection?: Conexao }).connection?.saveData) return false;
  return typeof WebGL2RenderingContext !== "undefined";
}

/**
 * Canvas fixo atrás da página. O JavaScript pesado (three, gsap, lenis) só chega depois da primeira pintura:
 * no computador assim que a página fica ociosa; no celular no primeiro toque ou rolagem (ou após 2,5 s).
 */
export default function Palco({ teste }: { teste?: OpcoesDiretor["teste"] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const html = document.documentElement;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    let encerra: (() => void) | null = null;
    let limpa: (() => void) | null = null;
    let vez = 0;

    const comeca = () => {
      const minha = ++vez;
      if (!podeTer3d()) {
        html.dataset.mz = "parado";
        return;
      }
      const importa = async () => {
        limpa?.();
        limpa = null;
        try {
          const { iniciaDiretor } = await import("./diretor");
          if (minha !== vez) return;
          const fim = await iniciaDiretor({ canvas, base: "/modelos/mazoni/3d/", teste });
          if (minha !== vez) fim();
          else encerra = fim;
        } catch {
          if (minha === vez) html.dataset.mz = "parado";
        }
      };

      const celular = matchMedia("(pointer: coarse)").matches && !teste;
      let ocioso = 0;
      const agenda = () => {
        if ("requestIdleCallback" in window) ocioso = requestIdleCallback(() => void importa(), { timeout: celular ? 400 : 900 });
        else ocioso = setTimeout(() => void importa(), 120) as unknown as number;
      };
      if (celular) {
        const sinais = ["pointerdown", "touchstart", "scroll", "keydown"] as const;
        const acorda = () => {
          for (const s of sinais) window.removeEventListener(s, acorda);
          clearTimeout(relogio);
          agenda();
        };
        for (const s of sinais) window.addEventListener(s, acorda, { passive: true });
        const relogio = setTimeout(acorda, 2500);
        limpa = () => {
          for (const s of sinais) window.removeEventListener(s, acorda);
          clearTimeout(relogio);
        };
      } else if (document.readyState === "complete") {
        agenda();
        limpa = () => ("cancelIdleCallback" in window ? cancelIdleCallback(ocioso) : clearTimeout(ocioso));
      } else {
        window.addEventListener("load", agenda, { once: true });
        limpa = () => {
          window.removeEventListener("load", agenda);
          if (ocioso) {
            if ("cancelIdleCallback" in window) cancelIdleCallback(ocioso);
            else clearTimeout(ocioso);
          }
        };
      }
    };
    const para = () => {
      vez++;
      limpa?.();
      limpa = null;
      encerra?.();
      encerra = null;
    };
    const aoMudar = () => {
      para();
      comeca();
    };
    comeca();
    quieto.addEventListener("change", aoMudar);
    return () => {
      quieto.removeEventListener("change", aoMudar);
      para();
      delete html.dataset.mz;
    };
  }, [teste]);

  return <canvas ref={ref} className="mz-palco" aria-hidden="true" style={ESTILO} />;
}
