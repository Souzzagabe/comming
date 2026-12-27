/**
 * Palco das pedras 3D da home: um único canvas que muda de lugar (topo, "GS." em Sobre e
 * Serviços), porque só uma dessas áreas domina a tela por vez. Carregado sob demanda por PedrasBoot.
 */
import { Mesh, NeutralToneMapping, type Object3D, PCFShadowMap, PerspectiveCamera, SRGBColorSpace, Vector3, WebGLRenderer } from "three";
import { estudio, materialPedra } from "./material";
import { apontar, type Cena, limitar, montarOficina, type Ponteiro } from "./cena";
import { type Area, type Casa, criarSoltas, type Soltas } from "./soltas";
import { criarLetras } from "./letras";

/* ─── Lugares das pedras ─── */
// Topo: x, y e diâmetro na medida do retrato (1 = altura dele), a partir do centro. A mesma
// medida é usada no CSS da imagem parada (.hero-pedras-foto), então as duas coincidem.
const GEMA: Casa["forma"] = [1, 0.95, 0.9];
const LASCA: Casa["forma"] = [1, 0.52, 0.42];
const BLOCO: Casa["forma"] = [1, 0.72, 0.8];
const TOPO_LARGO: Casa[] = [
  { x: -0.37, y: -0.4, d: 0.25, forma: GEMA, giro: [0.4, 0.6, 0.2] },
  { x: -0.4, y: 0.27, d: 0.19, forma: BLOCO, ouro: true, giro: [0.2, 0.3, 0.6], z: 0.05 },
  { x: -0.17, y: 0.46, d: 0.28, forma: BLOCO, giro: [0.5, 0.2, -0.3], z: 0.08 },
  { x: 0.37, y: 0.42, d: 0.2, forma: GEMA, ouro: true, giro: [0.3, -0.4, 0.2] },
  { x: 0.44, y: -0.27, d: 0.23, forma: LASCA, giro: [0.3, 0.2, 0.9] },
  { x: 0.24, y: -0.5, d: 0.13, forma: GEMA, giro: [0.9, 0.2, 0] },
  { x: -0.43, y: -0.06, d: 0.1, forma: GEMA, ouro: true, giro: [0.1, 0.8, 0.4], z: 0.06 },
  { x: 0.48, y: 0.12, d: 0.14, forma: BLOCO, giro: [0.7, 0.1, 0.5] },
  { x: 0.13, y: 0.55, d: 0.085, forma: LASCA, ouro: true, giro: [0.2, 0.5, 1.1] },
  { x: 0.4, y: -0.49, d: 0.07, forma: LASCA, ouro: true, giro: [0.4, 0.1, 2.2] },
];
const TOPO_ESTREITO: Casa[] = [
  { x: -0.52, y: -0.24, d: 0.25, forma: GEMA, giro: [0.4, 0.6, 0.2] },
  { x: -0.44, y: 0.3, d: 0.2, forma: BLOCO, ouro: true, giro: [0.2, 0.3, 0.6] },
  { x: 0.5, y: 0.29, d: 0.24, forma: BLOCO, giro: [0.5, 0.2, -0.3] },
  { x: 0.4, y: -0.3, d: 0.17, forma: GEMA, ouro: true, giro: [0.3, -0.4, 0.2] },
  { x: 0.58, y: -0.05, d: 0.17, forma: LASCA, giro: [0.3, 0.2, 0.9] },
  { x: -0.6, y: 0.08, d: 0.12, forma: LASCA, giro: [0.9, 0.2, 0] },
];
// Serviços: fração da seção e diâmetro em px
const SERVICOS_LARGO: Casa[] = [
  { x: 0.045, y: 0.2, d: 128, forma: LASCA, giro: [0.3, 0.2, 0.9] },
  { x: 0.955, y: 0.12, d: 142, forma: GEMA, giro: [0.4, 0.6, 0.2] },
  { x: 0.035, y: 0.62, d: 108, forma: BLOCO, ouro: true, giro: [0.2, 0.3, 0.6] },
  { x: 0.965, y: 0.72, d: 130, forma: BLOCO, giro: [0.5, 0.2, -0.3] },
  { x: 0.13, y: 0.94, d: 96, forma: GEMA, giro: [0.9, 0.2, 0] },
  { x: 0.86, y: 0.06, d: 74, forma: GEMA, ouro: true, giro: [0.3, -0.4, 0.2] },
];
const SERVICOS_ESTREITO: Casa[] = [
  { x: 0.9, y: 0.014, d: 70, forma: GEMA, giro: [0.4, 0.6, 0.2] },
  { x: 0.68, y: 0.008, d: 40, forma: GEMA, ouro: true, giro: [0.3, -0.4, 0.2] },
  { x: 0.1, y: 0.972, d: 66, forma: BLOCO, giro: [0.5, 0.2, -0.3] },
  { x: 0.9, y: 0.965, d: 56, forma: BLOCO, ouro: true, giro: [0.2, 0.3, 0.6] },
];

export type Palco = { destruir(): void };
type Opcoes = { leve: boolean; vivo: () => boolean; aoPronto: () => void; aoPerder: () => void };
type Alvo = { cena: Cena; host: HTMLElement; ouvir: HTMLElement; tipo: "topo" | "letras" | "servicos" };

const um = <T extends HTMLElement>(s: string, em: ParentNode = document) => em.querySelector<T>(s);
const FOV = 30;

export async function criarPalco({ leve, vivo, aoPronto, aoPerder }: Opcoes): Promise<Palco | null> {
  // entre as peças pesadas o navegador respira; com o topo já no ar, o resto só é montado
  // enquanto a página está parada, para nunca engasgar a rolagem
  let noAr = false;
  const pausa = async () => {
    let y: number;
    do {
      y = window.scrollY;
      await new Promise((ok) => setTimeout(ok, noAr ? 60 : 0));
    } while (noAr && y !== window.scrollY);
  };
  const hero = um("#home");
  const hostTopo = um('[data-pedras="topo"]');
  if (!hero || !hostTopo) return null;

  const tela = document.createElement("canvas");
  tela.className = "pedras-tela";
  tela.setAttribute("aria-hidden", "true");
  const render = new WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: "high-performance" });
  render.toneMapping = NeutralToneMapping;
  render.outputColorSpace = SRGBColorSpace;
  render.setClearColor(0, 0);
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  render.shadowMap.autoUpdate = !leve;
  const camera = new PerspectiveCamera(FOV, 1, 10, 9000);
  await pausa();

  const lado = leve ? 128 : 256;
  const claro = estudio(render, true, lado);
  await pausa();
  const escuro = estudio(render, false, lado);
  await pausa();
  const mat = materialPedra();
  const of = montarOficina(mat, pausa, leve);

  /* ─── Topo ─── */
  const largo = window.matchMedia("(min-width: 960px)");
  const arte = um(".hero-art-frame", hero)!;
  const texto = um(".hero-copy", hero)!;
  const faixa = um(".hero-marquee", hero);
  const cabeca = um(".site-header");
  const posicao = (el: HTMLElement) => {
    // posição sem contar as animações de transform
    let x = 0;
    let y = 0;
    for (let n: HTMLElement | null = el; n && n !== hero; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  };
  const areaTopo = (w: number, h: number): Area => {
    const a = posicao(arte);
    const t = posicao(texto);
    const u = Math.min(a.h, a.w / 0.747);
    const empilhado = t.y >= a.y + a.h - 4;
    return {
      cx: a.x + a.w / 2,
      cy: a.y + a.h / 2,
      ux: u,
      uy: u,
      ud: u,
      esq: empilhado ? 0 : t.x + t.w,
      dir: w,
      topo: cabeca?.offsetHeight ?? 64,
      base: empilhado ? t.y : h - (faixa?.offsetHeight ?? 90),
    };
  };
  const alvos: Alvo[] = [];
  const topo = (await criarSoltas(of, claro.texture, 3, leve && !largo.matches ? 6 : 10, () => (largo.matches ? TOPO_LARGO : TOPO_ESTREITO), areaTopo)) as Soltas;
  alvos.push({ cena: topo, host: hostTopo, ouvir: hero, tipo: "topo" });
  if (!vivo()) return null;

  const usar = (alvo: Alvo) => {
    atual = alvo;
    alvo.host.append(tela);
    medir();
  };
  let atual: Alvo = alvos[0];
  let W = 0;
  let H = 0;
  let nitidez = 1;
  const medir = () => {
    const w = atual.host.clientWidth;
    const h = atual.host.clientHeight;
    if (!w || !h) return;
    W = w;
    H = h;
    const teto = leve ? 1.5 : 1.75;
    const pixels = leve ? 1.25e6 : 3.4e6;
    render.setPixelRatio(Math.max(0.75, Math.min(teto, window.devicePixelRatio, Math.sqrt(pixels / (w * h))) * nitidez));
    render.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = h / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.far = camera.position.z + 1500;
    camera.near = Math.max(10, camera.position.z - 900);
    camera.updateProjectionMatrix();
    atual.cena.medir(w, h);
  };
  usar(atual);
  topo.passo(0, 0, { x: 0, y: 0, vx: 0, vy: 0, dentro: false });
  await render.compileAsync(topo.raiz, camera);
  if (!vivo()) return null;

  /* ─── Mouse e dedo ─── */
  const mouse: Ponteiro = { x: 0, y: 0, vx: 0, vy: 0, dentro: false };
  const soltar: (() => void)[] = [];
  let gesto: { id: number; x: number; y: number; t: number; andou: boolean; rastro: [number, number, number][]; alvo: Alvo } | null = null;
  const ocupado = (e: Event) => !!(e.target as Element | null)?.closest?.("a, button, input, textarea, select, video, .services-card");
  const local = (e: PointerEvent, a: Alvo) => {
    const r = a.host.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const terminar = (e: PointerEvent, cancelado: boolean) => {
    if (!gesto || e.pointerId !== gesto.id) return;
    const g = gesto;
    gesto = null;
    const agora = performance.now();
    const [x, y] = local(e, g.alvo);
    const velho = g.rastro.find((p) => agora - p[2] < 90) ?? g.rastro[g.rastro.length - 1];
    const dt = Math.max(16, agora - velho[2]) / 1000;
    const parado = agora - g.rastro[g.rastro.length - 1][2] > 90;
    g.alvo.cena.largar(parado ? 0 : (x - velho[0]) / dt, parado ? 0 : (y - velho[1]) / dt, !g.andou && !cancelado && agora - g.t < 450, cancelado);
    g.alvo.ouvir.style.cursor = "";
    delete g.alvo.ouvir.dataset.pegando;
  };
  const ligar = (a: Alvo) => {
    const el = a.ouvir;
    const desce = (e: PointerEvent) => {
      if (gesto || atual !== a || e.button > 0 || ocupado(e)) return;
      const [x, y] = local(e, a);
      if (!a.cena.pegar(x, y, e.pointerType === "mouse" ? 4 : 14)) return;
      gesto = { id: e.pointerId, x, y, t: performance.now(), andou: false, rastro: [[x, y, performance.now()]], alvo: a };
      if (e.pointerType === "mouse") {
        el.setPointerCapture(e.pointerId);
        el.style.cursor = "grabbing";
      }
      el.dataset.pegando = "";
    };
    const move = (e: PointerEvent) => {
      const [x, y] = local(e, a);
      if (gesto && e.pointerId === gesto.id) {
        if (Math.hypot(x - gesto.x, y - gesto.y) > 7) gesto.andou = true;
        gesto.rastro.push([x, y, performance.now()]);
        if (gesto.rastro.length > 12) gesto.rastro.shift();
        a.cena.levar(x, y);
      } else if (e.pointerType === "mouse") {
        el.style.cursor = !ocupado(e) && atual === a && a.cena.alvo(x, y, 4) ? "grab" : "";
      }
      if (e.pointerType !== "mouse") return;
      mouse.vx += (x - mouse.x) * (mouse.dentro ? 12 : 0);
      mouse.vy += (y - mouse.y) * (mouse.dentro ? 12 : 0);
      mouse.x = x;
      mouse.y = y;
      mouse.dentro = atual === a;
    };
    const sobe = (e: PointerEvent) => terminar(e, false);
    const cancela = (e: PointerEvent) => terminar(e, true);
    const sai = () => (mouse.dentro = false);
    const semSelecao = (e: Event) => gesto && e.preventDefault();
    const eventos: [string, EventListener][] = [
      ["pointerdown", desce as EventListener],
      ["pointermove", move as EventListener],
      ["pointerup", sobe as EventListener],
      ["pointercancel", cancela as EventListener],
      ["pointerleave", sai],
      ["selectstart", semSelecao],
      ["dragstart", semSelecao],
    ];
    eventos.forEach(([n, f]) => el.addEventListener(n, f, { passive: n !== "selectstart" && n !== "dragstart" }));
    soltar.push(() => {
      eventos.forEach(([n, f]) => el.removeEventListener(n, f));
      el.style.cursor = "";
      delete el.dataset.pegando;
    });
  };
  ligar(alvos[0]);

  /* ─── Quadro a quadro (só com uma área visível e a aba aberta) ─── */
  const visiveis = new Set<Element>();
  const sol = new Vector3(-0.55, 0.85, 1);
  let giroLuz = 0;
  let sombraVez = false;
  let quadro = 0;
  let antes = 0;
  let tempo = 0;
  let rolou = window.scrollY;
  let lentos = 0;
  let contados = 0;
  let visto = 0;
  let folgado = true;
  let pulou = false;
  const escolher = () => {
    // quem ocupa mais a tela fica com o canvas; a troca só acontece com folga, para não oscilar
    let melhor = atual;
    let maior = 0;
    for (const a of alvos) {
      if (!visiveis.has(a.host)) continue;
      const r = a.host.getBoundingClientRect();
      const px = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * (a === atual ? 1.6 : 1);
      if (px > maior) {
        maior = px;
        melhor = a;
      }
    }
    if (melhor !== atual && maior > 40 && !gesto) usar(melhor);
  };
  const lerRolagem = (delta: number) => {
    const r = atual.host.getBoundingClientRect();
    // o estúdio gira com a rolagem; o "GS." fica de frente para a luz quando está inteiro na tela
    giroLuz = atual.tipo === "letras" ? (innerHeight - r.bottom) * 0.0007 : -r.top * 0.0009;
    if (atual.tipo === "topo") atual.cena.rolagem(delta, limitar(window.scrollY / Math.max(1, H), 0, 1));
    else if (atual.tipo === "letras") atual.cena.rolagem(delta, limitar((innerHeight * 0.86 - (r.top + H * 0.35)) / (innerHeight * 0.42), 0, 1));
    else atual.cena.rolagem(delta, 0);
  };
  const desenhar = (agora: number) => {
    quadro = requestAnimationFrame(desenhar);
    const y = window.scrollY;
    // aparelho lento: baixa a nitidez e, com a página rolando, desenha um quadro sim e outro não
    const real = agora - visto;
    visto = agora;
    if (real < 200) {
      if (real > 24) lentos++;
      if (++contados === 45) {
        if (lentos > 20) {
          folgado = false;
          if (nitidez > 0.6) {
            nitidez *= 0.78;
            medir();
          }
        }
        contados = lentos = 0;
      }
    }
    if (!folgado && y !== rolou && !gesto && (pulou = !pulou)) return;
    const dt = Math.min(0.04, antes ? (agora - antes) / 1000 : 0.016);
    antes = agora;
    tempo += dt;
    if (y !== rolou || atual.tipo === "letras") {
      if (y !== rolou) escolher();
      lerRolagem(y - rolou);
      rolou = y;
    }
    mouse.vx *= Math.exp(-dt * 12);
    mouse.vy *= Math.exp(-dt * 12);
    const mx = mouse.dentro ? mouse.x / W - 0.5 : 0;
    const my = mouse.dentro ? mouse.y / H - 0.5 : 0;
    const { luz, raiz } = atual.cena;
    const f = 1 - Math.exp(-dt * 5);
    // as luzes do estúdio seguem o mouse: o brilho corre pelas facetas
    sol.x += (mx * 1.5 - 0.55 - sol.x) * f;
    sol.y += (0.85 - my * 0.9 - sol.y) * f;
    apontar(luz, sol);
    const amb = raiz.environmentRotation;
    amb.y += (mx * 1.1 + giroLuz - amb.y) * f;
    amb.x += (my * 0.5 - amb.x) * f;
    atual.cena.passo(dt, tempo, mouse);
    // celular: a sombra se refaz quadro sim, quadro não
    if (leve) render.shadowMap.needsUpdate = (sombraVez = !sombraVez) || !luz.shadow.map;
    render.render(raiz, camera);
  };
  const conferir = () => {
    const deve = visiveis.size > 0 && !document.hidden;
    if (deve && !quadro) {
      antes = 0;
      rolou = window.scrollY;
      escolher();
      lerRolagem(0);
      quadro = requestAnimationFrame(desenhar);
    } else if (!deve && quadro) {
      cancelAnimationFrame(quadro);
      quadro = 0;
    }
  };
  const olho = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)));
    if (quadro) escolher();
    conferir();
  });
  const regua = new ResizeObserver(() => medir());
  const entrar = (a: Alvo) => {
    olho.observe(a.host);
    regua.observe(a.host);
  };
  entrar(alvos[0]);
  document.addEventListener("visibilitychange", conferir);
  const perdeu = (e: Event) => {
    e.preventDefault();
    aoPerder();
  };
  tela.addEventListener("webglcontextlost", perdeu);
  aoPronto();
  noAr = true;
  const demo = window.setTimeout(() => {
    if (atual.tipo === "topo" && window.scrollY < 80 && !gesto) topo.mostrar();
  }, 1500);

  let morto = false;
  const destruir = () => {
    if (morto) return;
    morto = true;
    clearTimeout(demo);
    cancelAnimationFrame(quadro);
    olho.disconnect();
    regua.disconnect();
    document.removeEventListener("visibilitychange", conferir);
    tela.removeEventListener("webglcontextlost", perdeu);
    soltar.forEach((f) => f());
    alvos.forEach((a) => a.cena.luz.dispose());
    alvos.forEach((a) =>
      a.cena.raiz.traverse((o) => {
        const g = (o as { geometry?: { dispose(): void } }).geometry;
        g?.dispose();
      }),
    );
    of.sombra.dispose();
    mat.dispose();
    claro.dispose();
    escuro.dispose();
    render.dispose();
    tela.remove();
  };

  // manda as peças de uma cena para a placa de vídeo aos poucos, num canto de 1 px: sem isso, a
  // primeira aparição do "GS." (e a primeira quebra) travava a rolagem
  const aquecer = async (cena: Cena) => {
    await render.compileAsync(cena.raiz, camera);
    const fila: Mesh[] = [];
    cena.raiz.traverse((o) => {
      if (o instanceof Mesh) fila.push(o);
    });
    while (fila.length) {
      await pausa();
      if (morto) return;
      const lote = fila.splice(0, 6);
      const eram: [Object3D, boolean][] = [];
      cena.raiz.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        eram.push([o, o.visible]);
        o.visible = lote.includes(o);
      });
      lote.forEach((o) => (o.frustumCulled = false));
      render.setViewport(0, 0, 1, 1);
      render.shadowMap.needsUpdate = true;
      render.render(cena.raiz, camera);
      render.setViewport(0, 0, W, H);
      lote.forEach((o) => (o.frustumCulled = true));
      eram.forEach(([o, v]) => (o.visible = v));
      render.render(atual.cena.raiz, camera);
    }
  };

  /* ─── As outras duas cenas entram depois, sem pressa ─── */
  (async () => {
    await new Promise((ok) => setTimeout(ok, 500));
    const letras = um('[data-pedras="letras"]');
    if (letras && !morto) {
      const cena = await criarLetras(of, escuro.texture, () => {
        const t = letras.nextElementSibling as HTMLElement;
        return letras.offsetTop + letras.offsetHeight - (t.offsetTop + t.offsetHeight);
      });
      if (!morto) await aquecer(cena);
      if (morto) return;
      const a: Alvo = { cena, host: letras, ouvir: letras, tipo: "letras" };
      alvos.push(a);
      ligar(a);
      entrar(a);
      letras.dataset.pronto = "";
    }
    const serv = um('[data-pedras="servicos"]');
    if (serv && !morto) {
      const casas = () => (largo.matches ? SERVICOS_LARGO : SERVICOS_ESTREITO);
      const cena = await criarSoltas(of, claro.texture, 8, casas().length, casas, (w, h) => ({ cx: 0, cy: 0, ux: w, uy: h, ud: 1, esq: 0, dir: w, topo: 0, base: h }));
      if (!morto) await aquecer(cena);
      if (morto) return;
      const secao = serv.closest<HTMLElement>("section") ?? serv;
      const a: Alvo = { cena, host: serv, ouvir: secao, tipo: "servicos" };
      alvos.push(a);
      ligar(a);
      entrar(a);
      secao.dataset.pedrasProntas = "";
      soltar.push(() => delete secao.dataset.pedrasProntas);
    }
    if (!morto) await aquecer(topo);
  })().catch(() => {});

  return { destruir };
}
