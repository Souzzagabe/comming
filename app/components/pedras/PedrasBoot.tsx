"use client";

import { useEffect } from "react";
import type { Palco } from "./palco";

/** Pergunta antes de baixar o 3D: sem WebGL2 as fotos ficam e o console continua limpo. */
const temWebgl = () => {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
};

/**
 * Liga as pedras 3D (topo, "GS." em Sobre e Serviços) sem atrasar a abertura. No computador o
 * módulo vem quando o navegador fica ocioso; no celular, no primeiro toque ou rolagem, ou sozinho
 * alguns segundos depois. Até lá, com movimento reduzido, sem WebGL ou sem JS, valem as fotos
 * paradas das mesmas pedras (.hero-pedras-foto e .letras-foto).
 */
export default function PedrasBoot() {
  useEffect(() => {
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)");
    const raiz = document.documentElement;
    const gestos = ["pointerdown", "scroll", "keydown"] as const;
    let vivo = true;
    let palco: Palco | null = null;
    let geracao = 0;
    let espera = 0;
    let olho: MutationObserver | undefined;

    // data-stones é o sinal que a medição do site lê (lib/telemetry/collectors.ts)
    const acender = () => {
      raiz.classList.add("pedras-on");
      raiz.dataset.stones = "webgl";
    };
    const apagar = () => {
      raiz.classList.remove("pedras-on");
      delete raiz.dataset.stones;
    };
    const desligar = () => {
      geracao++;
      clearTimeout(espera);
      olho?.disconnect();
      gestos.forEach((g) => window.removeEventListener(g, chamar));
      apagar();
      palco?.destruir();
      palco = null;
    };
    const carregar = async () => {
      const minha = geracao;
      const vale = () => vivo && minha === geracao;
      if (!vale() || !temWebgl()) return;
      try {
        const { criarPalco } = await import("./palco");
        if (!vale()) return;
        const novo = await criarPalco({
          leve: window.innerWidth < 960 || window.matchMedia("(pointer: coarse)").matches,
          vivo: vale,
          aoPronto: acender,
          aoPerder: desligar,
        });
        if (vale()) palco = novo;
        else novo?.destruir();
      } catch {
        apagar(); // sem WebGL ficam as fotos
      }
    };
    const ocioso = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(carregar, { timeout: 1500 });
      else setTimeout(carregar, 300);
    };
    function chamar() {
      clearTimeout(espera);
      gestos.forEach((g) => window.removeEventListener(g, chamar));
      ocioso();
    }
    const agendar = () => {
      if (window.innerWidth >= 960) return ocioso();
      gestos.forEach((g) => window.addEventListener(g, chamar, { passive: true }));
      espera = window.setTimeout(chamar, 4000);
    };
    const comecar = () => {
      if (calmo.matches) return;
      if (document.body.classList.contains("page-ready")) return agendar();
      olho = new MutationObserver(() => {
        if (!document.body.classList.contains("page-ready")) return;
        olho?.disconnect();
        agendar();
      });
      olho.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    };
    const mudou = () => {
      desligar();
      comecar();
    };
    comecar();
    calmo.addEventListener("change", mudou);
    return () => {
      vivo = false;
      calmo.removeEventListener("change", mudou);
      desligar();
    };
  }, []);

  return null;
}
