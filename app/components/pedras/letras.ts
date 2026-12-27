/** "GS." em pedaços de ouro: caem, se encaixam conforme a rolagem, giram com o arraste e explodem ao toque. */
import { type DirectionalLight, Group, Mesh, Quaternion, type Scene, type Texture, Vector3 } from "three";
import { cortar, lapidar, malha, OURO, type P, PRETO, prisma, type Solido, sorteio } from "./geometria";
import { Caco, type Cena, doGiro, enquadrarSombra, FIM_VOO, Lascas, limitar, macio, novaCena, type Oficina, type Ponteiro } from "./cena";

const G: [number, number][] = [[0.62, 0.4], [0.28, 0.77], [-0.28, 0.77], [-0.62, 0.4], [-0.62, -0.4], [-0.28, -0.77], [0.28, -0.77], [0.62, -0.42], [0.62, -0.02], [0.1, -0.02]];
const S: [number, number][] = [[0.58, 0.46], [0.28, 0.77], [-0.26, 0.77], [-0.58, 0.5], [-0.58, 0.27], [-0.26, 0], [0.28, 0], [0.58, -0.27], [0.58, -0.5], [0.26, -0.77], [-0.28, -0.77], [-0.58, -0.46]];
const LARGURA = 3.95;
const MEIA = 0.21;
const FUNDO = 0.27;
const QUINA = 0.1;

const uni = (x: number, y: number): [number, number] => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

/** Traço grosso com quinas chanfradas; cada trecho é convexo e encaixa no vizinho em meia-esquadria. */
function traco(pts: [number, number][], ox: number, r: () => number): Solido[] {
  const saida: Solido[] = [];
  const p = pts.map(([x, y]): [number, number] => [x + ox, y]);
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]];
    const d = uni(b[0] - a[0], b[1] - a[1]);
    const l: [number, number] = [-d[1], d[0]];
    const antes = i > 0 ? uni(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : null;
    const depois = i < p.length - 2 ? uni(p[i + 2][0] - b[0], p[i + 2][1] - b[1]) : null;
    const e = 0.5;
    const canto = (q: [number, number], s: number, m: number): [number, number] => [q[0] + d[0] * e * s + l[0] * MEIA * m, q[1] + d[1] * e * s + l[1] * MEIA * m];
    let s: Solido | null = prisma([canto(a, -1, -1), canto(b, 1, -1), canto(b, 1, 1), canto(a, -1, 1)], FUNDO);
    const pontas: [[number, number], [number, number] | null, number][] = [[a, antes, -1], [b, depois, 1]];
    for (const [q, outro, lado] of pontas) {
      const m = outro ? uni(d[0] + outro[0], d[1] + outro[1]) : d;
      const n: P = [m[0] * lado, m[1] * lado, 0];
      s = s && cortar(s, n, n[0] * q[0] + n[1] * q[1], !!outro);
      if (!outro) for (const z of [1, -1]) s = s && chanfrar(s, [d[0] * lado, d[1] * lado], z, q, 0);
    }
    for (const m of [1, -1]) for (const z of [1, -1]) s = s && chanfrar(s, [l[0] * m, l[1] * m], z, a, MEIA);
    if (!s) continue;
    // trechos longos racham em dois ou três
    const comp = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cortes = comp > 0.7 ? [0.36, 0.68] : comp > 0.42 ? [0.5] : [];
    let resto: Solido | null = s;
    for (const t of cortes) {
      if (!resto) break;
      const c = [a[0] + d[0] * comp * t, a[1] + d[1] * comp * t];
      const k = (r() - 0.5) * 1.3;
      const [x, y] = uni(d[0] + l[0] * k, d[1] + l[1] * k);
      const z = (r() - 0.5) * 0.5;
      const h = Math.hypot(x, y, z);
      const n: P = [x / h, y / h, z / h];
      const pos = n[0] * c[0] + n[1] * c[1];
      const um = cortar(resto, n, pos, true);
      const outra: Solido | null = cortar(resto, [-n[0], -n[1], -n[2]], -pos, true);
      if (um) saida.push(um);
      resto = outra;
    }
    if (resto) saida.push(resto);
  }
  return saida;
}
function chanfrar(s: Solido, lado: [number, number], z: number, q: [number, number], dist: number) {
  const h = Math.SQRT1_2;
  const n: P = [lado[0] * h, lado[1] * h, z * h];
  return cortar(s, n, n[0] * (q[0] + lado[0] * dist) + n[1] * (q[1] + lado[1] * dist) + FUNDO * h - QUINA * h);
}

const quica = (k: number) => {
  // cai, bate, dá dois quiques curtos e para
  if (k < 0.5) return 4 * k * k;
  if (k < 0.8) return 1 - 0.09 * (1 - ((k - 0.65) / 0.15) ** 2);
  return 1 - 0.022 * (1 - ((k - 0.9) / 0.1) ** 2);
};

// o giro para nos lados antes de a palavra ficar de costas ("SG"): livre até SOLTO e, daí em
// diante, cada vez mais pesado; com o arraste no máximo (ESTICA) para em 44 graus, onde o G e o
// S ainda se leem bem. Valores em radianos
const SOLTO = 0.52;
const TETO = 0.86;
const ESTICA = 1.5;
const TOMBO = 0.7;
const elastico = (a: number) => {
  const m = Math.abs(a);
  if (m <= SOLTO) return a;
  const u = (m - SOLTO) / (TETO - SOLTO);
  return Math.sign(a) * (SOLTO + ((TETO - SOLTO) * u) / (1 + u));
};

type Peca = Caco & { de: Vector3; gira: Vector3; ordem: number; k: number; empurra: Vector3 };
const DQ = new Quaternion();
const DR = new Quaternion();
const TMP = new Vector3();

export async function criarLetras(of: Oficina, ambiente: Texture, livre: () => number): Promise<Cena> {
  const { raiz, luz } = novaCena(ambiente, of.leve);
  const r = sorteio(20);
  const solidos: [Solido, boolean][] = [];
  traco(G, -0.96, r).forEach((s) => solidos.push([s, true]));
  await of.pausa();
  traco(S, 0.74, r).forEach((s) => solidos.push([s, true]));
  await of.pausa();
  const ponto = lapidar(5, [0.27, 0.25, 0.25], 16).map((f) => ({ ...f, v: f.v.map(([x, y, z]): P => [x + 1.86, y - 0.74, z]) }));
  solidos.push([ponto, false]);
  const grupo = new Group();
  raiz.add(grupo);
  const pecas: Peca[] = [];
  let i = 0;
  for (const [s, ouro] of solidos) {
    const m = malha(s, OURO, PRETO, 0.022, 3);
    // cada barra assentada com um tiquinho de inclinação: as faces não acendem todas juntas
    const nor = m.g.attributes.normal;
    const [ix, iy] = [(r() - 0.5) * 0.2, (r() - 0.5) * 0.2];
    for (let k = 0; k < nor.count; k++) {
      TMP.fromBufferAttribute(nor, k);
      TMP.x += ix;
      TMP.y += iy;
      TMP.normalize();
      nor.setXYZ(k, TMP.x, TMP.y, TMP.z);
    }
    const peca = new Mesh(m.g, of.mat);
    peca.castShadow = peca.receiveShadow = true;
    grupo.add(peca);
    const c = new Caco(peca, new Vector3(...m.centro)) as Peca;
    c.de = new Vector3((r() - 0.5) * 1.6, 3.2 + r() * 1.6, (r() - 0.5) * 2);
    c.gira = new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(9);
    // monta de baixo para cima; o ponto final cai por último
    c.ordem = ouro ? limitar((m.centro[1] + 0.9) / 1.8, 0, 1) * 0.6 + r() * 0.2 : 0.92;
    c.k = 0;
    c.empurra = new Vector3();
    pecas.push(c);
    if (++i % 6 === 0) await of.pausa();
  }
  return new Letras(raiz, luz, grupo, pecas, new Lascas(raiz, of, 14), r, livre);
}

class Letras implements Cena {
  private W = 1;
  private H = 1;
  private s = 100;
  private monta = 0;
  private ry = 0;
  private rx = 0;
  private vy = 0;
  private vx = 0;
  private segura = false;
  private ult = [0, 0];
  private dedo = [0, 0];
  private voo = -1;
  constructor(
    public raiz: Scene,
    public luz: DirectionalLight,
    private grupo: Group,
    private pecas: Peca[],
    private lascas: Lascas,
    private r: () => number,
    private livre: () => number,
  ) {}
  medir(w: number, h: number) {
    this.W = w;
    this.H = h;
    enquadrarSombra(this.luz, w, h);
    // a palavra mora no espaço livre abaixo dos parágrafos
    const vao = this.livre();
    this.s = Math.min((w * 0.88) / LARGURA, vao * 0.39, 190);
    this.grupo.position.set(-0.17 * this.s, vao / 2 - h / 2, 0);
    this.grupo.scale.setScalar(this.s);
  }
  private perto(x: number, y: number) {
    const gx = (x - this.W / 2 - this.grupo.position.x) / this.s;
    const gy = (this.H / 2 - y - this.grupo.position.y) / this.s;
    return [gx, gy];
  }
  alvo(x: number, y: number, folga: number) {
    const [gx, gy] = this.perto(x, y);
    const f = folga / this.s;
    return this.monta > 0.5 && Math.abs(gx) < 1.95 + f && Math.abs(gy) < 1.05 + f;
  }
  pegar(x: number, y: number, folga: number) {
    if (!this.alvo(x, y, folga)) return false;
    this.segura = true;
    this.ult = [x, y];
    this.dedo = [x, y];
    return true;
  }
  levar(x: number, y: number) {
    this.vy = (x - this.ult[0]) * 0.55;
    this.vx = (y - this.ult[1]) * 0.35;
    this.ry = limitar(this.ry + (x - this.ult[0]) * 0.011, -ESTICA, ESTICA);
    this.rx = limitar(this.rx + (y - this.ult[1]) * 0.007, -TOMBO, TOMBO);
    this.ult = [x, y];
  }
  largar(_vx: number, _vy: number, toque: boolean, cancelado: boolean) {
    this.segura = false;
    if (cancelado || !toque || this.voo >= 0) return;
    this.vx = this.vy = 0;
    this.voo = 0;
    const [gx, gy] = this.perto(this.dedo[0], this.dedo[1]);
    for (const c of this.pecas) {
      TMP.set(c.casa.x - gx, c.casa.y - gy, (this.r() - 0.2) * 0.9);
      const d = TMP.length();
      TMP.multiplyScalar((1.3 + 3.4 / (0.6 + d)) / d);
      c.soltar(TMP, this.r, 10);
    }
    TMP.set(this.dedo[0] - this.W / 2, this.H / 2 - this.dedo[1], 30);
    this.lascas.estourar(TMP, 12, 330, this.s * 0.05);
  }
  rolagem(delta: number, saida: number) {
    this.monta = saida;
    this.vy += limitar(delta, -60, 60) * 0.012;
  }
  passo(dt: number, t: number, mouse: Ponteiro) {
    const mx = mouse.dentro ? mouse.x / this.W - 0.5 : 0;
    const my = mouse.dentro ? mouse.y / this.H - 0.5 : 0;
    if (!this.segura) {
      this.ry = limitar(this.ry + this.vy * dt, -ESTICA, ESTICA);
      this.rx = limitar(this.rx + this.vx * dt, -TOMBO, TOMBO);
      // chegou no fim do curso: o embalo acaba e a palavra volta
      if (Math.abs(this.ry) === ESTICA) this.vy = 0;
      if (Math.abs(this.rx) === TOMBO) this.vx = 0;
      this.vy *= Math.exp(-dt * 1.6);
      this.vx *= Math.exp(-dt * 2.4);
      // volta de frente
      const volta = Math.sin(t * 0.5) * 0.2 + mx * 0.6;
      const puxa = (1 - Math.exp(-dt * 2.2)) * (1 - Math.min(1, Math.abs(this.vy) / 2.4));
      this.ry += (volta - this.ry) * puxa;
      this.rx += (0.07 + Math.cos(t * 0.42) * 0.05 + my * 0.4 - this.rx) * puxa;
    }
    this.grupo.rotation.set(this.rx, elastico(this.ry), 0);
    const [gx, gy] = mouse.dentro && !this.segura ? this.perto(mouse.x, mouse.y) : [99, 99];
    if (this.voo >= 0) {
      this.voo += dt;
      if (this.voo > FIM_VOO) this.voo = -1;
    }
    for (const c of this.pecas) {
      const vai = this.monta > c.ordem * 0.86 + 0.06 ? 1 : 0;
      c.k = limitar(c.k + (vai ? dt / 1.05 : -dt / 0.5), 0, 1);
      const chega = quica(c.k);
      c.peca.visible = c.k > 0.001;
      const k = this.voo >= 0 ? c.voar(dt, this.voo, 1.2) : 0;
      // perto do mouse os pedaços se levantam, como peças soltas
      const dx = c.casa.x - gx;
      const dy = c.casa.y - gy;
      const d = Math.hypot(dx, dy);
      const f = macio(0.75, 0, d) * 0.2;
      TMP.set((dx / d) * f * 0.35, (dy / d) * f * 0.35, f);
      c.empurra.lerp(TMP, 1 - Math.exp(-dt * 7));
      const falta = 1 - chega;
      c.peca.position.copy(c.casa).addScaledVector(c.de, falta).addScaledVector(c.off, k).add(c.empurra);
      doGiro(DQ, c.gira, 1 - macio(0, 0.62, c.k));
      c.peca.quaternion.copy(DQ).multiply(doGiro(DR, c.giro, k));
    }
    this.lascas.passo(dt);
  }
}
