/**
 * Movimentos de rolagem da home: Lenis (rolagem suave com inércia na roda do mouse) +
 * GSAP ScrollTrigger (animações presas à rolagem). Carregado sob demanda por MotionBoot.
 *
 * Vocabulário único para o site inteiro (harmonia):
 * - entradas: expo.out, 1 s, palavras/cartões em cadeia com 0,08 s entre eles, subindo 32 px;
 * - trechos presos à rolagem: scrub 0,8 s (seguem o dedo/roda com o mesmo "atraso" macio);
 * - um gesto principal por seção; só transform e opacity mudam durante a rolagem.
 *
 * Tudo que é criado aqui (estados iniciais, gatilhos, classes) é desfeito no retorno:
 * com movimento reduzido a página volta a ficar completa e parada.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { setScroller } from "./bridge";

const EASE = "expo.out";
const EASE_SOFT = "power3.out";
const DUR = 1;
const STAGGER = 0.08;
const SCRUB = 0.8;
const RISE = 32;

const REVEALS = ".about-reveal, .services-reveal, .contact-reveal";

/** Devolve o controle ao navegador entre as etapas (nada de tarefa longa na montagem). */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

const $ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector);
const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(selector));

/** Posição do elemento na página sem contar transforms (as animações mexem neles). */
function layoutTop(el: HTMLElement) {
  let y = 0;
  let node: HTMLElement | null = el;
  while (node) {
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return y;
}

/** Abaixo da área visível agora? (só esses começam escondidos: nada some diante dos olhos) */
const belowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.88;

export async function startMotion(): Promise<() => void> {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const root = document.documentElement;
  let disposed = false;
  const cleanups: Array<() => void> = [];

  /* ── Rolagem suave (só roda do mouse/trackpad; no toque o celular já tem inércia nativa) ── */
  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    allowNestedScroll: true, // textarea e carrossel rolam por conta própria
    autoRaf: false,
    anchors: false, // âncoras tratadas abaixo (com foco para teclado e leitor de tela)
  });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  const jump = (y: number) => lenis.scrollTo(y, { immediate: true, force: true });
  setScroller(jump);
  cleanups.push(() => {
    setScroller(null);
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  });

  // Menu do celular trava a página (overflow hidden no <html>): a rolagem suave também para.
  const syncLock = () => {
    if (root.style.overflow === "hidden") lenis.stop();
    else lenis.start();
  };
  const lockObserver = new MutationObserver(syncLock);
  lockObserver.observe(root, { attributes: true, attributeFilter: ["style"] });
  cleanups.push(() => lockObserver.disconnect());

  // Links internos (#sobre, #contato, pular para o conteúdo...): rolagem macia + foco no destino.
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href") ?? "";
    if (hash.length < 2) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, "", hash);
    // espera um quadro: o menu do celular fecha e destrava a página antes
    requestAnimationFrame(() => {
      const pin = target.closest<HTMLElement>(".hero-pin");
      lenis.scrollTo(layoutTop(pin ?? target), {
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        force: true,
      });
      if (!target.hasAttribute("tabindex") && !target.matches("a, button, input, textarea, select")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
    });
  };
  document.addEventListener("click", onClick);
  cleanups.push(() => document.removeEventListener("click", onClick));

  /* ── Animações ── */
  const ctx = gsap.context(() => {});
  const mm = gsap.matchMedia();
  cleanups.push(() => {
    mm.revert();
    ctx.revert();
  });

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    root.classList.remove("motion-on");
    for (const fn of cleanups.reverse()) fn();
    ScrollTrigger.refresh();
  };

  const steps: Array<() => void> = [
    /* Experiência: trilho horizontal em telas largas (primeiro: muda a altura da página) */
    () => {
      const section = $("#experiencia");
      const pin = section && $(".exp-pin", section);
      const track = section && $(".exp-track", section);
      if (!section || !pin || !track) return;
      const ghost = $(".exp-ghost", section);
      const bar = $(".exp-progress span", section);

      mm.add("(min-width: 1024px) and (min-height: 700px)", () => {
        const wasAbove = pin.getBoundingClientRect().bottom <= 0;
        const before = pin.offsetHeight;
        let shift = 0;
        const measure = () => {
          shift = Math.max(0, track.scrollWidth - pin.clientWidth);
          section.style.setProperty("--exp-shift", `${shift}px`);
        };
        section.dataset.pin = "on";
        measure();
        // quem já passou da seção não pode "pular" quando ela cresce
        if (wasAbove) jump(window.scrollY + pin.offsetHeight - before);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: "bottom bottom",
            scrub: SCRUB,
            invalidateOnRefresh: true,
            onRefreshInit: measure,
          },
        });
        tl.fromTo(track, { x: 0 }, { x: () => -shift }, 0);
        if (ghost) tl.fromTo(ghost, { xPercent: -55, yPercent: -50 }, { xPercent: -8, yPercent: -50 }, 0);
        if (bar) tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1 }, 0);

        const resize = new ResizeObserver(() => ScrollTrigger.refresh());
        resize.observe(track);

        return () => {
          resize.disconnect();
          delete section.dataset.pin;
          section.style.removeProperty("--exp-shift");
        };
      });
    },

    /* Hero: sai mais devagar que a página (parallax), o título se abre em dois e escurece;
       o "Sobre" sobe por cima. As pedras 3D se espalham lendo a mesma rolagem (pedras/palco.ts). */
    () => {
      const pin = $(".hero-pin");
      const hero = pin && $(".hero-section", pin);
      if (!pin || !hero) return;
      const [line1, line2] = $$(".hero-title-line", hero);
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: pin, start: "top top", end: "bottom top", scrub: SCRUB },
      });
      tl.to(hero, { yPercent: 35 }, 0);
      if (line1) tl.to(line1, { x: "-7vw" }, 0);
      if (line2) tl.to(line2, { x: "7vw" }, 0);
      const dim = $(".hero-dim", hero);
      if (dim) tl.fromTo(dim, { opacity: 0 }, { opacity: 0.6 }, 0);
    },

    /* Sobre: o manifesto acende palavra por palavra; os destaques ganham o marca-texto */
    () => {
      const text = $(".about-manifesto-text");
      if (!text) return;
      const words = $$(".about-word", text);
      if (!words.length) return;
      const reference = words.find((w) => !w.classList.contains("about-word-mark")) ?? text;
      const baseColor = getComputedStyle(reference).color;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: text, start: "top 85%", end: "bottom 45%", scrub: SCRUB },
      });
      words.forEach((word, i) => {
        const at = i * 0.1;
        tl.fromTo(word, { opacity: 0.16 }, { opacity: 1, duration: 0.3 }, at);
        const bg = $(".about-mark-bg", word);
        if (bg) {
          tl.fromTo(bg, { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: EASE_SOFT }, at);
          tl.fromTo(word, { color: baseColor }, { color: "#090909", duration: 0.15 }, at + 0.08);
        }
      });

      // anel do Lighthouse: desenha uma vez ao aparecer
      for (const arc of $$<SVGCircleElement>(".about-ring-arc")) {
        if (!belowFold(arc)) continue;
        const full = parseFloat(getComputedStyle(arc).getPropertyValue("--c"));
        if (!full) continue;
        gsap.from(arc, {
          strokeDashoffset: full,
          duration: 1.4,
          ease: EASE,
          scrollTrigger: { trigger: arc, start: "top 90%", toggleActions: "play none none none" },
        });
      }
    },

    /* Vitrine: o baralho de sites se abre na prateleira (a partir de 768 px) */
    () => {
      const section = $(".vitrine-section");
      if (!section) return;
      const shelf = $(".vitrine-shelf", section);
      const items = shelf ? $$(".vitrine-item", shelf) : [];
      const num = (el: HTMLElement, name: string) => parseFloat(el.style.getPropertyValue(name)) || 0;

      if (shelf && items.length) {
        const deal = (wide: boolean) => () => {
          gsap.from(items, {
            xPercent: (_i: number, el: HTMLElement) =>
              wide ? num(el, "--k6") * -88 : num(el, "--k3") * -96,
            yPercent: (_i: number, el: HTMLElement) => (wide ? 14 : num(el, "--r3") * -88 + 12),
            rotation: (_i: number, el: HTMLElement) =>
              wide ? num(el, "--k6") * 5 : num(el, "--k3") * 6 + num(el, "--r3") * 3,
            ease: EASE_SOFT,
            scrollTrigger: { trigger: shelf, start: "top 95%", end: "top 35%", scrub: SCRUB },
          });
        };
        mm.add("(min-width: 1280px)", deal(true));
        mm.add("(min-width: 768px) and (max-width: 1279px)", deal(false));
      }

      const ghost = $(".vitrine-ghost", section);
      if (ghost) {
        gsap.fromTo(
          ghost,
          { xPercent: 14 },
          {
            xPercent: -10,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: SCRUB },
          },
        );
      }
    },

    /* Case GSEC: o portal amarelo abre atrás do celular, que se endireita */
    () => {
      const stage = $(".case-stage");
      if (!stage) return;
      const portal = $(".case-portal", stage);
      const phone = $(".case-phone", stage);
      const ghost = $(".case-ghost", stage);
      const tl = gsap.timeline({
        defaults: { ease: EASE_SOFT },
        scrollTrigger: { trigger: stage, start: "top 90%", end: "center 55%", scrub: SCRUB },
      });
      if (portal) tl.fromTo(portal, { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1 }, 0);
      if (phone) {
        tl.fromTo(
          phone,
          {
            yPercent: 14,
            rotationX: 28,
            rotationZ: -6,
            scale: 0.86,
            transformPerspective: 1200,
          },
          { yPercent: 0, rotationX: 0, rotationZ: 0, scale: 1 },
          0,
        );
      }
      if (ghost) {
        gsap.fromTo(
          ghost,
          { yPercent: 50 },
          {
            yPercent: -50,
            ease: "none",
            scrollTrigger: { trigger: stage, start: "top bottom", end: "bottom top", scrub: SCRUB },
          },
        );
      }
    },

    /* Contato: as palavras do título sobem da máscara, uma após a outra (eco do hero) */
    () => {
      const title = $(".mask-text");
      if (!title) return;
      const words = $$(".mask-word-in", title);
      if (!words.length || !belowFold(title)) {
        title.dataset.done = "";
        return;
      }
      gsap.set(words, { yPercent: 110 });
      let shown = false;
      const show = () => {
        if (shown) return;
        shown = true;
        gsap.to(words, {
          yPercent: 0,
          duration: 1.1,
          ease: EASE,
          stagger: 0.07,
          overwrite: true,
          onComplete: () => {
            title.dataset.done = "";
          },
        });
      };
      ScrollTrigger.create({
        trigger: title,
        start: "top 85%",
        onEnter: show,
        onEnterBack: show,
        onLeave: show,
      });
    },

    /* Entradas em cadeia (Sobre, Serviços, Contato): mesmo gesto em todo o site */
    () => {
      const targets = $$(REVEALS).filter(
        (el) => !el.closest('[data-pin="on"]') && !el.classList.contains("case-phone") && belowFold(el),
      );
      if (!targets.length) return;
      const pending = new Set(targets);
      gsap.set(targets, { opacity: 0, y: RISE, transition: "none" });

      const show = (batch: Element[]) => {
        const fresh = batch.filter((el) => pending.delete(el as HTMLElement));
        if (!fresh.length) return;
        gsap.to(fresh, {
          opacity: 1,
          y: 0,
          duration: DUR,
          ease: EASE,
          stagger: STAGGER,
          overwrite: true,
          clearProps: "opacity,transform,transition",
        });
      };
      ScrollTrigger.batch(targets, {
        start: "top 88%",
        onEnter: show,
        onEnterBack: show,
        onLeave: show,
      });

      // teclado: um cartão focado aparece na hora, mesmo antes de chegar ao gatilho
      const onFocus = (event: FocusEvent) => {
        const host = (event.target as Element | null)?.closest?.<HTMLElement>(REVEALS);
        if (host && pending.has(host)) show([host]);
      };
      document.addEventListener("focusin", onFocus);
      cleanups.push(() => document.removeEventListener("focusin", onFocus));
    },

    /* Rodapé e barra de progresso */
    () => {
      const footer = $("footer");
      const mark = footer && $(".footer-wordmark", footer);
      if (footer && mark) {
        gsap.fromTo(
          mark,
          { yPercent: 35, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: footer, start: "top bottom", end: "bottom bottom", scrub: SCRUB },
          },
        );
      }
      const progress = $(".scroll-progress");
      if (progress) {
        gsap.fromTo(
          progress,
          { scaleX: 0 },
          { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } },
        );
      }
    },
  ];

  for (const step of steps) {
    if (disposed) break;
    ctx.add(step);
    await breathe();
  }
  if (disposed) return dispose;

  root.classList.add("motion-on");
  ScrollTrigger.refresh();

  // Altura da página mudou (idioma, imagens, fontes): recalcula os gatilhos, sem pressa.
  let timer = 0;
  const pageResize = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
  });
  pageResize.observe(document.body);
  cleanups.push(() => {
    window.clearTimeout(timer);
    pageResize.disconnect();
  });

  return dispose;
}
