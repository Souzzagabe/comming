"use client";

import { useEffect } from "react";

/**
 * Marca com `is-visto` o que entrou na tela, busca as fotos com antecedência e avisa o topo e a barra do celular quando a abertura já passou. Sem JavaScript nada disso existe e tudo aparece parado.
 */
export default function Ganchos() {
  useEffect(() => {
    const raiz = document.querySelector<HTMLElement>(".mz");
    if (!raiz) return;
    // no computador o título da navalha espera a câmera chegar na bancada, e sai de novo se a pessoa volta para as cadeiras
    const bancada = matchMedia("(min-width: 901px)").matches ? raiz.querySelector<HTMLElement>(".mz-navalha") : null;
    const fio = bancada?.querySelector(".mz-titulo");
    const alvos = [...raiz.querySelectorAll<HTMLElement>("[data-ver]")].filter((el) => el !== fio);
    // o que já está na tela (ou acima) não some para depois voltar
    for (const el of alvos) if (el.getBoundingClientRect().top < innerHeight * 0.92) el.classList.add("is-visto");
    raiz.classList.add("mz-vivo");

    const espia = (opcoes: IntersectionObserverInit) =>
      new IntersectionObserver((entradas, eu) => {
        for (const e of entradas) {
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
          e.target.classList.add("is-visto");
          eu.unobserve(e.target);
        }
      }, opcoes);
    const visto = espia({ rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    // o tubo de cada barbeiro acende com o retrato já no meio da tela
    const luz = espia({ rootMargin: "0px 0px -34% 0px", threshold: 0 });
    // na galeria as fotos chegam quase inteiras; a ponta que falta fecha quando o pé da foto vai aparecer
    const ponta = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
          e.target.closest(".mz-corte")?.classList.add("is-visto");
          ponta.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px 6% 0px" },
    );
    for (const el of alvos) {
      if (el.classList.contains("is-visto")) continue;
      const pe = el.matches(".mz-corte") ? el.querySelector(".mz-corte__pe") : null;
      if (pe) ponta.observe(pe);
      else (el.matches(".mz-barbeiro") ? luz : visto).observe(el);
    }
    const chega = new IntersectionObserver(([e]) => e && fio?.classList.toggle("is-visto", e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -88% 0px" });
    if (bancada) chega.observe(bancada);

    // fotos: chegam e são abertas duas telas e meia antes, para quem rola rápido não ver moldura vazia
    const fotos = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          fotos.unobserve(e.target);
          const img = e.target.querySelector("img");
          if (!img) continue;
          img.loading = "eager";
          img.decode().catch(() => {});
        }
      },
      { rootMargin: "250% 0px" },
    );
    for (const el of raiz.querySelectorAll(".mz-foto")) fotos.observe(el);

    // a galeria inteira desce sozinha assim que o 3D liga (ou desiste) e a página fica quieta: nem a roda mais rápida alcança uma foto que ainda não chegou
    let folga = 0;
    const adianta = () => {
      if (!document.documentElement.dataset.mz) return;
      pronto.disconnect();
      folga = window.setTimeout(() => {
        for (const img of raiz.querySelectorAll<HTMLImageElement>(".mz-corte img")) {
          img.fetchPriority = "low";
          img.loading = "eager";
          img.decode().catch(() => {});
        }
      }, 600);
    };
    const pronto = new MutationObserver(adianta);
    pronto.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mz"] });
    adianta();

    // onde a pessoa está. As duas classes da abertura já vêm do servidor: a barra do celular nasce escondida
    const olha = (seletor: string, classe: string, margem = "0px") => {
      const el = raiz.querySelector(seletor);
      if (!el) return null;
      const o = new IntersectionObserver(([e]) => e && raiz.classList.toggle(classe, e.isIntersecting), { rootMargin: margem });
      o.observe(el);
      return o;
    };
    const lugares = [
      olha("#topo", "mz-na-abertura"),
      // enquanto a abertura está presa na tela nada passa por baixo do topo, e ele pode ser transparente
      olha("#topo", "mz-no-inicio", "-99% 0px 0px 0px"),
      olha("#comanda", "mz-na-comanda"),
    ];

    // Tab na galeria: enquanto a navalha corta, a folha fica presa e engole parte da rolagem do navegador
    const cortes = raiz.querySelector<HTMLElement>(".mz-cortes");
    const foco = (ev: FocusEvent) => {
      const el = ev.target;
      if (!cortes || !(el instanceof HTMLElement) || !el.matches(":focus-visible")) return;
      requestAnimationFrame(() => {
        const falta = parseFloat(getComputedStyle(cortes).marginTop) < 0 ? cortes.getBoundingClientRect().top + innerHeight : 0;
        if (falta > 0) scrollBy({ top: falta + 1, behavior: "instant" });
        el.scrollIntoView({ block: "nearest", behavior: "instant" });
      });
    };
    cortes?.addEventListener("focusin", foco);
    return () => {
      cortes?.removeEventListener("focusin", foco);
      visto.disconnect();
      luz.disconnect();
      ponta.disconnect();
      chega.disconnect();
      pronto.disconnect();
      clearTimeout(folga);
      fotos.disconnect();
      for (const o of lugares) o?.disconnect();
    };
  }, []);
  return null;
}
