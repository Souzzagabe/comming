/**
 * Pedras lapidadas por código. Cada pedra é um sólido convexo cortado por planos (como numa
 * lapidação), então dá para parti-la em cacos que se encaixam de volta sem sobra nem falta.
 */
import { BufferGeometry, Float32BufferAttribute } from "three";

export type P = [number, number, number];
type Face = { n: P; v: P[]; dentro: boolean };
export type Solido = Face[];
export type Cor = P;

export const PRETO: Cor = [0.05, 0.049, 0.054];
export const OURO: Cor = [1, 0.66, 0.13];
export const OURO_FUNDO: Cor = [0.86, 0.46, 0.06];

const ponto = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mistura = (a: P, b: P, t: number): P => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const unitario = (v: P): P => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const media = (vs: P[]): P => {
  const s: P = [0, 0, 0];
  for (const v of vs) for (let k = 0; k < 3; k++) s[k] += v[k] / vs.length;
  return s;
};

/** Sorteio com semente: a mesma pedra nasce igual em toda visita. */
export function sorteio(semente: number) {
  let a = semente | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Prisma reto com a base `base` (sentido anti-horário) e meia altura `z`. */
export function prisma(base: [number, number][], z: number): Solido {
  const n = base.length;
  const frente: P[] = base.map(([x, y]) => [x, y, z]);
  const tras: P[] = base.map(([x, y]) => [x, y, -z]);
  const lados: Face[] = base.map(([x, y], i) => {
    const [u, w] = base[(i + 1) % n];
    return { n: unitario([w - y, x - u, 0]), v: [tras[i], tras[(i + 1) % n], frente[(i + 1) % n], frente[i]], dentro: false };
  });
  return [{ n: [0, 0, 1], v: frente, dentro: false }, { n: [0, 0, -1], v: [...tras].reverse(), dentro: false }, ...lados];
}

/** Fica com o lado em que n·p ≤ d. Devolve null quando não sobra nada. */
export function cortar(solido: Solido, n: P, d: number, dentro = false): Solido | null {
  const EPS = 1e-6;
  const saida: Solido = [];
  const borda: P[] = [];
  let cortou = false;
  for (const f of solido) {
    const v: P[] = [];
    for (let i = 0; i < f.v.length; i++) {
      const a = f.v[i];
      const b = f.v[(i + 1) % f.v.length];
      const da = ponto(n, a) - d;
      const db = ponto(n, b) - d;
      if (da <= EPS) v.push(a);
      else cortou = true;
      if (da * db < 0 && Math.abs(da) > EPS && Math.abs(db) > EPS) {
        const x = mistura(a, b, da / (da - db));
        v.push(x);
        borda.push(x);
      } else if (Math.abs(da) <= EPS) borda.push(a);
    }
    if (v.length > 2) saida.push({ ...f, v });
  }
  if (!cortou) return solido;
  if (!saida.length) return null;
  // tampa: ordena os pontos do corte em volta do centro
  const unicos: P[] = [];
  for (const p of borda) if (!unicos.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-4)) unicos.push(p);
  if (unicos.length > 2) {
    const c = media(unicos);
    const u = unitario([unicos[0][0] - c[0], unicos[0][1] - c[1], unicos[0][2] - c[2]]);
    const w: P = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const giro = (p: P) => {
      const r: P = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      return Math.atan2(ponto(r, w), ponto(r, u));
    };
    unicos.sort((a, b) => giro(a) - giro(b));
    saida.push({ n, v: unicos, dentro });
  }
  return saida;
}

/** Pedra bruta com facetas grandes: um bloco cortado por planos em volta de um elipsoide. */
export function lapidar(semente: number, [a, b, c]: P, cortes: number): Solido {
  const r = sorteio(semente);
  let s: Solido = prisma([[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]], 1.3);
  const inicio = r() * 6.28;
  for (let i = 0; i < cortes; i++) {
    const y = 1 - (2 * (i + 0.5)) / cortes;
    const t = inicio + i * 2.39996;
    const h = Math.sqrt(1 - y * y);
    const n = unitario([Math.cos(t) * h + (r() - 0.5) * 0.62, y + (r() - 0.5) * 0.62, Math.sin(t) * h + (r() - 0.5) * 0.62]);
    const apoio = Math.hypot(a * n[0], b * n[1], c * n[2]);
    s = cortar(s, n, apoio * (r() < 0.28 ? 0.72 : 0.84 + r() * 0.14)) ?? s;
  }
  return s;
}

/** Parte o sólido em cacos (células em volta de pontos sorteados). */
export function partir(solido: Solido, quantos: number, semente: number, alcance: P): Solido[] {
  const r = sorteio(semente);
  const nucleos = Array.from({ length: quantos }, (_, i): P => {
    const y = 1 - (2 * (i + 0.5)) / quantos;
    const t = i * 2.39996 + r();
    const h = Math.sqrt(1 - y * y);
    const k = 0.35 + r() * 0.35;
    return [Math.cos(t) * h * k * alcance[0], y * k * alcance[1], Math.sin(t) * h * k * alcance[2]];
  });
  const cacos: Solido[] = [];
  nucleos.forEach((p, i) => {
    let s: Solido | null = solido;
    for (let j = 0; j < quantos && s; j++) {
      if (j === i) continue;
      const q = nucleos[j];
      const n = unitario([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      s = cortar(s, n, ponto(n, mistura(p, q, 0.5)), true);
    }
    if (s) cacos.push(s);
  });
  return cacos;
}

const chave = (p: P) => `${Math.round(p[0] * 2e3)},${Math.round(p[1] * 2e3)},${Math.round(p[2] * 2e3)}`;

/**
 * Vira malha. Cada faceta ganha um filete na borda em que a normal "dobra" para a vizinha: é esse
 * fio de luz nas quinas que faz a pedra parecer pedra. `aRocha` guarda o ponto na pedra inteira,
 * para os veios continuarem de um caco para o outro.
 */
export function malha(solido: Solido, fora: Cor, dentro: Cor, filete: number, sorte: number) {
  const centro = media(solido.flatMap((f) => f.v));
  const somas = new Map<string, P>();
  for (const f of solido)
    for (const v of f.v) {
      const k = chave(v);
      const s = somas.get(k) ?? [0, 0, 0];
      somas.set(k, [s[0] + f.n[0], s[1] + f.n[1], s[2] + f.n[2]]);
    }
  const pos: number[] = [];
  const nor: number[] = [];
  const cor: number[] = [];
  const roc: number[] = [];
  let raio = 0;
  const por = (p: P, n: P, c: Cor) => {
    pos.push(p[0] - centro[0], p[1] - centro[1], p[2] - centro[2]);
    nor.push(...n);
    cor.push(...c);
    roc.push(p[0] + sorte * 3.7, p[1] - sorte * 1.9, p[2] + sorte * 5.3);
    raio = Math.max(raio, Math.hypot(p[0] - centro[0], p[1] - centro[1], p[2] - centro[2]));
  };
  for (const f of solido) {
    const c = media(f.v);
    const tinta = f.dentro ? dentro : fora;
    const miolo = f.v.map((v) => mistura(v, c, Math.min(0.42, filete / (Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2]) || 1))));
    const dobra = f.v.map((v) => unitario(mistura(f.n, unitario(somas.get(chave(v))!), 0.8)));
    for (let i = 0; i < f.v.length; i++) {
      const j = (i + 1) % f.v.length;
      por(c, f.n, tinta); por(miolo[i], f.n, tinta); por(miolo[j], f.n, tinta);
      por(f.v[i], dobra[i], tinta); por(f.v[j], dobra[j], tinta); por(miolo[j], f.n, tinta);
      por(f.v[i], dobra[i], tinta); por(miolo[j], f.n, tinta); por(miolo[i], f.n, tinta);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new Float32BufferAttribute(cor, 3));
  g.setAttribute("aRocha", new Float32BufferAttribute(roc, 3));
  return { g, centro, raio };
}
