import { NAVALHA, NAVALHA_PINO, Z as TRACO_Z } from "../logo-tracos";
import { agora, type Passos } from "./fatia";
import { curva, limita } from "./geo";

/**
 * Traços do logo nas coordenadas do avatar 1024 (medidos coluna a coluna no original).
 * Servem para o desenho raspado no cabelo e para a forma da navalha em 3D.
 */
export type P2 = readonly [number, number];

/** caixa do desenho raspado: o Z do logo e a navalha afastada dele */
export const CAIXA_LOGO = { x0: 66, y0: 322, x1: 1046, y1: 675 } as const;
/**
 * No cabelo a navalha não cabe colada no Z como no logo: vira um 7. Ali ela fica mais à direita
 * e a lâmina é mais comprida, com o dorso caindo até a ponta e o salto marcado antes da espiga.
 */
const AFASTA = 74;
const LAMINA_RASPADA =
  "M552 350C584 333 622 327 664 331L872 351L880 355L967.4 358L967.4 371L888 370C884 376 879 382 868 382L748 370C680 364 612 360 552 350Z";
export const PINO: P2 = [893.5, 364];

export const Z_LOGO: P2[] = [
  [66, 376], [488, 376], [369, 542], [763, 542], [746, 566], [320, 566], [438, 400], [66, 400],
];

/** eixo do cabo, do topo à ponta, com meia largura: [x, y, r] */
export const CABO: ReadonlyArray<readonly [number, number, number]> = [
  [902.5, 342.5, 9.5], [898, 353, 11.4], [893.5, 364, 13], [885, 384, 14.4], [874.5, 409, 15.9], [860.5, 441, 17.4],
  [846, 471, 19], [830.5, 501, 20.6], [814.5, 531, 22], [796.5, 561, 23], [777, 591, 23.7], [755, 620.5, 23.8],
  [741, 638, 23.4], [729, 651.5, 22.8],
];

/** cauda enrolada, do pino à ponta */
export const CAUDA: ReadonlyArray<readonly [number, number, number]> = [
  [893.5, 364, 6.6], [901, 366.5, 6], [910, 371.6, 4.9], [922, 377.4, 4.1], [934, 380.6, 3.4], [946, 381, 2.7],
  [958, 378.4, 1.9], [970.5, 372.6, 0.5],
];

/** barra de cima da lâmina (suporte), da ponta ao pino */
export const BARRA: ReadonlyArray<readonly [number, number, number]> = [
  [614, 332.6, 5.4], [640, 334, 5.2], [700, 340, 4.8], [770, 347.6, 4.9], [795, 352, 6.2], [830, 356.6, 7.1], [893.5, 364, 6.8],
];

/** corpo de baixo da lâmina: a borda de baixo (o fio) por x */
export const LAMINA_BAIXO = curva([[604.2, 351], [606, 360.5], [610, 365.6], [616, 368.2], [634, 370.4], [682, 375.4], [730, 380], [758, 381.6], [770, 381], [780, 377.6], [787, 372.4], [792, 365.4], [795.5, 356]]);
export const LAMINA_X0 = 604.2;
export const LAMINA_X1 = 795.5;

interface Trecho {
  /** devolve a distância com sinal (px do logo, negativa dentro) e o avanço 0..1 no trecho */
  mede(x: number, y: number): readonly [number, number];
  t0: number;
  t1: number;
  caixa: readonly [number, number, number, number];
}

function distPoligono(pts: P2[], x: number, y: number) {
  let d = Infinity;
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[i];
    const ex = bx - ax;
    const ey = by - ay;
    const t = limita(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
    const dx = x - ax - ex * t;
    const dy = y - ay - ey * t;
    d = Math.min(d, dx * dx + dy * dy);
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dentro = !dentro;
  }
  return dentro ? -Math.sqrt(d) : Math.sqrt(d);
}

function fita(pts: ReadonlyArray<readonly [number, number, number]>, engorda = 0) {
  const comp: number[] = [0];
  for (let i = 1; i < pts.length; i++) comp.push(comp[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = comp[comp.length - 1];
  return (x: number, y: number): readonly [number, number] => {
    let melhor = Infinity;
    let s = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay, ar] = pts[i - 1];
      const [bx, by, br] = pts[i];
      const ex = bx - ax;
      const ey = by - ay;
      const t = limita(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
      const d = Math.hypot(x - ax - ex * t, y - ay - ey * t) - (ar + (br - ar) * t) - engorda;
      if (d < melhor) {
        melhor = d;
        s = (comp[i - 1] + (comp[i] - comp[i - 1]) * t) / total;
      }
    }
    return [melhor, s];
  };
}

const M = 70;
const cx = (pts: ReadonlyArray<readonly [number, number, ...number[]]>, r = 0): [number, number, number, number] => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const p of pts) {
    a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]);
  }
  return [a - r - M, b - r - M, c + r + M, d + r + M];
};

const barraZ = (pts: P2[], de: P2, ate: P2, t0: number, t1: number): Trecho => {
  const ex = ate[0] - de[0];
  const ey = ate[1] - de[1];
  const l2 = ex * ex + ey * ey;
  return { t0, t1, caixa: cx(pts), mede: (x, y) => [distPoligono(pts, x, y), limita(((x - de[0]) * ex + (y - de[1]) * ey) / l2, 0, 1)] };
};

const cabo = fita(CABO);
const PINO_R = 7.5;
const afasta = (pts: ReadonlyArray<readonly [number, number, number]>) => pts.map(([x, y, r]) => [x + AFASTA, y, r] as const);
/** eixo da lâmina raspada, da ponta ao pino */
const EIXO_LAMINA = [[552, 350, 1], [664, 347, 15], [870, 366, 15], [886, 362, 8], [967.4, 364, 7]] as const;
const CABO_RASPADO = afasta(CABO);
const CAUDA_RASPADA = afasta(CAUDA);

/** Na ordem em que a máquina passa. O tempo vai de 0 a 1. */
export const TRECHOS: Trecho[] = [
  barraZ([Z_LOGO[0], Z_LOGO[1], [471, 400], Z_LOGO[7]], [66, 388], [480, 388], 0, 0.24),
  barraZ([Z_LOGO[1], Z_LOGO[2], [352, 566], Z_LOGO[5], Z_LOGO[6], [455, 376]], [463, 388], [345, 554], 0.24, 0.36),
  barraZ([[386, 542], Z_LOGO[3], Z_LOGO[4], Z_LOGO[5], [338, 542]], [345, 554], [755, 554], 0.36, 0.6),
  { t0: 0.63, t1: 0.79, caixa: cx(EIXO_LAMINA, 8), mede: fita(EIXO_LAMINA) },
  {
    t0: 0.79, t1: 0.94, caixa: cx(CABO_RASPADO, 24),
    mede: (x, y) => {
      const m = cabo(x, y);
      // o furo do pino do logo fica com cabelo
      return [Math.max(m[0], PINO_R - Math.hypot(x - AFASTA - PINO[0], y - PINO[1])), m[1]];
    },
  },
  { t0: 0.94, t1: 1, caixa: cx(CAUDA_RASPADA, 6), mede: fita(CAUDA_RASPADA) },
];

/** Caminho da máquina durante o desenho: [tempo, x, y] nas coordenadas do logo. */
export const CAMINHO: ReadonlyArray<readonly [number, number, number]> = [
  [0, 66, 388], [0.24, 478, 388], [0.36, 345, 554], [0.6, 755, 554], [0.63, 556, 350], [0.75, 870, 366], [0.79, 967, 364],
  [0.865, 896, 516], [0.94, 801, 655], [0.95, 969, 364], [1, 1044, 373],
];

export function pontoDoCaminho(t: number): [number, number] {
  let i = 1;
  while (i < CAMINHO.length - 1 && t > CAMINHO[i][0]) i++;
  const a = CAMINHO[i - 1];
  const b = CAMINHO[i];
  const k = limita((t - a[0]) / (b[0] - a[0]), 0, 1);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/* ---------------------------------------------------------------- distância exata */

const FOLGA = 74;
const GX = CAIXA_LOGO.x0 - FOLGA;
const GY = CAIXA_LOGO.y0 - FOLGA;
const GW = CAIXA_LOGO.x1 - CAIXA_LOGO.x0 + FOLGA * 2;
const GH = CAIXA_LOGO.y1 - CAIXA_LOGO.y0 + FOLGA * 2;

/** Distância euclidiana ao quadrado, uma linha por vez (Felzenszwalb e Huttenlocher). */
function transforma(f: Float32Array, n: number, d: Float32Array, v: Int32Array, z: Float32Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

function* distancias(dentro: (i: number) => boolean): Passos<Float32Array> {
  const g = new Float32Array(GW * GH);
  const n = Math.max(GW, GH);
  const f = new Float32Array(n);
  const d = new Float32Array(n);
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  for (let x = 0; x < GW; x++) {
    if (x % 8 === 0) yield;
    for (let y = 0; y < GH; y++) f[y] = dentro(y * GW + x) ? 0 : 1e12;
    transforma(f, GH, d, v, z);
    for (let y = 0; y < GH; y++) g[y * GW + x] = d[y];
  }
  for (let y = 0; y < GH; y++) {
    if (y % 8 === 0) yield;
    f.set(g.subarray(y * GW, (y + 1) * GW));
    transforma(f, GW, d, v, z);
    for (let x = 0; x < GW; x++) g[y * GW + x] = Math.sqrt(d[x]);
  }
  return g;
}

let campo: Float32Array | null = null;

/** Pinta o Z e a navalha do logo numa tela pequena e mede a distância com sinal de cada ponto. */
function* passosCampo(): Passos<Float32Array> {
  const tela = document.createElement("canvas");
  tela.width = GW;
  tela.height = GH;
  const c = tela.getContext("2d", { willReadFrequently: true });
  if (!c) return new Float32Array(GW * GH).fill(1e3);
  c.translate(-GX, -GY);
  for (const t of [TRACO_Z, LAMINA_RASPADA]) c.fill(new Path2D(t));
  c.translate(AFASTA, 0);
  for (const t of [NAVALHA.cauda, NAVALHA.cabo]) c.fill(new Path2D(t), "evenodd");
  // os dois pinos do cabo ficam com cabelo
  c.globalCompositeOperation = "destination-out";
  for (const [x, y] of [NAVALHA_PINO, [737, 640]]) {
    c.beginPath();
    c.arc(x, y, 12, 0, Math.PI * 2);
    c.fill();
  }
  yield;
  const px = c.getImageData(0, 0, GW, GH).data;
  tela.width = tela.height = 0;
  const fora = yield* distancias((i) => px[i * 4 + 3] > 127);
  const dentro = yield* distancias((i) => px[i * 4 + 3] <= 127);
  for (let i = 0; i < fora.length; i++) {
    if (i % 32768 === 0) yield;
    fora[i] = fora[i] > 0 ? fora[i] - 0.5 : 0.5 - dentro[i];
  }
  return fora;
}

/** Mede o logo com calma, antes do primeiro `medeDesenho` (que sem isto mediria tudo de uma vez). */
export function* passosMedida(): Passos<void> {
  if (!campo) campo = yield* passosCampo();
}

function distancia(x: number, y: number) {
  campo ??= agora(passosCampo());
  const fx = x - GX - 0.5;
  const fy = y - GY - 0.5;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= GW - 1 || j >= GH - 1) return 1e3;
  const a = fx - i;
  const b = fy - j;
  const k = j * GW + i;
  return (campo[k] * (1 - a) + campo[k + 1] * a) * (1 - b) + (campo[k + GW] * (1 - a) + campo[k + GW + 1] * a) * b;
}

/** Distância com sinal ao desenho (px do logo) e o momento em que aquele ponto é raspado. */
export function medeDesenho(x: number, y: number, saida: { d: number; t: number }) {
  saida.d = distancia(x, y);
  saida.t = 1;
  if (saida.d > FOLGA) return;
  let perto = 1e3;
  for (const s of TRECHOS) {
    const c = s.caixa;
    if (x < c[0] || y < c[1] || x > c[2] || y > c[3]) continue;
    const m = s.mede(x, y);
    if (m[0] < perto) {
      perto = m[0];
      saida.t = s.t0 + (s.t1 - s.t0) * m[1];
    }
  }
}
