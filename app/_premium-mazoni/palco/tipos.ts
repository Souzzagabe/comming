/**
 * Tipos do palco 3D do Studio Mazoni. Nada daqui vai para o JavaScript da página:
 * são só contratos entre o palco (F), o corte (B) e a página (C).
 */
import type * as THREE from "three";

export type Nivel = "alto" | "baixo";
export type V2 = [number, number];
export type V3 = [number, number, number];
export type V4 = [number, number, number, number];

/** O que o palco entrega para cada peça 3D. Todas usam o MESMO renderer. */
export interface PecaContexto {
  renderer: THREE.WebGLRenderer;
  nivel: Nivel;
  /** reflexo do salão já filtrado (PMREM); null enquanto não estiver pronto */
  env: THREE.Texture | null;
  /** pasta dos arquivos 3D: '/modelos/mazoni/3d/' */
  base: string;
  /**
   * Espere entre fatias de trabalho pesado (cada uma com até uns 8 ms): resolve depois de um quadro desenhado e
   * só com a página quieta, ou já com a seção perto. Assim a montagem nunca cai no meio de uma rolagem.
   */
  folga?(): Promise<void>;
}

/** Peça 3D que o palco desenha em tela cheia no lugar do salão. */
export interface Peca {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  resize(w: number, h: number): void;
  /** tempo e dt em segundos; p = progresso da seção (0..1) */
  update(tempo: number, dt: number, p: number): void;
  ativa?(ligada: boolean): void;
  dispose(): void;
}

export type Pente = 3 | 2 | 1 | 0;

export interface CorteEstado {
  cortado: number;
  pente: Pente;
  pronto: boolean;
  demo: boolean;
}

/** Controle da cena "Passe a máquina" (a página recebe por evento `mz:corte`). */
export interface CorteControle {
  /** ouve o ponteiro no elemento; devolve a função que desliga */
  liga(el: HTMLElement): () => void;
  pente(p: Pente): void;
  /** raspa o Z e a navalha */
  desenho(): void;
  recomeca(): void;
  som(ligado: boolean): void;
  onMuda(cb: (e: CorteEstado) => void): () => void;
}

/** Navalha da parte B: ~0,30 m aberta, origem no pino, deitada no plano XZ, cabo para +x. */
export interface Navalha {
  grupo: THREE.Group;
  /** 0 fechada, 1 pose do logo */
  abre(p: number): void;
  /** luz correndo na lâmina (0..1) */
  brilho(p: number): void;
  dispose(): void;
}

/* ─── Cenas e câmeras ─── */

/** Cenas com 3D, na ordem da página. */
export type CenaId = "abertura" | "z" | "navalha" | "maquina" | "sinuca";
/** d = 16:9, m = 780:1688 (largura/altura < 0,8) */
export type Formato = "d" | "m";

/** Intensidade de cada grupo da luz assada, mais o modo Z (0 normal; 0,5 pedaços acesos; 1 só o Z e os pedaços). */
export interface LuzCena {
  frente: number;
  fundo: number;
  extra: number;
  z: number;
}

/** Um ponto do caminho da câmera. `alvo` ou `quat` (x, y, z, w). */
export interface ChaveCamera {
  /** progresso da seção; pode passar de 0..1 para entrar e sair em movimento */
  p: number;
  pos: V3;
  alvo?: V3;
  quat?: V4;
  /** ângulo vertical em graus no aspecto de referência do formato */
  fov: number;
  /** deslocamento de lente em NDC: [0.2, 0] empurra a imagem para a direita */
  desvio?: V2;
  luz: LuzCena;
  /** meia largura mínima do quadro (tangente): garante que o logo caiba em qualquer tela */
  cabe?: number;
  /** fração da altura 16:9 que sempre aparece, mesmo em tela muito larga (0 = corta como `cover`) */
  alto?: number;
}

export type CamerasJson = Partial<Record<CenaId, Record<Formato, ChaveCamera[]>>>;

/* ─── cena.json (geometria da luz) ─── */

export type GrupoLuz = "frente" | "fundo" | "extra";

export interface TuboJson {
  a: V3;
  b: V3;
  grupo: GrupoLuz;
}

export interface PedacoJson {
  id: string;
  pontos: V3[];
}

export interface CenaJson {
  sala: {
    x: V2;
    y: V2;
    z: V2;
    viga: { z: number; espessura: number; baixo: number };
    paredeVerdeX: number;
    planoTubos: number;
  };
  tubos: {
    raio: number;
    esquerda: TuboJson[];
    direita: TuboJson[];
    travessa: TuboJson;
    espelho: TuboJson;
    sinuca: TuboJson;
  };
  z: {
    indicesEsquerda: number[];
    pedacos: PedacoJson[];
    camera: { pos: V3; quat: V4; focalPx: number; centroPx: V2; larguraZGraus: number };
  };
}

/** `/modelos/mazoni/3d/luz.json` (parte A) */
export interface LuzJson {
  escala: V3;
  atlas: { nome: string; meshes: string[] }[];
  /** tamanho de cada textura que repete, em metros */
  texturas?: Record<string, V2>;
}

/** Medidas do palco, em `window.__mzPalco`. */
export interface MedidasPalco {
  cena: string;
  p: number;
  quadros: number;
  dpr: number;
  chamadas: number;
  triangulos: number;
  reflexo: number;
  pronto: boolean;
  /** montagem da máquina: em que pé está, quanto durou (ms) e quantos quadros esperou a rolagem parar */
  corte: "longe" | "vindo" | "pronto" | "falhou";
  corteMs: number;
  corteEsperas: number;
}

declare global {
  interface Window {
    __mzCorte?: CorteControle;
    __mzPalco?: MedidasPalco;
    /** gravação do vídeo: trava a densidade de pixels e desliga a queda automática */
    __mzDensidade?: number;
  }
}
