/**
 * Pedras soltas (topo e Serviços): flutuam, se empurram, podem ser agarradas, arremessadas e
 * quebradas, e sempre voltam para o lugar.
 */
import { Euler, type DirectionalLight, Mesh, Quaternion, type Scene, type Texture, Vector3 } from "three";
import { type Cor, lapidar, malha, OURO, OURO_FUNDO, partir, type P, PRETO, sorteio } from "./geometria";
import { Caco, type Cena, doGiro, enquadrarSombra, FIM_VOO, Lascas, limitar, macio, novaCena, type Oficina, type Ponteiro } from "./cena";

/** x, y e d (diâmetro) na medida que `lugar` devolver; giro em radianos. */
export type Casa = { x: number; y: number; d: number; forma: P; ouro?: boolean; giro: P; z?: number };
export type Area = { cx: number; cy: number; ux: number; uy: number; ud: number; esq: number; dir: number; topo: number; base: number };

class Pedra {
  p = new Vector3();
  v = new Vector3();
  w = new Vector3();
  casa = new Vector3();
  q = new Quaternion();
  r = 1;
  mola = 1;
  quebra = -1;
  pulso = 0;
  solta = false;
  constructor(
    public corpo: Mesh,
    public cacos: Caco[],
    public sorte: number,
    public ouro: boolean,
  ) {}
}

const VOLTA = new Vector3();
const TMP = new Vector3();
const DQ = new Quaternion();

export async function criarSoltas(
  of: Oficina,
  ambiente: Texture,
  semente: number,
  quantas: number,
  casas: () => Casa[],
  area: (w: number, h: number) => Area,
): Promise<Cena> {
  const { raiz, luz } = novaCena(ambiente, of.leve);
  const pedras: Pedra[] = [];
  const r = sorteio(semente);
  const modelo = casas();
  for (let i = 0; i < quantas; i++) {
    const c = modelo[i];
    const fora: Cor = c.ouro ? OURO : PRETO;
    const dentro: Cor = c.ouro ? PRETO : OURO_FUNDO;
    const solido = lapidar(semente * 31 + i * 7, c.forma, c.d > 90 || (c.d < 1 && c.d > 0.15) ? 28 : 18);
    const inteira = malha(solido, fora, dentro, 0.06, i);
    const corpo = new Mesh(inteira.g, of.mat);
    corpo.castShadow = true;
    const cacos = partir(solido, 8, semente + i, c.forma).map((s) => {
      const m = malha(s, fora, dentro, 0.035, i);
      const peca = new Mesh(m.g, of.mat);
      peca.castShadow = true;
      peca.visible = false;
      raiz.add(peca);
      return new Caco(peca, new Vector3(...m.centro).sub(new Vector3(...inteira.centro)));
    });
    raiz.add(corpo);
    const pedra = new Pedra(corpo, cacos, r(), !!c.ouro);
    pedra.q.setFromEuler(new Euler(...c.giro));
    pedras.push(pedra);
    await of.pausa();
  }
  // a "parede" amarela atrás das pedras: só recebe a sombra, a cor é a da página
  const parede = new Mesh(of.plano, of.sombra);
  parede.receiveShadow = true;
  parede.renderOrder = -1;
  raiz.add(parede);
  const lascas = new Lascas(raiz, of, 18);
  return new Soltas(raiz, luz, parede, pedras, lascas, casas, area, r);
}

class Soltas implements Cena {
  private W = 1;
  private H = 1;
  private a!: Area;
  private segura: Pedra | null = null;
  private mao = new Vector3();
  private pega = new Vector3();
  private saida = 0;
  private pronta = false;
  constructor(
    public raiz: Scene,
    public luz: DirectionalLight,
    private parede: Mesh,
    private pedras: Pedra[],
    private lascas: Lascas,
    private casas: () => Casa[],
    private area: (w: number, h: number) => Area,
    private r: () => number,
  ) {}

  private mundo(x: number, y: number, em: Vector3) {
    return em.set(x - this.W / 2, this.H / 2 - y, 0);
  }

  medir(w: number, h: number) {
    this.W = w;
    this.H = h;
    this.a = this.area(w, h);
    const { cx, cy, ux, uy, ud } = this.a;
    this.casas().forEach((c, i) => {
      const p = this.pedras[i];
      if (!p) return;
      this.mundo(cx + c.x * ux, cy + c.y * uy, p.casa);
      p.casa.z = (c.z ?? 0) * ud;
      p.r = (c.d * ud) / 2;
      if (!this.pronta) p.p.copy(p.casa);
    });
    this.pronta = true;
    enquadrarSombra(this.luz, w, h);
    this.parede.position.z = -1.08 * Math.max(...this.pedras.map((p) => p.r));
    this.parede.scale.set(w * 1.5, h * 1.5, 1);
  }

  private achar(x: number, y: number, folga: number) {
    this.mundo(x, y, TMP);
    let melhor: Pedra | null = null;
    let menor = 1e9;
    for (const p of this.pedras) {
      if (p.quebra >= 0) continue;
      const d = Math.hypot(p.p.x - TMP.x, p.p.y - TMP.y) - p.r * 0.9;
      if (d < folga && d < menor) {
        menor = d;
        melhor = p;
      }
    }
    return melhor;
  }
  alvo(x: number, y: number, folga: number) {
    return this.saida < 0.3 && !!this.achar(x, y, folga);
  }
  pegar(x: number, y: number, folga: number) {
    if (this.saida >= 0.3) return false;
    const p = this.achar(x, y, folga);
    if (!p) return false;
    this.segura = p;
    this.mundo(x, y, this.mao);
    this.pega.set(p.p.x - this.mao.x, p.p.y - this.mao.y, 0);
    p.pulso = Math.max(p.pulso, 0.5);
    return true;
  }
  levar(x: number, y: number) {
    this.mundo(x, y, this.mao);
  }
  largar(vx: number, vy: number, toque: boolean, cancelado: boolean) {
    const p = this.segura;
    this.segura = null;
    if (!p) return;
    if (toque) return this.quebrar(p, 1);
    const f = Math.min(1, 2600 / (Math.hypot(vx, vy) || 1));
    p.v.set(vx * f, -vy * f, 0);
    if (cancelado) p.v.set(vx * 0.5, -vy * 0.5 + 160, 0);
    p.w.set(-p.v.y, p.v.x, (this.r() - 0.5) * 500).multiplyScalar(-0.007);
    p.mola = cancelado ? 0.4 : 0.03;
    p.solta = !cancelado;
  }

  /** Demonstração sem palavras: uma pedra de ouro se abre sozinha, uma vez. */
  mostrar() {
    const p = this.pedras.find((o) => o.ouro && o.quebra < 0);
    if (p && !this.segura) this.quebrar(p, 0.8);
  }

  private quebrar(p: Pedra, forca: number) {
    if (p.quebra >= 0) return;
    p.quebra = 0;
    p.solta = false;
    p.corpo.visible = false;
    const passo = (260 + p.r * 4.2) * forca;
    for (const c of p.cacos) {
      TMP.copy(c.casa).applyQuaternion(p.q).normalize();
      TMP.x += (this.r() - 0.5) * 0.5;
      TMP.y += (this.r() - 0.5) * 0.5 + 0.12;
      TMP.multiplyScalar(passo * (0.6 + this.r() * 0.8)).addScaledVector(p.v, 0.35);
      c.soltar(TMP, this.r, 9);
      c.peca.visible = true;
    }
    p.v.multiplyScalar(0.2);
    this.lascas.estourar(p.p, 9, 300 * forca + p.r * 2, 2 + p.r * 0.07);
    this.onda(p, 520 * forca);
  }
  private onda(de: Pedra, forca: number) {
    for (const o of this.pedras) {
      if (o === de || o === this.segura) continue;
      TMP.subVectors(o.p, de.p).setZ(0);
      const d = TMP.length() || 1;
      const k = forca * Math.max(0, 1 - d / 460);
      if (!k) continue;
      o.v.addScaledVector(TMP, k / d);
      o.w.x -= (TMP.y / d) * k * 0.012;
      o.w.y += (TMP.x / d) * k * 0.012;
    }
  }

  rolagem(delta: number, saida: number) {
    this.saida = saida;
    const e = limitar(delta, -90, 90);
    for (const p of this.pedras) {
      p.v.y -= e * (2.2 + p.sorte * 3);
      p.w.x += e * 0.012 * (0.4 + p.sorte);
    }
  }

  passo(dt: number, t: number, mouse: Ponteiro) {
    const n = dt > 0.02 ? 2 : 1;
    for (let i = 0; i < n; i++) this.fisica(dt / n, t, mouse);
    this.lascas.passo(dt);
    for (const p of this.pedras) this.pintar(p, dt);
  }

  private fisica(dt: number, t: number, mouse: Ponteiro) {
    const { W, H, a, pedras } = this;
    const queda = macio(0.1, 0.85, this.saida);
    const mx = mouse.dentro ? mouse.x / W - 0.5 : 0;
    const my = mouse.dentro ? mouse.y / H - 0.5 : 0;
    for (const p of pedras) {
      const fundo = 0.4 + p.sorte * 0.6;
      if (p === this.segura) {
        TMP.set(this.mao.x + this.pega.x, this.mao.y + this.pega.y, 40).sub(p.p);
        p.v.lerp(TMP.multiplyScalar(20), 1 - Math.exp(-dt * 26));
        p.w.x += -p.v.y * dt * 0.03;
        p.w.y += p.v.x * dt * 0.03;
      } else {
        p.mola = Math.min(1, p.mola + dt / 1.5);
        VOLTA.set(
          p.casa.x + Math.sin(t * 0.6 + p.sorte * 9) * p.r * 0.07 - mx * 34 * fundo,
          p.casa.y + Math.cos(t * 0.75 + p.sorte * 17) * p.r * 0.11 + my * 26 * fundo - queda * H * (0.75 + p.sorte * 0.6),
          p.casa.z,
        ).sub(p.p);
        p.v.addScaledVector(VOLTA, 26 * p.mola * p.mola * dt);
        p.v.multiplyScalar(Math.exp(-dt * (0.9 + 2.9 * p.mola)));
        // o mouse passa a mão na pedra: ela roda junto
        if (mouse.dentro && !this.segura && p.quebra < 0) {
          const d = Math.hypot(p.p.x - (mouse.x - W / 2), p.p.y - (H / 2 - mouse.y));
          const k = Math.max(0, 1 - d / (p.r * 1.5));
          if (k) {
            p.w.y += mouse.vx * k * dt * 0.05;
            p.w.x += mouse.vy * k * dt * 0.05;
            p.v.x += mouse.vx * k * dt * 1.6;
            p.v.y -= mouse.vy * k * dt * 1.6;
          }
        }
      }
      p.p.addScaledVector(p.v, dt);
      // paredes: a pedra bate e volta (nunca invade a coluna do texto)
      if (queda < 0.02) {
        const esq = Math.min(p.casa.x, a.esq - W / 2 + p.r);
        const dir = Math.max(p.casa.x, a.dir - W / 2 - p.r);
        const alto = Math.max(p.casa.y, H / 2 - a.topo - p.r) + 12;
        const chao = Math.min(p.casa.y, H / 2 - a.base + p.r) - 12;
        const bate = (eixo: "x" | "y", lim: number, lado: number) => {
          if ((p.p[eixo] - lim) * lado <= 0) return;
          p.p[eixo] = lim;
          if (p.v[eixo] * lado > 0) {
            p.w.z += p.v[eixo === "x" ? "y" : "x"] * 0.004;
            this.bater(p, Math.abs(p.v[eixo]));
            p.v[eixo] *= -0.62;
          }
        };
        bate("x", esq, -1);
        bate("x", dir, 1);
        bate("y", alto, 1);
        bate("y", chao, -1);
      }
      const calma = Math.exp(-dt * (p === this.segura ? 5 : 1.1));
      p.w.multiplyScalar(calma);
      p.w.y += (0.16 + p.sorte * 0.2) * (1 - calma) * (p.sorte > 0.5 ? 1 : -1);
      p.w.x += (0.08 + queda * 2.4) * (1 - calma);
      p.w.clampLength(0, 16);
      TMP.copy(p.w);
      p.q.premultiply(doGiro(DQ, TMP, dt)).normalize();
      if (p.solta && p.v.lengthSq() < 9e4) p.solta = false;
    }
    if (queda > 0.02) return;
    for (let i = 0; i < pedras.length; i++)
      for (let j = i + 1; j < pedras.length; j++) {
        const A = pedras[i];
        const B = pedras[j];
        if (A.quebra >= 0 || B.quebra >= 0) continue;
        const dx = B.p.x - A.p.x;
        const dy = B.p.y - A.p.y;
        const d = Math.hypot(dx, dy) || 1;
        const junto = (A.r + B.r) * 0.84 - d;
        if (junto <= 0) continue;
        const nx = dx / d;
        const ny = dy / d;
        const ma = A === this.segura ? 1e6 : A.r * A.r;
        const mb = B === this.segura ? 1e6 : B.r * B.r;
        const fa = mb / (ma + mb);
        const fb = 1 - fa;
        A.p.x -= nx * junto * fa;
        A.p.y -= ny * junto * fa;
        B.p.x += nx * junto * fb;
        B.p.y += ny * junto * fb;
        const vn = (B.v.x - A.v.x) * nx + (B.v.y - A.v.y) * ny;
        if (vn >= 0) continue;
        const imp = -vn * 1.72;
        A.v.x -= nx * imp * fa;
        A.v.y -= ny * imp * fa;
        B.v.x += nx * imp * fb;
        B.v.y += ny * imp * fb;
        const giro = vn * 0.006;
        A.w.z += giro * (this.r() - 0.2);
        B.w.z -= giro * (this.r() - 0.2);
        B.w.x += giro * ny * 2;
        B.w.y -= giro * nx * 2;
        if ((A.solta || B.solta) && -vn > 950) this.quebrar(A.r < B.r ? A : B, 1.1);
        else if (-vn > 420) {
          TMP.set(A.p.x + nx * A.r, A.p.y + ny * A.r, 20);
          this.lascas.estourar(TMP, 3, 170, 2.4);
        }
      }
  }
  private bater(p: Pedra, v: number) {
    if (p.quebra >= 0) return;
    if (p.solta && v > 1500) this.quebrar(p, 1.1);
    else if (v > 600) this.lascas.estourar(p.p, 3, 180, 2.4);
  }

  private pintar(p: Pedra, dt: number) {
    p.pulso = Math.max(0, p.pulso - dt * 2.4);
    const e = p.r * (1 + Math.sin(p.pulso * 9) * p.pulso * 0.09);
    if (p.quebra >= 0) {
      p.quebra += dt;
      for (const c of p.cacos) {
        const k = c.voar(dt, p.quebra, 420);
        c.peca.position.copy(c.casa).multiplyScalar(e).applyQuaternion(p.q).add(p.p).addScaledVector(c.off, k);
        c.peca.quaternion.copy(p.q).premultiply(doGiro(DQ, c.giro, k));
        c.peca.scale.setScalar(e);
      }
      if (p.quebra >= FIM_VOO) {
        p.quebra = -1;
        p.pulso = 1;
        p.corpo.visible = true;
        for (const c of p.cacos) c.peca.visible = false;
        this.onda(p, 150);
        this.lascas.estourar(p.p, 3, 130, 2);
      }
    }
    p.corpo.position.copy(p.p);
    p.corpo.quaternion.copy(p.q);
    p.corpo.scale.setScalar(e);
  }
}
export type { Soltas };
