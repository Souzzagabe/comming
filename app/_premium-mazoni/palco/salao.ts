/** Carrega o salão assado (GLB + texturas fora dele) e monta os materiais leves do palco. */
import {
  Color,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  type Material,
  type WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { esvaziaMesa } from "./sinuca";
import { CAMADA_REFLEXO, criaPiso, type Piso } from "./piso";
import { FRAGMENTO_SALAO, VERTICE_SALAO, type Comuns } from "./sombreador";
import type { LuzJson, V2 } from "./tipos";

interface Acabamento {
  /** cor em sRGB; multiplica a textura quando existe */
  cor: string;
  rug?: number;
  f0?: number;
  metal?: number;
  emissao?: number;
  /** ajuste sobre a textura: multiplica a luz refletida e a saturação da cor */
  ganho?: number;
  satCor?: number;
  /** fio de luz nas quinas arredondadas */
  filete?: boolean;
  /** embaixo da calha da sinuca: reforça a luz assada no meio da mesa */
  mesa?: boolean;
  /** 0..1: amacia o desenho da textura (veio forte demais de perto) */
  macio?: number;
  /** quantos níveis de mipmap o desenho amaciado sobe (4 é o padrão) */
  nivel?: number;
  /** no celular usa a textura inteira (aparece de perto) */
  cheia?: boolean;
  /** força extra do LED refletido no couro envernizado */
  verniz?: number;
  /** saturação do reflexo: o cromado lê prata mesmo ao lado do tijolo */
  sat?: number;
  /**
   * textura que repete (o tamanho em metros vem do luz.json); `n` = força da normal, `nLeve` = normal também
   * no celular, `longe` = metros por pixel em que o relevo já sumiu (senão vira chuvisco)
   */
  tex?: { nome: string; n?: number; nLeve?: boolean; longe?: number };
  /** textura única (uv 0..1), caminho a partir da pasta 3d */
  unica?: string;
  cores?: boolean;
  /** some do reflexo do piso (pouco visível lá) */
  semReflexo?: boolean;
  /** ordem de desenho: o que tapa mais vem antes, para não pintar pixel à toa */
  ordem?: number;
}

const ACABAMENTOS: Record<string, Acabamento> = {
  tijolo: { cor: "#ffffff", satCor: 0.94, rug: 0.8, f0: 0.03, tex: { nome: "tijolo", n: 1, longe: 0.03 }, ordem: 5 },
  marmore: { cor: "#ffffff", rug: 0.52, f0: 0.04, tex: { nome: "marmore" }, ordem: 5 },
  teto: { cor: "#ffffff", ganho: 1.1, rug: 0.6, f0: 0.03, tex: { nome: "teto", n: 1 }, ordem: 7 },
  viga: { cor: "#1a1a1d", rug: 0.55, f0: 0.035, ordem: 4 },
  grama: { cor: "#ffffff", ganho: 1.1, satCor: 0.92, rug: 1, f0: 0, tex: { nome: "grama" }, ordem: 5, semReflexo: true },
  pinho: { cor: "#ffffff", satCor: 0.92, rug: 0.42, f0: 0.045, sat: 0.6, tex: { nome: "pinho", n: 0.6 }, ordem: 2 },
  couro: { cor: "#ffffff", ganho: 1.7, satCor: 0.3, rug: 0.36, f0: 0.055, sat: 0.35, verniz: 1.8, tex: { nome: "couro", n: 0.75, nLeve: true, longe: 0.0032 }, ordem: 1 },
  couro_liso: { cor: "#1d1d20", filete: true, rug: 0.56, f0: 0.06, sat: 0.4, verniz: 1.6, ordem: 2 },
  cromado: { cor: "#dfe3e8", rug: 0.12, f0: 0.9, metal: 1, sat: 0.28, ordem: 1 },
  plastico: { cor: "#232326", rug: 0.45, f0: 0.045, sat: 0.6, ordem: 2 },
  espelho: { cor: "#dfe7e6", rug: 0.14, f0: 0.88, metal: 1, ordem: 3 },
  pano: { cor: "#e2e5ea", ganho: 1.78, mesa: true, cheia: true, rug: 1, f0: 0, unica: "t-pano", ordem: 2, semReflexo: true },
  madeira_escura: { cor: "#f2e4dc", satCor: 0.85, macio: 0.55, mesa: true, rug: 0.38, f0: 0.045, tex: { nome: "madeira_escura" }, ordem: 2 },
  grafite_fundo: { cor: "#ffffff", ganho: 1.5, satCor: 0.85, rug: 0.9, f0: 0, unica: "../grafite/fundo", ordem: 5 },
  grafite_lado: { cor: "#ffffff", ganho: 1.5, satCor: 0.85, rug: 0.9, f0: 0, unica: "../grafite/lado", ordem: 5 },
  tela: { cor: "#ffffff", rug: 0.2, f0: 0.045, emissao: 0.75, unica: "t-tela", ordem: 3, semReflexo: true },
  geladeira: { cor: "#ffffff", ganho: 0.2, satCor: 0.8, macio: 1, nivel: 2.8, rug: 0.3, f0: 0.045, emissao: 0.55, unica: "t-geladeira", ordem: 3 },
  itens: { cor: "#ffffff", rug: 0.25, f0: 0.05, cores: true, mesa: true, ordem: 2, semReflexo: true },
  latao: { cor: "#c9a04a", rug: 0.25, f0: 0.8, metal: 1, ordem: 2 },
};

export interface Salao {
  grupo: Group;
  piso: Piso;
  /** meshes por nome de material, para a cena da navalha pegar bancada e itens */
  porMaterial: Map<string, Mesh[]>;
  /** a primeira cadeira fica fora do logo: só liga ou desliga, e sempre longe da vista */
  cadeiraFrente(sim: boolean): void;
  ancora(nome: string): Vector3 | null;
  dispose(): void;
}

/** devolve a vez ao navegador entre um trabalho grande e outro, para a rolagem não congelar */
export const respira = () => new Promise<void>((ok) => setTimeout(ok, 0));

type TipoTextura = "cor" | "normal" | "unica" | "luz";

export async function textura(url: string, tipo: TipoTextura, renderer: WebGLRenderer): Promise<Texture | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const img = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const t = new Texture(img);
    t.flipY = false;
    t.colorSpace = tipo === "cor" || tipo === "unica" ? SRGBColorSpace : NoColorSpace;
    if (tipo !== "luz") {
      if (tipo !== "unica") t.wrapS = t.wrapT = RepeatWrapping;
      t.minFilter = LinearMipmapLinearFilter;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    } else {
      /* luz assada: sem mipmap, para uma ilha não vazar na outra */
      t.generateMipmaps = false;
      t.minFilter = LinearFilter;
    }
    t.needsUpdate = true;
    return t;
  } catch {
    return null;
  }
}

/** materiais das cadeiras (e do que fica acima delas): no reflexo do piso entram por uma cópia que some com a altura, senão cortam o LED */
const REFLEXO_MACIO = new Set(["couro", "couro_liso", "pinho", "plastico", "viga", "cromado"]);

/** a primeira cadeira tem mesh próprio (ou um grupo com um mesh por material) */
export function ehDaCadeiraFrente(m: Object3D): boolean {
  for (let o: Object3D | null = m; o; o = o.parent) if (o.name.startsWith("cadeira_frente")) return true;
  return false;
}

export interface OpcoesSalao {
  base: string;
  comuns: Comuns;
  renderer: WebGLRenderer;
  /** texturas menores do celular */
  leve: boolean;
}

export async function carregaSalao({ base, comuns, renderer, leve }: OpcoesSalao): Promise<Salao> {
  const suf = leve ? "-m" : "";
  const [glb, luzJson] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}salao.glb`),
    fetch(`${base}luz.json`).then((r) => {
      if (!r.ok) throw new Error("sem luz.json");
      return r.json() as Promise<LuzJson>;
    }),
  ]);
  const raiz: Group = glb.scene;

  const texturas: Texture[] = [];
  const guarda = (t: Texture | null) => {
    if (t) texturas.push(t);
    return t;
  };
  const meshes: Mesh[] = [];
  raiz.updateMatrixWorld(true);
  raiz.traverse((o) => {
    if (o instanceof Mesh) meshes.push(o);
  });
  const nomeMaterial = (m: Mesh) => {
    if (typeof m.userData.material === "string") return m.userData.material as string;
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as Material;
    return mat.name;
  };

  /* pede tudo de uma vez */
  const usados = new Set(meshes.map(nomeMaterial));
  const mapas = new Map<string, Texture | null>();
  const luzes = new Map<string, Texture | null>();
  const pedidos: Promise<unknown>[] = [];
  const pede = (chave: string, arquivo: string, tipo: TipoTextura, cheia = false) =>
    pedidos.push(textura(`${base}${arquivo}${cheia ? "" : suf}.webp`, tipo, renderer).then((t) => mapas.set(chave, guarda(t))));
  for (const nome of usados) {
    const a = ACABAMENTOS[nome];
    if (a?.tex) {
      pede(nome, `t-${a.tex.nome}`, "cor");
      if (a.tex.n && (!leve || a.tex.nLeve)) pede(`${nome}-n`, `t-${a.tex.nome}-n`, "normal");
    }
    if (a?.unica) pede(nome, a.unica, "unica", a.cheia);
  }
  pede("piso", "t-piso", "cor");
  for (const atlas of luzJson.atlas)
    pedidos.push(textura(`${base}${atlas.nome}${suf}.webp`, "luz", renderer).then((t) => luzes.set(atlas.nome, guarda(t))));
  comuns.uEscala.value.fromArray(luzJson.escala);
  await Promise.all(pedidos);
  /* uma imagem por vez para a placa de vídeo: todas juntas no primeiro quadro travavam a página por meio segundo */
  for (const t of texturas) {
    renderer.initTexture(t);
    await respira();
  }
  const atlasDe = (m: Mesh): Texture | null => {
    const a = luzJson.atlas.find((x) => x.meshes.includes(m.name) || (m.parent && x.meshes.includes(m.parent.name)));
    return luzes.get((a ?? luzJson.atlas[0]).nome) ?? null;
  };

  const repete = (nome: string): V2 => {
    const t = luzJson.texturas?.[nome];
    return t ? [1 / t[0], 1 / t[1]] : [1, 1];
  };

  const materiais = new Map<string, ShaderMaterial>();
  const criaMaterial = (nome: string, luz: Texture | null, reflexoMacio = false): ShaderMaterial => {
    const a = ACABAMENTOS[nome] ?? { cor: "#777777" };
    const mapa = mapas.get(nome) ?? null;
    const normal = mapas.get(`${nome}-n`) ?? null;
    const defines: Record<string, string> = {};
    if (mapa) defines.TEM_MAPA = "";
    if (normal) defines.TEM_NORMAL = "";
    if (a.cores) defines.COR_VERTICE = "";
    if ((a.f0 ?? 0) > 0) defines.COM_REFLEXO = "";
    if (reflexoMacio) defines.REFLEXO_MACIO = "";
    if (reflexoMacio && nome === "viga") defines.SEM_TRILHO = "";
    if (a.filete) defines.FILETE = "";
    if (a.mesa) defines.MESA = "";
    if (nome === "pano" || nome === "madeira_escura") defines.SOMBRA_VIVA = "";
    if (nome === "pano") defines.PANO = "";
    if (a.verniz) defines.VERNIZ = a.verniz.toFixed(2);
    if (mapa && a.macio) {
      defines.MACIO = a.macio.toFixed(2);
      defines.MACIO_NIVEL = (a.nivel ?? 4).toFixed(1);
    }
    return new ShaderMaterial({
      name: nome,
      vertexShader: VERTICE_SALAO,
      fragmentShader: FRAGMENTO_SALAO,
      defines,
      uniforms: {
        ...comuns,
        uCor: { value: new Color(a.cor).multiplyScalar(a.ganho ?? 1) },
        uSatCor: { value: a.satCor ?? 1 },
        uRug: { value: a.rug ?? 0.8 },
        uF0: { value: a.f0 ?? 0 },
        uMetal: { value: a.metal ?? 0 },
        uEmissao: { value: mapa ? (a.emissao ?? 0) : 0 },
        uSat: { value: a.sat ?? 0.85 },
        uLuz: { value: luz },
        uMapa: { value: mapa },
        uRepete: { value: new Vector2(...(a.tex ? repete(a.tex.nome) : [1, 1])) },
        uNormalMapa: { value: normal },
        uRelevo: { value: a.tex?.n ?? 1 },
        uLonge: { value: a.tex?.longe ?? 0.02 },
      },
      vertexColors: !!a.cores,
      transparent: reflexoMacio && nome !== "viga",
      toneMapped: false,
    });
  };

  const grupo = new Group();
  grupo.name = "salao";
  const porMaterial = new Map<string, Mesh[]>();
  let piso: Piso | null = null;
  const daFrente: Mesh[] = [];
  for (const m of meshes) {
    const nome = nomeMaterial(m);
    const luz = atlasDe(m);
    const antigo = m.material as Material;
    if (nome === "piso") {
      piso ??= criaPiso(comuns, luz, mapas.get("piso") ?? null, repete("piso"));
      m.material = piso.material;
      m.renderOrder = 6;
    } else {
      const chave = `${nome}|${luz?.uuid ?? ""}`;
      let mat = materiais.get(chave);
      if (!mat) {
        mat = criaMaterial(nome, luz);
        materiais.set(chave, mat);
      }
      m.material = mat;
      m.renderOrder = ACABAMENTOS[nome]?.ordem ?? 4;
      if (!ACABAMENTOS[nome]?.semReflexo) m.layers.enable(CAMADA_REFLEXO);
      if (ehDaCadeiraFrente(m)) daFrente.push(m);
    }
    antigo.dispose();
    m.updateMatrixWorld(true);
    m.matrixAutoUpdate = false;
    const l = porMaterial.get(nome);
    if (l) l.push(m);
    else porMaterial.set(nome, [m]);
  }
  esvaziaMesa(porMaterial);
  for (const nome of REFLEXO_MACIO)
    for (const m of porMaterial.get(nome) ?? []) {
      const luz = atlasDe(m);
      const chave = `${nome}|${luz?.uuid ?? ""}|reflexo`;
      let mat = materiais.get(chave);
      if (!mat) {
        mat = criaMaterial(nome, luz, true);
        materiais.set(chave, mat);
      }
      const r = new Mesh(m.geometry, mat);
      r.matrixAutoUpdate = false;
      /* depois dos tubos, para o LED aparecer através do que some; a viga passa atrás de um deles e fica na ordem dela */
      r.renderOrder = mat.transparent ? 20 : m.renderOrder;
      r.layers.set(CAMADA_REFLEXO);
      m.layers.disable(CAMADA_REFLEXO);
      m.add(r);
    }
  grupo.add(raiz);
  grupo.updateMatrixWorld(true);
  if (!piso) throw new Error("GLB sem o material piso");
  const pisoPronto = piso;

  return {
    grupo,
    piso: pisoPronto,
    porMaterial,
    cadeiraFrente(sim) {
      for (const m of daFrente) m.visible = sim;
    },
    ancora(nome) {
      const o: Object3D | undefined = raiz.getObjectByName(nome);
      return o ? o.getWorldPosition(new Vector3()) : null;
    },
    dispose() {
      for (const m of meshes) m.geometry.dispose();
      for (const m of materiais.values()) m.dispose();
      for (const t of texturas) {
        t.dispose();
        if (t.image instanceof ImageBitmap) t.image.close();
      }
      pisoPronto.dispose();
    },
  };
}
