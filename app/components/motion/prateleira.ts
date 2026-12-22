import { useEffect, type RefObject } from "react";

const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Carta = {
  li: HTMLElement;
  card: HTMLElement;
  img: HTMLElement | null;
  brilho: HTMLElement | null;
  x: number;
  y: number;
  z: number;
  ax: number;
  ay: number;
  az: number;
  viva: boolean;
};

/**
 * Profundidade das cartas da vitrine. Com mouse, a carta sob o cursor inclina e as camadas
 * (tela, selo, texto) se separam. No carrossel do celular, a carta em foco fica de frente e
 * as vizinhas viram e recuam conforme o dedo passa. Só `transform`, e o laço para sozinho.
 */
export function usePrateleira(ref: RefObject<HTMLUListElement | null>) {
  useEffect(() => {
    const ul = ref.current;
    if (!ul) return;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)");
    const carrossel = window.matchMedia("(max-width: 767.98px)");
    const cartas: Carta[] = [];
    for (const li of ul.querySelectorAll<HTMLElement>(".vitrine-item")) {
      const card = li.querySelector<HTMLElement>(".vitrine-card");
      if (!card) continue;
      cartas.push({
        li,
        card,
        img: card.querySelector(".vitrine-img"),
        brilho: card.querySelector(".vitrine-brilho"),
        x: 0,
        y: 0,
        z: 0,
        ax: 0,
        ay: 0,
        az: 0,
        viva: false,
      });
    }

    let quadro = 0;
    let antes = 0;
    let naTela = false;
    const limpar = (c: Carta) => {
      c.x = c.y = c.z = c.ax = c.ay = c.az = 0;
      c.viva = false;
      c.card.style.transform = "";
      if (c.img) c.img.style.transform = "";
      delete c.card.dataset.fundo;
    };
    const passo = (agora: number) => {
      const dt = Math.min(0.04, (agora - antes) / 1000 || 0.016);
      antes = agora;
      const s = 1 - Math.exp(-dt * (carrossel.matches ? 16 : 9));
      let mexendo = false;
      for (const c of cartas) {
        if (!c.viva) continue;
        c.x += (c.ax - c.x) * s;
        c.y += (c.ay - c.y) * s;
        c.z += (c.az - c.z) * s;
        const falta = Math.abs(c.ax - c.x) + Math.abs(c.ay - c.y) + Math.abs(c.az - c.z) * 0.2;
        if (falta < 0.03) {
          if (!c.ax && !c.ay && !c.az) limpar(c);
          else {
            c.viva = false;
            // em repouso a imagem deixa de ser uma camada à parte
            if (c.img && carrossel.matches) c.img.style.transform = `translate(${(-c.y * 0.42).toFixed(2)}%) scale(1.1)`;
          }
          continue;
        }
        mexendo = true;
        c.card.style.transform = `perspective(900px) translate3d(0,0,${c.z.toFixed(1)}px) rotateX(${c.x.toFixed(2)}deg) rotateY(${c.y.toFixed(2)}deg)`;
        if (c.img)
          c.img.style.transform = `translate3d(${(-c.y * 0.42).toFixed(2)}%,${(c.x * 0.42).toFixed(2)}%,0) scale(1.1)`;
        if (c.brilho && !carrossel.matches)
          c.brilho.style.transform = `translate3d(${(c.y * 5).toFixed(1)}%,${(-c.x * 4).toFixed(1)}%,0)`;
      }
      quadro = mexendo ? requestAnimationFrame(passo) : 0;
    };
    const mirar = (c: Carta, x: number, y: number, z: number) => {
      c.ax = x;
      c.ay = y;
      c.az = z;
      c.viva = true;
      if (x || y || z) c.card.dataset.fundo = "";
      if (quadro) return;
      antes = performance.now();
      quadro = requestAnimationFrame(passo);
    };

    const aoRolar = () => {
      if (!naTela || !carrossel.matches || calmo.matches) return;
      const curso = ul.scrollWidth - ul.clientWidth;
      if (curso < 4) return;
      const foco = limitar(ul.scrollLeft / curso, 0, 1) * (cartas.length - 1);
      cartas.forEach((c, i) => {
        const d = i - foco;
        // só quem aparece na tela vira camada 3D; a que volta já entra na posição certa
        if (Math.abs(d) > 1.45) {
          if (c.card.style.transform) limpar(c);
          return;
        }
        const nova = !c.card.style.transform;
        mirar(c, 0, d * -15, Math.abs(d) * -46);
        if (nova && Math.abs(d) > 0.6) {
          c.y = c.ay * 0.98;
          c.z = c.az;
        }
      });
    };
    const moveu = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || carrossel.matches || calmo.matches) return;
      const li = (e.target as Element).closest<HTMLElement>(".vitrine-item");
      for (const c of cartas) {
        if (c.li !== li) {
          if (c.ax || c.ay || c.az) mirar(c, 0, 0, 0);
          continue;
        }
        const r = li.getBoundingClientRect();
        const x = limitar((e.clientX - r.left) / r.width, 0, 1) - 0.5;
        const y = limitar((e.clientY - r.top) / r.height, 0, 1) - 0.5;
        mirar(c, y * -16, x * 22, 34);
      }
    };
    const saiu = () => {
      if (carrossel.matches) return;
      for (const c of cartas) if (c.ax || c.ay || c.az) mirar(c, 0, 0, 0);
    };
    const mudou = () => {
      cancelAnimationFrame(quadro);
      quadro = 0;
      cartas.forEach(limpar);
      aoRolar();
    };

    // só há profundidade com a vitrine na tela: camadas 3D fora de vista pesam na página toda
    const olho = new IntersectionObserver(
      ([v]) => {
        naTela = v.isIntersecting;
        if (naTela) aoRolar();
        else mudou();
      },
      { rootMargin: "60px 0px" },
    );
    olho.observe(ul);
    ul.addEventListener("scroll", aoRolar, { passive: true });
    ul.addEventListener("pointermove", moveu);
    ul.addEventListener("pointerleave", saiu);
    carrossel.addEventListener("change", mudou);
    calmo.addEventListener("change", mudou);
    return () => {
      cancelAnimationFrame(quadro);
      olho.disconnect();
      ul.removeEventListener("scroll", aoRolar);
      ul.removeEventListener("pointermove", moveu);
      ul.removeEventListener("pointerleave", saiu);
      carrossel.removeEventListener("change", mudou);
      calmo.removeEventListener("change", mudou);
    };
  }, [ref]);
}
