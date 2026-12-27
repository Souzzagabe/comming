/**
 * Cena 3D da Xodó. O three.js só é baixado depois que a página já está pronta.
 * Sol duro de foto de bebida contra a parede colorida: a sombra cai sobre o nome gigante.
 * Cada sabor tem o seu enquadramento: caju de frente, jabuticaba vista de baixo, maracujá mostrando a tampa.
 */
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  WebGLRenderer,
} from "three";
import { SABORES } from "./dados";
import { criarEstudio } from "./estudio";
import { criarFrutas, type Modelo } from "./frutas";
import { criarLata } from "./lata3d";
import { gotas, rotulo } from "./rotulo";

export type Palco = {
  /** posição entre os sabores: 0 = caju, 1 = jabuticaba, 2 = maracujá */
  ir: (t: number) => void;
  ativo: (sim: boolean) => void;
  destruir: () => void;
};

type Lugar = [x: number, y: number, z: number, tamanho: number, modelo: Modelo, rx: number, ry: number, rz: number];
/** onde fica cada fruta: as primeiras aparecem também no celular */
const LUGARES: Record<string, Lugar[]> = {
  caju: [
    [-2.35, 1.25, -0.5, 1.02, "inteira", 0.25, 0.4, 0.5],
    [2.02, -1.5, 0.7, 1.05, "inteira", 0.15, 2.1, -0.42],
    [2.5, 1.35, -0.7, 0.92, "inteira", -0.2, 4, -0.7],
    [-1.75, -2.25, 1.2, 0.8, "inteira", 0.5, 1, 1.25],
    [-4.7, 0.6, -1.4, 0.85, "inteira", 0.3, 3, -0.3],
    [4.6, 0.55, -1.5, 0.8, "inteira", 0.1, 5.2, 0.6],
  ],
  jabuticaba: [
    [2.75, 0.95, -0.9, 1, "galho", 0.15, -0.35, 0.62],
    [-1.42, -2.2, 0.8, 1, "cortada", 0.95, 0.5, 0.3],
    [-2.35, 1.55, -0.3, 0.95, "inteira", 0.9, 0, 0.5],
    [2.05, -2.05, 1.1, 0.8, "inteira", 1.2, 0, -0.4],
    [-1.62, 2.2, -0.8, 0.72, "inteira", 0.4, 0, -0.9],
    [-4.75, 1.0, -1.2, 0.95, "galho", 0.2, 0.5, -0.75],
    [4.5, -0.5, -1, 0.85, "cortada", 1.1, 0, -0.35],
  ],
  maracuja: [
    [-2.45, 1.3, -0.4, 1.18, "cortada", 1.0, 0.3, 0.32],
    [2.08, -1.4, 0.8, 1.15, "cortada", 0.85, 1.2, -0.4],
    [2.5, 1.5, -0.7, 1.05, "inteira", 0.35, 0.6, -0.6],
    [-1.5, -2.4, 1.0, 0.8, "inteira", 0.5, 2, 0.8],
    [-4.75, -0.1, -1.4, 0.95, "inteira", 0.2, 4, 0.4],
    [4.65, 0.35, -1.4, 0.95, "cortada", 1.05, 2.2, -0.3],
  ],
};
/** pose da lata em cada sabor: inclina para a câmera, tomba, tamanho, altura */
const POSES = [
  [0.2, -0.15, 0.9, -0.02],
  [-0.3, 0.13, 0.95, 0.08],
  [0.66, -0.2, 0.95, -0.12],
];
const PAREDE = -2.5;

/** devolve a vez ao navegador, para a página responder ao toque enquanto a cena é montada */
const pausa = () => new Promise<void>((r) => setTimeout(r, 0));

/** Monta a cena em pedaços curtos. Devolve null se a página foi fechada no meio. */
export async function criarPalco(
  caixa: HTMLElement,
  op: { leve: boolean; calmo: boolean; fonte: string; vivo: () => boolean; aoPronto: () => void },
): Promise<Palco | null> {
  const { leve, calmo } = op;
  const render = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: leve ? "low-power" : "high-performance" });
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, leve ? 1.5 : 1.75));
  render.toneMapping = NeutralToneMapping;
  render.toneMappingExposure = 1;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  const el = render.domElement;
  el.setAttribute("aria-hidden", "true");
  caixa.append(el);

  await pausa();
  const cena = new Scene();
  const estudio = criarEstudio(render, SABORES.map((s) => s.fundo), leve ? 128 : 256);
  cena.environment = estudio.luzes[0];
  cena.environmentIntensity = 0.62;
  const sol = new DirectionalLight("#fff6e6", 2.5);
  sol.position.set(-4.2, 5.4, 7.4);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 20 });
  sol.shadow.radius = leve ? 2 : 3;
  sol.shadow.normalBias = 0.025;
  sol.shadow.bias = -0.0004;
  const ceu = new HemisphereLight("#ffffff", SABORES[0].fundo, 0.35);
  cena.add(sol, ceu);
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);

  /* parede: só recebe a sombra, a cor continua sendo a da página */
  const paredeMat = new ShadowMaterial({ color: SABORES[0].tinta, opacity: 0.34 });
  const parede = new Mesh(new PlaneGeometry(40, 24), paredeMat);
  parede.position.z = PAREDE;
  parede.receiveShadow = true;
  cena.add(parede);

  /* lata */
  const w = leve ? 1024 : 2048;
  const rotulos: CanvasTexture[] = [];
  for (const s of SABORES) {
    await pausa();
    const r = rotulo(s, w, op.fonte);
    rotulos.push(r);
    await pausa();
    render.initTexture(r);
  }
  await pausa();
  const agua = gotas(w);
  await pausa();
  render.initTexture(agua);
  const lata3d = criarLata(rotulos, agua, leve);
  const { grupo: lata, uni } = lata3d;
  lata3d.iluminar(estudio.luzes[0], estudio.luzes[1], 0);
  cena.add(lata);

  /* frutas */
  await pausa();
  const frutas = await criarFrutas(leve, pausa);
  const grupos = SABORES.map((s, k) => {
    const g = new Group();
    LUGARES[s.id].slice(0, leve ? 4 : 7).forEach(([x, y, z, tam, modelo, rx, ry, rz], i) => {
      const f = frutas.fazer(s.id, modelo, i);
      f.scale.setScalar(tam);
      f.userData = { x, y, z, i, rx, ry, rz, raio: tam * (modelo === "galho" ? 1.3 : 0.7), dx: 0, dy: 0, vx: 0, vy: 0, giro: 0 };
      g.add(f);
    });
    g.visible = k === 0;
    cena.add(g);
    return g;
  });

  await pausa();
  const limpar = () => {
    cena.traverse((o) => (o as Mesh).isMesh && (o as Mesh).geometry.dispose());
    paredeMat.dispose();
    sol.dispose();
    lata3d.descartar();
    frutas.descartar();
    rotulos.forEach((r) => r.dispose());
    agua.dispose();
    estudio.descartar();
    render.dispose();
    el.remove();
  };
  if (!op.vivo()) {
    limpar();
    return null;
  }

  let t = 0;
  let quadro = 0;
  let ligado = true;
  let estreito = false;
  let giro = 0;
  let vel = 0;
  let tomba = 0;
  let pegando = false;
  let ux = 0;
  let uy = 0;
  let mx = 0;
  let my = 0;
  let sx = 0;
  let sy = 0;
  let meiaAlt = 3;
  /** ponteiro em medidas da cena; longe quando não há ninguém mexendo */
  const dedo = { x: 99, y: 99 };
  let antes = performance.now();
  const corA = new Color();
  const corB = new Color();

  const medir = () => {
    const W = caixa.clientWidth;
    const H = caixa.clientHeight;
    if (!W || !H) return;
    render.setSize(W, H, false);
    camera.aspect = W / H;
    estreito = camera.aspect < 0.85;
    const curto = estreito && H < 640;
    camera.position.set(0, 0, curto ? 17.4 : estreito ? 14.8 : 11.9);
    meiaAlt = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    camera.setViewOffset(W, H, 0, estreito ? H * (curto ? 0.11 : 0.085) : 0, W, H);
    camera.updateProjectionMatrix();
    pedir();
  };

  const desenhar = (agora: number) => {
    quadro = 0;
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    const seg = calmo ? 0 : agora / 1000;
    const a = Math.min(SABORES.length - 2, Math.floor(t));
    const f = t - a;
    uni.uA.value = rotulos[a];
    uni.uB.value = rotulos[a + 1];
    uni.uT.value = f;
    uni.uTempo.value = seg;
    lata3d.iluminar(estudio.luzes[a], estudio.luzes[a + 1], f);
    cena.environment = estudio.luzes[Math.round(t)];
    paredeMat.color.copy(corA.set(SABORES[a].tinta)).lerp(corB.set(SABORES[a + 1].tinta), f);
    ceu.groundColor.copy(corA.set(SABORES[a].fundo)).lerp(corB.set(SABORES[a + 1].fundo), f);
    if (!pegando) {
      giro += vel * dt;
      vel *= Math.exp(-2.2 * dt);
      tomba *= Math.exp(-3 * dt);
      const alvo = Math.round(giro / Math.PI) * Math.PI;
      if (Math.abs(vel) < 0.6) giro += (alvo - giro) * (1 - Math.exp(-3.5 * dt));
    }
    sx += (mx - sx) * (1 - Math.exp(-5 * dt));
    sy += (my - sy) * (1 - Math.exp(-5 * dt));
    const salto = Math.sin(Math.min(1, Math.max(0, f)) * Math.PI);
    const pose = POSES[a].map((v, i) => v + (POSES[a + 1][i] - v) * f);
    lata.rotation.set(pose[0] + tomba + sy * 0.1, giro + t * Math.PI * 2 + sx * 0.3 + Math.sin(seg * 0.7) * 0.1, pose[1] + salto * 0.16);
    lata.position.y = Math.sin(seg * 1.1) * 0.05 + pose[3];
    lata.scale.setScalar((estreito ? 0.97 : 1) * pose[2] * (1 + salto * 0.05));
    const fx = estreito ? 0.62 : Math.min(1.12, Math.max(0.82, camera.aspect * 0.66));
    grupos.forEach((g, k) => {
      const d = k - t;
      g.visible = Math.abs(d) < 0.98;
      if (!g.visible) return;
      for (const o of g.children) {
        const u = o.userData;
        const fase = u.i * 1.9 + k;
        const x = (estreito && u.z > 0.5 ? Math.sign(u.x) * 1.42 : u.x * fx) + sx * (0.12 + u.z * 0.09);
        const y = (estreito ? Math.max(-1.35, u.y) + 0.2 : u.y) - d * (7 + u.i * 0.8) + Math.sin(seg * 0.9 + fase) * 0.1;
        // a fruta foge do ponteiro e volta boiando
        const px = x + u.dx - dedo.x;
        const py = y + u.dy - dedo.y;
        const dist = Math.hypot(px, py) || 1;
        const perto = Math.max(0, 1 - dist / (u.raio + 0.75));
        u.vx += ((px / dist) * perto * 34 - u.dx * 16 - u.vx * 4.2) * dt;
        u.vy += ((py / dist) * perto * 34 - u.dy * 16 - u.vy * 4.2) * dt;
        u.dx += u.vx * dt;
        u.dy += u.vy * dt;
        u.giro += (u.vx + u.vy) * dt * 0.9;
        o.position.set(x + u.dx, y + u.dy, u.z);
        o.rotation.set(u.rx + Math.sin(seg * 0.5 + fase) * 0.12 + u.dy * 0.5, u.ry + Math.sin(seg * 0.23 + fase) * 0.35 + d * 2 + u.giro, u.rz + Math.cos(seg * 0.6 + fase) * 0.08 - u.dx * 0.5);
      }
    });
    render.render(cena, camera);
    if (ligado && (!calmo || Math.abs(vel) > 0.01 || Math.abs(tomba) > 0.004)) pedir();
  };
  function pedir() {
    if (compilado && !quadro && ligado && !document.hidden) quadro = requestAnimationFrame(desenhar);
  }

  const descer = (e: PointerEvent) => {
    if (e.button !== 0) return;
    pegando = true;
    ux = e.clientX;
    uy = e.clientY;
    vel = 0;
    caixa.setPointerCapture(e.pointerId);
  };
  const mover = (e: PointerEvent) => {
    const r = caixa.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (!calmo) {
      dedo.x = nx * meiaAlt * camera.aspect;
      dedo.y = -ny * meiaAlt - (estreito ? meiaAlt * 0.17 : 0);
      if (e.pointerType === "mouse") {
        mx = nx;
        my = ny;
      }
    }
    if (!pegando) return;
    const dx = (e.clientX - ux) * 0.011;
    if (e.pointerType === "mouse") tomba = Math.max(-0.7, Math.min(0.7, tomba + (e.clientY - uy) * 0.005));
    ux = e.clientX;
    uy = e.clientY;
    giro += dx;
    vel = vel * 0.6 + dx * 60 * 0.4;
    pedir();
  };
  const soltar = (e: PointerEvent) => {
    pegando = false;
    if (e.pointerType !== "mouse") sair();
    pedir();
  };
  const sair = () => {
    dedo.x = dedo.y = 99;
  };
  const ouvir = [
    ["pointerdown", descer],
    ["pointermove", mover],
    ["pointerup", soltar],
    ["pointercancel", soltar],
    ["pointerleave", sair],
  ] as const;
  ouvir.forEach(([n, fn]) => caixa.addEventListener(n, fn));
  document.addEventListener("visibilitychange", pedir);
  const obs = new ResizeObserver(medir);
  obs.observe(caixa);
  let compilado = false;
  medir();
  // tudo visível só para compilar: assim a primeira troca de sabor não engasga
  grupos.forEach((g) => (g.visible = true));
  render.compileAsync(cena, camera).then(() => {
    if (!op.vivo()) return;
    compilado = true;
    pedir();
    requestAnimationFrame(() => requestAnimationFrame(op.aoPronto));
  });

  return {
    ir(n) {
      t = Math.min(SABORES.length - 1, Math.max(0, n));
      pedir();
    },
    ativo(sim) {
      ligado = sim;
      antes = performance.now();
      if (sim) pedir();
    },
    destruir() {
      ligado = false;
      cancelAnimationFrame(quadro);
      obs.disconnect();
      document.removeEventListener("visibilitychange", pedir);
      ouvir.forEach(([n, fn]) => caixa.removeEventListener(n, fn));
      limpar();
    },
  };
}
