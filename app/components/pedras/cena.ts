import {
  BufferGeometry,
  DirectionalLight,
  Mesh,
  type MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShadowMaterial,
  type Texture,
  Vector3,
} from "three";
import { lapidar, malha, OURO, sorteio } from "./geometria";

/** Peças comuns às três cenas de pedra (topo, "GS." e Serviços). Unidade de medida: 1 = 1 px. */
export type Oficina = {
  mat: MeshStandardMaterial;
  sombra: ShadowMaterial;
  /** celular: mapa de sombra menor */
  leve: boolean;
  plano: PlaneGeometry;
  lasca: BufferGeometry;
  /** devolve o controle ao navegador entre as peças pesadas */
  pausa: () => Promise<void>;
};

export type Ponteiro = { x: number; y: number; vx: number; vy: number; dentro: boolean };

export interface Cena {
  raiz: Scene;
  luz: DirectionalLight;
  medir(w: number, h: number): void;
  passo(dt: number, t: number, mouse: Ponteiro): void;
  /** há algo para pegar neste ponto? (coordenadas em px dentro da área) */
  alvo(x: number, y: number, folga: number): boolean;
  pegar(x: number, y: number, folga: number): boolean;
  levar(x: number, y: number): void;
  /** toque = soltou sem arrastar; cancelado = o navegador assumiu o gesto para rolar a página */
  largar(vx: number, vy: number, toque: boolean, cancelado: boolean): void;
  rolagem(delta: number, saida: number): void;
}

export const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const macio = (a: number, b: number, x: number) => {
  const f = limitar((x - a) / (b - a), 0, 1);
  return f * f * (3 - 2 * f);
};

export function montarOficina(mat: MeshStandardMaterial, pausa: () => Promise<void>, leve: boolean): Oficina {
  return {
    mat,
    sombra: new ShadowMaterial({ color: "#2b1700", opacity: 0.38 }),
    leve,
    plano: new PlaneGeometry(1, 1),
    lasca: malha(lapidar(77, [1, 0.7, 0.4], 9), OURO, OURO, 0.12, 2).g,
    pausa,
  };
}

/** direção do sol antes de seguir o mouse */
const SOL = new Vector3(-0.55, 0.85, 1);
const LONGE = 3000;
export function novaCena(ambiente: Texture, leve: boolean) {
  const raiz = new Scene();
  raiz.environment = ambiente;
  const luz = new DirectionalLight("#fff3d0", 2.4);
  luz.castShadow = true;
  luz.shadow.mapSize.setScalar(leve ? 1536 : 2048);
  luz.shadow.radius = leve ? 2 : 3;
  luz.shadow.normalBias = 3;
  luz.shadow.bias = -0.0003;
  apontar(luz, SOL);
  raiz.add(luz);
  return { raiz, luz };
}
export function apontar(luz: DirectionalLight, para: Vector3) {
  luz.position.copy(para).setLength(LONGE);
}
/** o mapa de sombra cobre a área visível, com folga para o que voa */
export function enquadrarSombra(luz: DirectionalLight, w: number, h: number) {
  const x = w / 2 + 120;
  const y = h / 2 + 120;
  Object.assign(luz.shadow.camera, { left: -x, right: x, top: y, bottom: -y, near: 200, far: LONGE * 2 });
  luz.shadow.camera.updateProjectionMatrix();
}

const DUR_VOO = 0.62;
/** Um pedaço que voa solto e depois encontra o caminho de volta. */
export class Caco {
  off = new Vector3();
  vel = new Vector3();
  giro = new Vector3();
  gv = new Vector3();
  constructor(
    public peca: Mesh,
    public casa: Vector3,
  ) {}
  soltar(v: Vector3, r: () => number, rotacao: number) {
    this.off.set(0, 0, 0);
    this.giro.set(0, 0, 0);
    this.vel.copy(v);
    this.gv.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(rotacao);
  }
  /** t em segundos desde a quebra; devolve quanto do desvio ainda vale (0 = já encaixou) */
  voar(dt: number, t: number, peso: number) {
    const freio = Math.exp(-dt * 1.7);
    this.vel.multiplyScalar(freio);
    this.gv.multiplyScalar(freio);
    this.vel.y -= peso * dt;
    this.off.addScaledVector(this.vel, dt);
    this.giro.addScaledVector(this.gv, dt);
    return 1 - macio(DUR_VOO, FIM_VOO, t);
  }
}
export const FIM_VOO = 1.75;

const eixo = new Vector3();
export function doGiro(q: Quaternion, giro: Vector3, k: number) {
  const a = giro.length() * k;
  if (a < 1e-5) return q.identity();
  return q.setFromAxisAngle(eixo.copy(giro).normalize(), a);
}

/** Lasquinhas de ouro: um punhado fixo de peças reaproveitadas a cada quebra. */
export class Lascas {
  private itens: { m: Mesh; v: Vector3; g: Vector3; vida: number; e: number }[] = [];
  private vez = 0;
  private r = sorteio(9);
  constructor(raiz: Scene, of: Oficina, quantas: number) {
    for (let i = 0; i < quantas; i++) {
      const m = new Mesh(of.lasca, of.mat);
      m.castShadow = true;
      m.visible = false;
      raiz.add(m);
      this.itens.push({ m, v: new Vector3(), g: new Vector3(), vida: 0, e: 1 });
    }
  }
  estourar(p: Vector3, quantas: number, forca: number, tamanho: number) {
    const r = this.r;
    for (let i = 0; i < quantas; i++) {
      const o = this.itens[this.vez++ % this.itens.length];
      const a = r() * 6.28;
      const f = forca * (0.45 + r() * 0.9);
      o.m.position.copy(p);
      o.v.set(Math.cos(a) * f, Math.sin(a) * f + forca * 0.35, r() * f * 0.6);
      o.g.set(r() * 14 - 7, r() * 14 - 7, r() * 14 - 7);
      o.vida = 0.8 + r() * 0.5;
      o.e = tamanho * (0.5 + r());
      o.m.visible = true;
    }
  }
  passo(dt: number) {
    for (const o of this.itens) {
      if (o.vida <= 0) continue;
      o.vida -= dt;
      if (o.vida <= 0) {
        o.m.visible = false;
        continue;
      }
      o.v.y -= 900 * dt;
      o.m.position.addScaledVector(o.v, dt);
      o.m.rotation.x += o.g.x * dt;
      o.m.rotation.y += o.g.y * dt;
      o.m.rotation.z += o.g.z * dt;
      o.m.scale.setScalar(o.e * Math.min(1, o.vida * 3));
    }
  }
}
