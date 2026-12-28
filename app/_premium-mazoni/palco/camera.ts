/**
 * Caminho da câmera: as chaves de cameras.json viram uma curva única presa à rolagem.
 * Interpolação cúbica monótona (PCHIP) canal por canal: passa exatamente em cada chave, não
 * ultrapassa e fica imóvel entre duas chaves iguais (é o que segura o platô da cena do Z em C2).
 * Sem importar nada em tempo de execução, para o teste da projeção rodar direto no Node.
 */
import type { PerspectiveCamera } from "three";
import type { CamerasJson, CenaId, ChaveCamera, Formato, V3, V4 } from "./tipos";

/* canais: pos 0-2 · quat 3-6 · fov 7 · desvio 8-9 · luz frente/fundo/extra/z 10-13 · cabe 14 · alto 15 */
export const CANAIS = 16;
export const C = { pos: 0, quat: 3, fov: 7, desvio: 8, frente: 10, fundo: 11, extra: 12, z: 13, cabe: 14, alto: 15 } as const;

export const REF: Record<Formato, number> = { d: 16 / 9, m: 780 / 1688 };
export const formatoDe = (w: number, h: number): Formato => (w / h < 0.8 ? "m" : "d");

const RAD = Math.PI / 180;

/** Quaternion (x, y, z, w) de quem está em `pos` olhando para `alvo`, com o alto da imagem para cima. */
export function olhar(pos: V3, alvo: V3): V4 {
  let zx = pos[0] - alvo[0];
  let zy = pos[1] - alvo[1];
  let zz = pos[2] - alvo[2];
  const zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl;
  zy /= zl;
  zz /= zl;
  let xx = zz;
  let xz = -zx;
  const xl = Math.hypot(xx, xz) || 1;
  xx /= xl;
  xz /= xl;
  const yx = zy * xz;
  const yy = zz * xx - zx * xz;
  const yz = -zy * xx;
  const t = xx + yy + zz;
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1);
    return [(yz - zy) * s, (zx - xz) * s, (0 - yx) * s, 0.25 / s];
  }
  if (xx > yy && xx > zz) {
    const s = 2 * Math.sqrt(1 + xx - yy - zz);
    return [0.25 * s, yx / s, (zx + xz) / s, (yz - zy) / s];
  }
  if (yy > zz) {
    const s = 2 * Math.sqrt(1 + yy - xx - zz);
    return [yx / s, 0.25 * s, (zy + yz) / s, (zx - xz) / s];
  }
  const s = 2 * Math.sqrt(1 + zz - xx - yy);
  return [(zx + xz) / s, (zy + yz) / s, 0.25 * s, (0 - yx) / s];
}

function canaisDe(k: ChaveCamera): Float64Array {
  const c = new Float64Array(CANAIS);
  c.set(k.pos, C.pos);
  c.set(k.quat ?? olhar(k.pos, k.alvo ?? [k.pos[0], k.pos[1], k.pos[2] - 1]), C.quat);
  c[C.fov] = k.fov;
  c[C.desvio] = k.desvio?.[0] ?? 0;
  c[C.desvio + 1] = k.desvio?.[1] ?? 0;
  c[C.frente] = k.luz.frente;
  c[C.fundo] = k.luz.fundo;
  c[C.extra] = k.luz.extra;
  c[C.z] = k.luz.z;
  c[C.cabe] = k.cabe ?? 0;
  c[C.alto] = k.alto ?? 0;
  return c;
}

export interface TrechoCena {
  id: CenaId;
  /** rolagem em px onde p = 0 e onde p = 1 */
  ini: number;
  fim: number;
}

interface Corrente {
  s: Float64Array;
  v: Float64Array[];
  m: Float64Array[];
}

export interface Caminho {
  /** escreve os canais da câmera para a rolagem `s` em `sai` (sem criar objetos) */
  avalia(s: number, sai: Float64Array): void;
}

/** Inclinações monótonas de Fritsch-Carlson: zero nos topos e nos trechos parados. */
function inclinacoes(s: Float64Array, v: Float64Array[]): Float64Array[] {
  const n = s.length;
  const m = v.map(() => new Float64Array(CANAIS));
  for (let c = 0; c < CANAIS; c++) {
    for (let i = 1; i < n - 1; i++) {
      const h0 = s[i] - s[i - 1];
      const h1 = s[i + 1] - s[i];
      const d0 = (v[i][c] - v[i - 1][c]) / h0;
      const d1 = (v[i + 1][c] - v[i][c]) / h1;
      if (d0 * d1 <= 0) continue;
      const w0 = 2 * h1 + h0;
      const w1 = h1 + 2 * h0;
      m[i][c] = (w0 + w1) / (w0 / d0 + w1 / d1);
    }
  }
  return m;
}

/**
 * Seções 3D vizinhas formam uma corrente contínua; onde há seção opaca no meio a corrente quebra,
 * porque ninguém vê a câmera atravessar o salão por baixo dela.
 */
export function montaCaminho(cameras: CamerasJson, formato: Formato, trechos: TrechoCena[], alturaTela: number): Caminho {
  const correntes: Corrente[] = [];
  let s: number[] = [];
  let v: Float64Array[] = [];
  let fimAnterior = -Infinity;
  const fecha = () => {
    if (!s.length) return;
    const sa = Float64Array.from(s);
    correntes.push({ s: sa, v, m: inclinacoes(sa, v) });
    s = [];
    v = [];
  };
  for (const t of trechos) {
    const chaves = cameras[t.id]?.[formato];
    if (!chaves?.length) continue;
    if (t.ini - fimAnterior > alturaTela * 1.5) fecha();
    fimAnterior = t.fim;
    for (const k of chaves) {
      const c = canaisDe(k);
      const ant = v[v.length - 1];
      if (ant) {
        let p = 0;
        for (let i = 3; i < 7; i++) p += ant[i] * c[i];
        if (p < 0) for (let i = 3; i < 7; i++) c[i] = -c[i];
      }
      const pos = t.ini + k.p * (t.fim - t.ini);
      s.push(s.length ? Math.max(pos, s[s.length - 1] + 1) : pos);
      v.push(c);
    }
  }
  fecha();

  return {
    avalia(y, sai) {
      if (!correntes.length) return;
      let cor = correntes[0];
      for (const c of correntes) if (y >= c.s[0] - alturaTela * 1.5) cor = c;
      const n = cor.s.length;
      let i = 0;
      while (i < n - 2 && y > cor.s[i + 1]) i++;
      if (n === 1 || y <= cor.s[0]) {
        sai.set(cor.v[0]);
      } else if (y >= cor.s[n - 1]) {
        sai.set(cor.v[n - 1]);
      } else {
        const h = cor.s[i + 1] - cor.s[i];
        const t = (y - cor.s[i]) / h;
        const t2 = t * t;
        const t3 = t2 * t;
        const a = 2 * t3 - 3 * t2 + 1;
        const b = (t3 - 2 * t2 + t) * h;
        const d = (t3 - t2) * h;
        const v0 = cor.v[i];
        const v1 = cor.v[i + 1];
        const m0 = cor.m[i];
        const m1 = cor.m[i + 1];
        for (let c = 0; c < CANAIS; c++) sai[c] = a * v0[c] + b * m0[c] + (1 - a) * v1[c] + d * m1[c];
      }
      const q = Math.hypot(sai[3], sai[4], sai[5], sai[6]) || 1;
      for (let c = 3; c < 7; c++) sai[c] /= q;
    },
  };
}

/**
 * Põe os canais na câmera. Enquadra como `object-fit: cover` da imagem de referência: tela mais larga
 * mantém o campo horizontal, mais estreita mantém o vertical; `cabe` garante a meia largura mínima
 * e `alto` a fração da altura de referência que uma tela muito larga não pode cortar.
 */
export function aplicaCamera(cam: PerspectiveCamera, v: Float64Array, w: number, h: number, formato: Formato) {
  const a = w / h;
  const ref = REF[formato];
  let tv = Math.tan((v[C.fov] / 2) * RAD);
  if (a > ref) tv *= Math.max(ref / a, v[C.alto]);
  if (v[C.cabe] > 0) tv = Math.max(tv, v[C.cabe] / a);
  cam.position.set(v[0], v[1], v[2]);
  cam.quaternion.set(v[3], v[4], v[5], v[6]);
  const e = cam.projectionMatrix.elements;
  const n = cam.near;
  const f = cam.far;
  e.fill(0);
  e[0] = 1 / (tv * a);
  e[5] = 1 / tv;
  e[8] = -v[C.desvio];
  e[9] = -v[C.desvio + 1];
  e[10] = -(f + n) / (f - n);
  e[11] = -1;
  e[14] = (-2 * f * n) / (f - n);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.fov = (2 * Math.atan(tv)) / RAD;
  cam.aspect = a;
  cam.updateMatrixWorld(true);
}

export interface LugarLogo {
  x: number;
  y: number;
  s: number;
}

/** Onde cai o sistema de 1024 px do avatar na tela quando a câmera está em C2 (canto 0,0 e escala). */
export function lugarDoLogo(
  cam: PerspectiveCamera,
  w: number,
  h: number,
  focal: number,
  centro: readonly [number, number],
  sai: LugarLogo,
) {
  const e = cam.projectionMatrix.elements;
  sai.s = ((e[0] / focal) * w) / 2;
  sai.x = ((1 - e[8] - (e[0] * centro[0]) / focal) * w) / 2;
  sai.y = ((1 + e[9] - (e[5] * centro[1]) / focal) * h) / 2;
}
