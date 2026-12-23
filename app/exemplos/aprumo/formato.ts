import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** Trecho do arquivo: início, bytes, quantidade e tamanho de cada item. */
type Trecho = [number, number, number?, number?];

export type Cabecalho = {
  q: [number, number, number, number];
  b: Record<string, Trecho>;
  alt?: number;
  u?: [number, number, number, number];
  linhas?: [number, string, number[]][];
  plano?: number[];
  o?: number[];
  mao?: number[];
  zw?: number;
  gz?: number;
  zh?: number;
  N?: number[];
  H?: number[];
  axila?: number[];
  altura?: number;
  olhos?: { c: number[]; r: number }[];
  iris?: string;
  cabelo?: string;
  pele?: string;
  sobr?: number[];
  frente?: number[];
  cima?: number[];
  lado?: number[];
  meio?: number[];
  juntas?: Record<string, number[]>;
};

export type Arquivo = { cab: Cabecalho; ler: (k: string) => Uint8Array | null; pontos: (k: string) => { p: Float32Array; w: Uint16Array } };

const guardados = new Map<string, Promise<Arquivo>>();

/** Arquivo próprio: cabeçalho em JSON e malhas comprimidas com meshopt. */
export function abrir(url: string): Promise<Arquivo> {
  let a = guardados.get(url);
  if (!a) {
    a = baixar(url);
    guardados.set(url, a);
    a.catch(() => guardados.delete(url));
  }
  return a;
}

async function baixar(url: string): Promise<Arquivo> {
  const [r] = await Promise.all([fetch(url), MeshoptDecoder.ready]);
  if (!r.ok) throw new Error(`Falha ao baixar ${url}`);
  const buf = await r.arrayBuffer();
  const n = new DataView(buf).getUint32(0, true);
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Cabecalho;
  const base = 4 + n;
  const ler = (k: string) => {
    const t = cab.b[k];
    if (!t) return null;
    const fonte = new Uint8Array(buf, base + t[0], t[1]);
    if (t[2] === undefined || t[3] === undefined) return fonte;
    const saida = new Uint8Array(t[2] * t[3]);
    if (k[0] === "F") MeshoptDecoder.decodeIndexBuffer(saida, t[2], t[3], fonte);
    else MeshoptDecoder.decodeVertexBuffer(saida, t[2], t[3], fonte);
    return saida;
  };
  const pontos = (k: string) => {
    const q = new Uint16Array(ler(k)!.buffer);
    const total = q.length / 4;
    const p = new Float32Array(total * 3);
    const w = new Uint16Array(total);
    const e = cab.q[3] / 16383;
    for (let i = 0; i < total; i++) {
      for (let c = 0; c < 3; c++) p[i * 3 + c] = cab.q[c] + q[i * 4 + c] * e;
      w[i] = q[i * 4 + 3];
    }
    return { p, w };
  };
  return { cab, ler, pontos };
}

/** Normais suaves de uma malha soldada. */
export function normais(p: Float32Array, f: ArrayLike<number>, m?: ArrayLike<number>) {
  const n = new Float32Array(p.length);
  for (let i = 0; i < f.length; i += 3) {
    const a = (m ? m[f[i]] : f[i]) * 3;
    const b = (m ? m[f[i + 1]] : f[i + 1]) * 3;
    const c = (m ? m[f[i + 2]] : f[i + 2]) * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k] += x;
      n[k + 1] += y;
      n[k + 2] += z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
  return n;
}
