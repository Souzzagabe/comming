/**
 * Diretor: dono da rolagem (Lenis + ScrollTrigger) e do relógio. Diz ao motor qual cena desenhar, põe a
 * classe `is-ativa` na seção do meio da tela e escreve `--p` (0 = topo da seção no topo da tela, 1 = fim no
 * fim) só nos elementos com `data-p`: na seção inteira, cada quadro recalculava o estilo de tudo lá dentro.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { LugarLogo, TrechoCena } from "./camera";
import { criaMotor, type Motor, type Quadro } from "./motor";
import type { CenaId } from "./tipos";

export interface OpcoesDiretor {
  canvas: HTMLCanvasElement;
  base: string;
  /** só na rota de teste */
  teste?: { cena?: string; p?: number; captura?: boolean; olho?: number[] };
}

interface Secao {
  el: HTMLElement;
  cena: string;
  tresD: boolean;
  topo: number;
  altura: number;
  gatilho: ScrollTrigger;
  /** elementos que usam `var(--p)` */
  leitores: HTMLElement[];
  p: string;
  ativa: boolean;
}

const CENAS_3D = new Set<string>(["abertura", "z", "navalha", "maquina", "sinuca"]);

export async function iniciaDiretor({ canvas, base, teste }: OpcoesDiretor): Promise<() => void> {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const html = document.documentElement;
  const toque = matchMedia("(pointer: coarse)").matches;
  const estreita = Math.min(screen.width, innerWidth) < 820;
  const desmonta: (() => void)[] = [];
  let vivo = true;

  /* ── rolagem ── */
  const lenis = new Lenis({ autoRaf: false, lerp: 0.11, smoothWheel: true, syncTouch: false });
  lenis.on("scroll", ScrollTrigger.update);

  const secoes: Secao[] = [...document.querySelectorAll<HTMLElement>("[data-cena]")].map((el) => {
    const s: Secao = {
      el,
      cena: el.dataset.cena ?? "",
      tresD: el.dataset.palco === "3d" && CENAS_3D.has(el.dataset.cena ?? ""),
      topo: 0,
      altura: 0,
      leitores: [...el.querySelectorAll<HTMLElement>("[data-p]")],
      p: "",
      ativa: false,
      gatilho: ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: () => `+=${Math.max(1, el.offsetHeight - innerHeight)}`,
      }),
    };
    return s;
  });

  let motor: Motor | null = null;
  let alturaTela = innerHeight;
  function mede() {
    alturaTela = innerHeight;
    zVisivel = "";
    const y = scrollY;
    for (const s of secoes) {
      const r = s.el.getBoundingClientRect();
      s.topo = r.top + y;
      s.altura = r.height;
    }
    const trechos: TrechoCena[] = secoes
      .filter((s) => s.tresD)
      .map((s) => ({ id: s.cena as CenaId, ini: s.topo, fim: s.topo + Math.max(1, s.altura - alturaTela) }));
    motor?.trechos(trechos);
    motor?.tamanho(canvas.clientWidth, canvas.clientHeight);
  }
  ScrollTrigger.addEventListener("refresh", mede);
  desmonta.push(() => ScrollTrigger.removeEventListener("refresh", mede));

  /* a página muda de altura (fontes, listas que abrem): mede de novo, no máximo uma vez a cada 150 ms */
  let espera = 0;
  const remede = () => {
    clearTimeout(espera);
    espera = window.setTimeout(() => ScrollTrigger.refresh(), 150);
  };
  let alturaPagina = 0;
  const olheiro = new ResizeObserver(() => {
    const a = document.body.scrollHeight;
    if (Math.abs(a - alturaPagina) < 2) return;
    alturaPagina = a;
    remede();
  });
  olheiro.observe(document.body);
  const olheiroCanvas = new ResizeObserver(() => motor?.tamanho(canvas.clientWidth, canvas.clientHeight));
  olheiroCanvas.observe(canvas);
  desmonta.push(() => {
    clearTimeout(espera);
    olheiro.disconnect();
    olheiroCanvas.disconnect();
  });
  void document.fonts?.ready.then(() => vivo && ScrollTrigger.refresh());

  /* ── âncoras: rolagem suave + foco no destino, para teclado e leitor de tela ── */
  function vaiPara(alvo: HTMLElement, imediato = false) {
    lenis.scrollTo(alvo, {
      immediate: imediato,
      duration: 1.35,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      onComplete: () => {
        if (!alvo.matches("a[href],button,input,select,textarea,[tabindex]")) alvo.tabIndex = -1;
        alvo.focus({ preventScroll: true });
      },
    });
  }
  const aoClicar = (ev: MouseEvent) => {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = (ev.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = decodeURIComponent(a.hash.slice(1));
    const alvo = id ? document.getElementById(id) : document.body;
    if (!alvo) return;
    ev.preventDefault();
    history.pushState(null, "", a.hash || location.pathname + location.search);
    vaiPara(alvo);
  };
  document.addEventListener("click", aoClicar);
  desmonta.push(() => document.removeEventListener("click", aoClicar));

  /* ── ponteiro (só com mouse) ── */
  const quadro: Quadro = { cena: null, y: scrollY, dt: 0, tempo: 0, px: 0, py: 0 };
  if (!toque && !teste?.captura) {
    const aoMover = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse") return;
      quadro.px = (ev.clientX / innerWidth) * 2 - 1;
      quadro.py = (ev.clientY / innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", aoMover, { passive: true });
    desmonta.push(() => window.removeEventListener("pointermove", aoMover));
  }

  /* ── logo cheio em SVG por cima do 3D ── */
  const zSolido = document.getElementById("mz-logo-z");
  let zVisivel = "";
  let zX = 0;
  let zS = 0;
  const aoLogo = (l: LugarLogo, o: number) => {
    if (!zSolido) return;
    const op = o.toFixed(3);
    if (op === zVisivel && l.x === zX && l.s === zS) return;
    zX = l.x;
    zS = l.s;
    if (o > 0) {
      zSolido.style.setProperty("--mz-logo-x", `${l.x.toFixed(2)}px`);
      zSolido.style.setProperty("--mz-logo-y", `${l.y.toFixed(2)}px`);
      zSolido.style.setProperty("--mz-logo-s", l.s.toFixed(5));
    }
    zSolido.style.setProperty("--mz-logo-o", op);
    zVisivel = op;
  };

  /* ── relógio único ── */
  const tique = (tempo: number, deltaMs: number) => {
    lenis.raf(tempo * 1000);
    const y = lenis.scroll;
    const meio = y + alturaTela * 0.5;
    let maior = 0;
    let cena: CenaId | null = null;
    for (const s of secoes) {
      const visivel = Math.min(s.topo + s.altura, y + alturaTela) - Math.max(s.topo, y);
      if (s.leitores.length) {
        const p = s.gatilho.progress.toFixed(3);
        if (p !== s.p) {
          s.p = p;
          for (const l of s.leitores) l.style.setProperty("--p", p);
        }
      }
      const ativa = meio >= s.topo && meio < s.topo + s.altura;
      if (ativa !== s.ativa) {
        s.ativa = ativa;
        s.el.classList.toggle("is-ativa", ativa);
      }
      if (s.tresD && visivel > 1 && visivel > maior) {
        maior = visivel;
        cena = s.cena as CenaId;
      }
    }
    quadro.cena = cena;
    quadro.y = y;
    quadro.tempo = tempo;
    quadro.dt = deltaMs / 1000;
    motor?.quadro(quadro);
  };
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(tique);

  /* ── 3D ── */
  const fecha3d = () => {
    motor?.dispose();
    motor = null;
    delete window.__mzCorte;
    delete html.dataset.mzCorte;
    delete window.__mzPalco;
  };
  const liga3d = async () => {
    const novo = await criaMotor({
      canvas,
      base,
      leve: toque && estreita,
      dprFixo: window.__mzDensidade ?? (teste?.captura ? window.devicePixelRatio : undefined),
      olho: teste?.olho,
      aoLogo,
      aoCorte(controle) {
        window.__mzCorte = controle;
        window.dispatchEvent(new CustomEvent("mz:corte", { detail: controle }));
        /* só agora a foto da máquina dá lugar à peça viva */
        requestAnimationFrame(() => requestAnimationFrame(() => vivo && window.__mzCorte === controle && (html.dataset.mzCorte = "pronto")));
      },
    });
    if (!vivo) {
      novo.dispose();
      return;
    }
    motor = novo;
    window.__mzPalco = novo.medidas;
    mede();
    tique(gsap.ticker.time, 16);
    /* espera o quadro chegar à tela antes de sumir com o pôster */
    requestAnimationFrame(() => requestAnimationFrame(() => vivo && motor === novo && (html.dataset.mz = "pronto")));
  };
  const aoPerder = (ev: Event) => {
    ev.preventDefault();
    delete html.dataset.mz; // o pôster volta
    fecha3d();
  };
  const aoVoltar = () => {
    if (vivo) void liga3d().catch(() => (html.dataset.mz = "parado"));
  };
  canvas.addEventListener("webglcontextlost", aoPerder);
  canvas.addEventListener("webglcontextrestored", aoVoltar);

  function encerra() {
    vivo = false;
    gsap.ticker.remove(tique);
    canvas.removeEventListener("webglcontextlost", aoPerder);
    canvas.removeEventListener("webglcontextrestored", aoVoltar);
    for (const f of desmonta) f();
    for (const s of secoes) {
      s.gatilho.kill();
      for (const l of s.leitores) l.style.removeProperty("--p");
      s.el.classList.remove("is-ativa");
    }
    lenis.destroy();
    fecha3d();
    delete html.dataset.mz;
  }

  ScrollTrigger.refresh();
  /* rota de teste: vai direto ao ponto pedido */
  if (teste?.cena) {
    const s = secoes.find((x) => x.cena === teste.cena);
    if (s) lenis.scrollTo(s.topo + (teste.p ?? 0) * Math.max(1, s.altura - alturaTela), { immediate: true, force: true });
  }

  try {
    await liga3d();
  } catch (erro) {
    if (process.env.NODE_ENV !== "production") console.error("[palco]", erro);
    html.dataset.mz = "parado";
  }
  return encerra;
}
