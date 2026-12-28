import * as THREE from "three";
import { agora, type Passos } from "./fatia";

/** Contas pequenas e malhas paramétricas usadas pela máquina e pela navalha. */

export const limita = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t;
export const suave = (a: number, b: number, v: number) => {
  const t = limita((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Número pseudoaleatório com semente: o mesmo cabelo em toda visita. */
export function sorteio(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Curva por pontos [x, y] com interpolação monótona (não passa do ponto entre dois valores iguais). */
export function curva(pontos: ReadonlyArray<readonly [number, number]>) {
  const n = pontos.length;
  const xs = pontos.map((p) => p[0]);
  const ys = pontos.map((p) => p[1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m: number[] = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  m.push(d[n - 2]);
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      ys[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + ys[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2)
    );
  };
}

export type Ponto3 = [number, number, number];

export interface OpcoesGrade {
  /** o v dá a volta (seção fechada) */
  volta?: boolean;
  /** inverte o lado de fora */
  inverte?: boolean;
  /** posições de u não uniformes, 0..1 crescente */
  us?: number[];
  vs?: number[];
}

/**
 * Malha de uma superfície f(u, v). A normal sai da própria superfície (diferença central),
 * então o brilho corre liso mesmo com poucos triângulos.
 */
export function* passosGrade(nu: number, nv: number, f: (u: number, v: number) => Ponto3, o: OpcoesGrade = {}): Passos<THREE.BufferGeometry> {
  const us = o.us ?? Array.from({ length: nu + 1 }, (_, i) => i / nu);
  const vs = o.vs ?? Array.from({ length: nv + 1 }, (_, i) => i / nv);
  nu = us.length - 1;
  nv = vs.length - 1;
  const total = (nu + 1) * (nv + 1);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const e = 1e-3;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const n = new THREE.Vector3();
  const em = (u: number, v: number): Ponto3 =>
    f(limita(u, 0, 1), o.volta ? v - Math.floor(v === 1 ? 0 : v) : limita(v, 0, 1));
  const dif = (p: Ponto3, q: Ponto3, alvo: THREE.Vector3) => alvo.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const normal = (u: number, v: number) => {
    dif(em(u - e, v), em(u + e, v), a);
    dif(em(u, v - e), em(u, v + e), b);
    return n.crossVectors(a, b);
  };
  let k = 0;
  for (let i = 0; i <= nu; i++) {
    yield;
    for (let j = 0; j <= nv; j++, k++) {
      const p = f(us[i], vs[j]);
      pos.set(p, k * 3);
      normal(us[i], vs[j]);
      if (n.lengthSq() < 1e-16) normal(limita(us[i], 0.012, 0.988), o.volta ? vs[j] : limita(vs[j], 0.012, 0.988));
      n.normalize();
      if (o.inverte) n.negate();
      n.toArray(nor, k * 3);
      uv[k * 2] = us[i];
      uv[k * 2 + 1] = vs[j];
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const p = i * (nv + 1) + j;
      const q = p + nv + 1;
      if (o.inverte) idx.push(p, p + 1, q, q, p + 1, q + 1);
      else idx.push(p, q, p + 1, q, q + 1, p + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export const grade = (...a: Parameters<typeof passosGrade>) => agora(passosGrade(...a));

/** Junta geometrias (com ou sem índice) em uma só, mantendo position, normal e uv. */
export function junta(lista: THREE.BufferGeometry[]) {
  let nv = 0;
  let ni = 0;
  for (const g of lista) {
    nv += g.getAttribute("position").count;
    ni += g.index ? g.index.count : g.getAttribute("position").count;
  }
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const uv = new Float32Array(nv * 2);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let bv = 0;
  let bi = 0;
  for (const g of lista) {
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const t = g.getAttribute("uv") as THREE.BufferAttribute | undefined;
    for (let i = 0; i < p.count; i++) {
      pos[(bv + i) * 3] = p.getX(i);
      pos[(bv + i) * 3 + 1] = p.getY(i);
      pos[(bv + i) * 3 + 2] = p.getZ(i);
      nor[(bv + i) * 3] = n.getX(i);
      nor[(bv + i) * 3 + 1] = n.getY(i);
      nor[(bv + i) * 3 + 2] = n.getZ(i);
      if (t) {
        uv[(bv + i) * 2] = t.getX(i);
        uv[(bv + i) * 2 + 1] = t.getY(i);
      }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[bi++] = g.index.getX(i) + bv;
    else for (let i = 0; i < p.count; i++) idx[bi++] = i + bv;
    bv += p.count;
    g.dispose();
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  r.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  r.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  r.setIndex(new THREE.BufferAttribute(idx, 1));
  return r;
}

/** Peça torneada (parafuso, pino, botão): perfil [raio, altura] girado no eixo y. */
export function torneado(perfil: ReadonlyArray<readonly [number, number]>, lados = 24) {
  const pts: THREE.Vector2[] = [];
  // canto duplicado dá quina viva no brilho; LatheGeometry já calcula a normal do perfil
  for (const p of perfil) pts.push(new THREE.Vector2(p[0], p[1]));
  // de baixo para cima, senão as faces saem viradas para dentro
  if (pts[0].y > pts[pts.length - 1].y) pts.reverse();
  return new THREE.LatheGeometry(pts, lados);
}

export function triangulos(raiz: THREE.Object3D) {
  let t = 0;
  raiz.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const g = o.geometry as THREE.BufferGeometry;
      t += (g.index ? g.index.count : g.getAttribute("position").count) / 3;
    }
  });
  return Math.round(t);
}

export function libera(raiz: THREE.Object3D) {
  raiz.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      (o.geometry as THREE.BufferGeometry).dispose();
      const m = o.material as THREE.Material | THREE.Material[];
      (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
      if (o instanceof THREE.InstancedMesh) o.dispose();
    }
  });
}
