/**
 * Motor de movimento do site automotivo: Lenis (rolagem macia na roda do mouse) + GSAP ScrollTrigger.
 * Carregado sob demanda por MovimentoAuto, nunca com movimento reduzido.
 *
 * Vocabulário (igual em todas as seções):
 * - entradas: expo.out, 1 s, subindo 32 px, 0,08 s entre itens;
 * - trechos presos à rolagem: scrub 0,8 s;
 * - um gesto por seção; durante a rolagem só mudam transform e opacity.
 *
 * Tudo o que é criado aqui é desfeito no retorno: a página volta a ficar completa e parada.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

const EASE = "expo.out";
const DUR = 1;
const STAGGER = 0.08;
const SCRUB = 0.8;
const RISE = 32;

/** rpm → ângulo da agulha (0 rpm = -120°, cada mil rpm = 30°) */
const giro = (rpm: number) => -120 + (rpm / 1000) * 30;

const abaixoDaDobra = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.9;

export async function ligarMotor(raiz: HTMLElement): Promise<() => void> {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = raiz) => r.querySelector<T>(s);
  const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = raiz) => Array.from(r.querySelectorAll<T>(s));
  const limpezas: Array<() => void> = [];
  let desligado = false;

  /* ── Rolagem macia (só roda/trackpad; no toque o celular já tem inércia própria) ── */
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, allowNestedScroll: true, autoRaf: false, anchors: false });
  lenis.on("scroll", ScrollTrigger.update);
  const tique = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tique);
  gsap.ticker.lagSmoothing(0);
  limpezas.push(() => {
    gsap.ticker.remove(tique);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  });

  /* ── Links internos: rolagem macia descontando o topo fixo, e foco no destino ── */
  const aoClicar = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
    if (!link || !raiz.contains(link)) return;
    const hash = link.getAttribute("href") ?? "";
    const alvo = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (!alvo) return;
    e.preventDefault();
    if (location.hash !== hash) history.pushState(null, "", hash);
    const ancora = alvo.parentElement?.classList.contains("pin-spacer") ? alvo.parentElement : alvo;
    const topo = $(".ps-topo")?.offsetHeight ?? 0;
    const inicio = alvo.id === "inicio" || alvo.id === "conteudo";
    lenis.scrollTo(inicio ? 0 : ancora, {
      offset: inicio || ancora !== alvo ? 0 : -topo,
      duration: 1.3,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      force: true,
    });
    if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
    alvo.focus({ preventScroll: true });
  };
  raiz.addEventListener("click", aoClicar);
  limpezas.push(() => raiz.removeEventListener("click", aoClicar));

  const ctx = gsap.context(() => {}, raiz);
  const mm = gsap.matchMedia(raiz);
  limpezas.push(() => {
    mm.revert();
    ctx.revert();
  });

  /* ── Agulha: o GSAP anima um número e o ângulo vai direto no atributo rotate(a 200 200) do SVG ── */
  const agulha = $<SVGGElement>(".ps-agulha");
  const agulhaOriginal = agulha?.getAttribute("transform") ?? null;
  const ponteiro = { a: giro(3000) };
  const porAgulha = () => agulha?.setAttribute("transform", `rotate(${ponteiro.a.toFixed(2)} 200 200)`);
  limpezas.push(() => {
    gsap.killTweensOf(ponteiro);
    if (agulha && agulhaOriginal) agulha.setAttribute("transform", agulhaOriginal);
  });
  const visorN = $(".ps-marcha-n");
  const painel = $(".ps-marchas-painel");
  const marcha = (n: number) => {
    if (visorN && visorN.textContent !== String(n)) visorN.textContent = String(n);
  };
  limpezas.push(() => {
    marcha(1);
    painel?.classList.remove("ps-limite");
  });

  /* ── Hodômetro e contadores: guardar o texto original para devolver ── */
  const contas = $$(".ps-conta");
  const textos = contas.map((c) => c.textContent ?? "");
  limpezas.push(() => contas.forEach((c, i) => (c.textContent = textos[i])));

  const montar = () =>
    ctx.add(() => {
      /* Barra de progresso no topo */
      const barra = $(".ps-progresso");
      if (barra) {
        gsap.fromTo(
          barra,
          { scaleX: 0 },
          { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } },
        );
      }

      /* 1. Topo: o texto sobe e apaga, a medalha gira para trás e os traços abrem */
      const hero = $(".ps-hero");
      if (hero) {
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: SCRUB },
          })
          .to(".ps-hero-texto", { yPercent: -18, opacity: 0.15 }, 0)
          .to(".ps-medalha", { rotation: 24, scale: 0.82, yPercent: 14 }, 0)
          .to(".ps-risco-prata", { xPercent: -8 }, 0)
          .to(".ps-risco-ouro", { xPercent: 10 }, 0)
          .to(".ps-farol", { opacity: 0, scale: 1.3 }, 0)
          .to(".ps-hero-dica", { opacity: 0 }, 0);
      }
    });

  /* 2. Marchas: no desktop a seção fica presa e a agulha troca de marcha; no celular só a agulha sobe */
  const sMarchas = $(".ps-marchas");
  const itens = $$(".ps-marcha");
  const montarMarchas = () => {
    if (!sMarchas || !agulha) return;
    mm.add("(min-width: 900px) and (min-height: 600px)", () => {
      sMarchas.classList.add("ps-marchas-presa");
      ponteiro.a = giro(800);
      porAgulha();
      gsap.set(itens.slice(1), { opacity: 0, y: 40 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: sMarchas,
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * 2.4)}`,
          pin: true,
          scrub: SCRUB,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
        onUpdate() {
          const t = tl.time();
          marcha(t < 1.08 ? 1 : t < 2.3 ? 2 : 3);
          porAgulha();
          painel?.classList.toggle("ps-limite", ponteiro.a > giro(6600));
        },
      });
      tl.to(ponteiro, { a: giro(6800), duration: 1, ease: "power1.in" })
        .to(ponteiro, { a: giro(3400), duration: 0.16, ease: "power2.out" })
        .to(itens[0], { opacity: 0, y: -40, duration: 0.16 }, "<")
        .to(itens[1], { opacity: 1, y: 0, duration: 0.16 }, "<")
        .to(ponteiro, { a: giro(7200), duration: 1, ease: "power1.in" })
        .to(ponteiro, { a: giro(4200), duration: 0.16, ease: "power2.out" })
        .to(itens[1], { opacity: 0, y: -40, duration: 0.16 }, "<")
        .to(itens[2], { opacity: 1, y: 0, duration: 0.16 }, "<")
        .to(ponteiro, { a: giro(7700), duration: 1, ease: "power1.in" })
        .to({}, { duration: 0.3 });
      return () => {
        sMarchas.classList.remove("ps-marchas-presa");
        painel?.classList.remove("ps-limite");
        marcha(1);
      };
    });
    mm.add("(max-width: 899px), (max-height: 599px)", () => {
      ponteiro.a = giro(800);
      porAgulha();
      gsap.to(ponteiro, {
        a: giro(7400),
        ease: "none",
        onUpdate: porAgulha,
        scrollTrigger: {
          trigger: sMarchas,
          start: "top 70%",
          end: "bottom 60%",
          scrub: SCRUB,
          onUpdate: (st) => marcha(st.progress < 0.36 ? 1 : st.progress < 0.7 ? 2 : 3),
        },
      });
    });
  };

  /* 3. Vitrine: no desktop o trilho desliza de lado; os hodômetros giram quando o cartão entra */
  const sVitrine = $(".ps-vitrine");
  const janela = $(".ps-janela");
  const trilho = $(".ps-trilho");
  const girarHodometro = (cartao: HTMLElement, gatilho: ScrollTrigger.Vars) => {
    const fitas = $$(".ps-odo-fita", cartao);
    if (!fitas.length) return;
    gsap.set(fitas, { y: 0, yPercent: 0 });
    gsap.to(fitas, {
      yPercent: (i, el: HTMLElement) => -Number(el.dataset.d ?? 0) * 10,
      duration: 1.8,
      ease: "power3.inOut",
      stagger: { each: 0.09, from: "end" },
      scrollTrigger: { ...gatilho, trigger: cartao, once: true },
    });
  };
  const montarVitrine = () => {
    if (!sVitrine || !janela || !trilho) return;
    const cartoes = $$(".ps-cartao", trilho);
    mm.add("(min-width: 900px) and (min-height: 640px)", () => {
      janela.classList.add("ps-preso");
      const distancia = () => Math.max(0, trilho.scrollWidth - janela.clientWidth);
      const anda = gsap.to(trilho, {
        x: () => -distancia(),
        ease: "none",
        scrollTrigger: {
          trigger: sVitrine,
          start: "top top",
          end: () => `+=${distancia()}`,
          pin: true,
          scrub: SCRUB,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      for (const c of cartoes) {
        const img = $("img", c);
        if (img) {
          gsap.fromTo(
            img,
            { xPercent: -5 },
            {
              xPercent: 5,
              ease: "none",
              scrollTrigger: { trigger: c, containerAnimation: anda, start: "left right", end: "right left", scrub: true },
            },
          );
        }
        girarHodometro(c, { containerAnimation: anda, start: "left 78%" });
      }
      // teclado: o foco num cartão fora da tela rola a página até ele entrar na vitrine
      const aoFocarCartao = (e: FocusEvent) => {
        const st = anda.scrollTrigger;
        const cartao = (e.target as Element | null)?.closest?.<HTMLElement>(".ps-cartao");
        if (!st || !cartao) return;
        janela.scrollLeft = 0;
        sVitrine.scrollLeft = 0;
        const esquerda = cartao.getBoundingClientRect().left - trilho.getBoundingClientRect().left;
        const x = Math.min(distancia(), Math.max(0, esquerda - (janela.clientWidth - cartao.offsetWidth) / 2));
        const y = st.start + x;
        if (Math.abs(window.scrollY - y) > 4) lenis.scrollTo(y, { duration: 0.7 });
      };
      trilho.addEventListener("focusin", aoFocarCartao);
      return () => {
        trilho.removeEventListener("focusin", aoFocarCartao);
        janela.classList.remove("ps-preso");
      };
    });
    mm.add("(max-width: 899px), (max-height: 639px)", () => {
      for (const c of cartoes) girarHodometro(c, { start: "top 80%" });
    });
  };

  const montarResto = () =>
    ctx.add(() => {
      /* Entradas: só o que ainda está abaixo da dobra (nada some diante dos olhos) */
      const presa = sMarchas?.classList.contains("ps-marchas-presa");
      const entradas = $$("[data-rv]").filter((el) => abaixoDaDobra(el) && !(presa && el.classList.contains("ps-marcha")));
      if (entradas.length) {
        gsap.set(entradas, { opacity: 0, y: RISE });
        ScrollTrigger.batch(entradas, {
          start: "top 88%",
          once: true,
          onEnter: (lote) =>
            gsap.to(lote, { opacity: 1, y: 0, duration: DUR, ease: EASE, stagger: STAGGER, overwrite: true }),
        });
        // teclado: se o foco cair num bloco ainda apagado, ele aparece na hora
        const aoFocar = (e: FocusEvent) => {
          const bloco = (e.target as Element | null)?.closest?.<HTMLElement>("[data-rv]");
          if (bloco && Number(gsap.getProperty(bloco, "opacity")) < 1) gsap.to(bloco, { opacity: 1, y: 0, duration: 0.3 });
        };
        raiz.addEventListener("focusin", aoFocar);
        limpezas.push(() => raiz.removeEventListener("focusin", aoFocar));
      }

      /* 4. Frase: acende palavra por palavra */
      const frase = $(".ps-frase");
      if (frase) {
        gsap.fromTo(
          $$(".ps-p", frase),
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.1,
            scrollTrigger: { trigger: frase, start: "top 82%", end: "bottom 48%", scrub: SCRUB },
          },
        );
      }

      /* 5. Números: contam até o valor; a faixa de palavras corre de lado */
      for (const c of contas) {
        const valor = Number(c.dataset.valor ?? 0);
        const casas = Number(c.dataset.casas ?? 0);
        if (!abaixoDaDobra(c)) continue;
        const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
        const estado = { v: 0 };
        c.textContent = fmt(0);
        gsap.to(estado, {
          v: valor,
          duration: 1.8,
          ease: "power3.out",
          onUpdate: () => (c.textContent = fmt(estado.v)),
          scrollTrigger: { trigger: c, start: "top 88%", once: true },
        });
      }
      const fileiraB = $(".ps-fileira-b");
      if (fileiraB) {
        gsap.fromTo(
          fileiraB,
          { xPercent: 0 },
          {
            xPercent: -22,
            ease: "none",
            scrollTrigger: { trigger: fileiraB, start: "top bottom", end: "bottom top", scrub: SCRUB },
          },
        );
      }

      /* 7. Rodapé: a frase grande desliza para o lugar */
      const grande = $(".ps-rodape-grande");
      if (grande) {
        gsap.fromTo(
          $$("span, em", grande),
          { xPercent: (i) => (i ? 8 : -8) },
          {
            xPercent: 0,
            ease: "none",
            scrollTrigger: { trigger: grande, start: "top bottom", end: "bottom 70%", scrub: SCRUB },
          },
        );
      }
    });

  // monta em etapas, devolvendo o controle ao navegador entre elas (sem tarefa longa)
  const respira = () => new Promise<void>((r) => setTimeout(r, 0));
  montar();
  await respira();
  montarMarchas();
  await respira();
  montarVitrine();
  await respira();
  montarResto();
  ScrollTrigger.refresh();
  document.fonts?.ready.then(() => !desligado && ScrollTrigger.refresh());

  return () => {
    if (desligado) return;
    desligado = true;
    for (const fn of limpezas.reverse()) fn();
    ScrollTrigger.refresh();
  };
}
