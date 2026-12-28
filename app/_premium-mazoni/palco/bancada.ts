/**
 * Cena da navalha: o salão inteiro vira fundo desfocado (imagem pequena + mipmaps), a bancada e os frascos
 * perto do foco são redesenhados nítidos por cima e a navalha pousa com sombra de contato própria.
 * Dá a profundidade de campo de uma lente macro sem nenhum passe de tela cheia caro.
 */
import {
  BufferAttribute,
  BufferGeometry,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  Group,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from "three";
import { ehDaCadeiraFrente, textura, type Salao } from "./salao";
import { GLSL_SAIDA, type Comuns } from "./sombreador";
import type { Navalha } from "./tipos";

/** lado da área da sombra, em metros */
const LADO = 0.42;
/** recorte nítido do tampo (x, z mínimos e máximos, em metros): sai de mazoni/agentes/palco/madeira.mjs */
const RECORTE = [1.948, -2.98, 2.324, -2.34];
/** a câmera da cena olha para +x virada 40° para o fundo */
const GIRO = (40 * Math.PI) / 180;

const FUNDO = /* glsl */ `
  uniform sampler2D uImagem;
  uniform vec2 uPx;
  uniform float uAlfa;
  uniform float uEscuro;
  varying vec2 vUv;
  ${GLSL_SAIDA}
  void main() {
    /* 12 pontos em espiral sobre um nível baixo de mipmap: desfoque redondo e barato */
    vec3 c = vec3(0.0);
    float peso = 0.0;
    for (int i = 0; i < 12; i++) {
      float fi = float(i) + 0.5;
      float a = fi * 2.39996;
      float r = sqrt(fi / 12.0);
      vec3 s = textureLod(uImagem, vUv + uPx * r * vec2(cos(a), sin(a)), 2.0).rgb;
      float w = 1.0 + dot(s, vec3(0.3)) * 0.35;
      c += s * w;
      peso += w;
    }
    c /= peso;
    float vinheta = 1.0 - 0.45 * dot(vUv - 0.5, vUv - 0.5) * 2.0;
    gl_FragColor = vec4(saida(c * uEscuro * vinheta), uAlfa);
  }
`;
const TELA_CHEIA = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;
const SOMBRA_V = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SOMBRA_F = /* glsl */ `
  uniform sampler2D uImagem;
  uniform float uAlfa;
  varying vec2 vUv;
  void main() {
    float perto = 1.0 - textureLod(uImagem, vUv, 1.6).r;
    float longe = 1.0 - textureLod(uImagem, vUv + vec2(0.012, 0.02), 3.6).r;
    vec2 b = smoothstep(vec2(0.0), vec2(0.12), min(vUv, 1.0 - vUv));
    float a = (1.0 - (1.0 - perto * 0.62) * (1.0 - longe * 0.55)) * b.x * b.y;
    gl_FragColor = vec4(0.012, 0.006, 0.002, a * uAlfa);
  }
`;

export interface Bancada {
  /** onde a navalha está, para o foco e a câmera */
  ponto: Vector3;
  /** abertura e brilho (0..1); devolve se mudou */
  pose(abre: number, brilho: number): boolean;
  tamanho(w: number, h: number): void;
  /** foto desfocada do salão visto por `cam` */
  borra(cena: Scene, cam: PerspectiveCamera): void;
  /** desenha por cima do que já está na tela; `alfa` 0..1 é quanto do modo macro */
  desenha(cam: PerspectiveCamera, alfa: number, modoPeca: (ligado: boolean) => void): void;
  prepara(cam: PerspectiveCamera, modoPeca: (ligado: boolean) => void): Promise<unknown>;
  /** busca a madeira de perto; `folga` segura o envio para a placa até a rolagem parar. Devolve se entrou */
  aproxima(url: string, folga?: () => Promise<void>): Promise<boolean>;
  dispose(): void;
}

export function criaBancada(renderer: WebGLRenderer, salao: Salao, comuns: Comuns, navalha: Navalha, leve: boolean): Bancada {
  const ponto = salao.ancora("ancora_navalha") ?? new Vector3(2.16, 0.885, -2.5);

  /* os apoios de pé das cadeiras, desfocados, parecem papel no chão: a ferragem e o que é claro perto do piso saem do fundo */
  const ferragens = salao.porMaterial.get("cromado") ?? [];

  /* salão pequeno e desfocado */
  const alvo = new WebGLRenderTarget(8, 8, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  });
  const tri = new BufferGeometry();
  tri.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const matFundo = new ShaderMaterial({
    name: "fundo-macro",
    vertexShader: TELA_CHEIA,
    fragmentShader: FUNDO,
    uniforms: {
      uTela: comuns.uTela,
      uExposicao: comuns.uExposicao,
      uImagem: { value: alvo.texture },
      uPx: { value: new Vector2() },
      uAlfa: { value: 1 },
      uEscuro: { value: 0.5 },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const fundo = new Mesh(tri, matFundo);
  fundo.frustumCulled = false;
  const cenaFundo = new Scene();
  cenaFundo.add(fundo);

  /* bancada, frascos e o que estiver no foco, com transparência pela distância */
  const cenaPerto = new Scene();
  cenaPerto.matrixWorldAutoUpdate = false;
  const materiais: ShaderMaterial[] = [];
  const perto: { uPerto: { value: Texture | null }; uPertoK: { value: number } } = { uPerto: { value: null }, uPertoK: { value: 0 } };
  let vivo = true;
  for (const nome of ["pinho", "itens"]) {
    for (const m of salao.porMaterial.get(nome) ?? []) {
      const original = m.material as ShaderMaterial;
      if (ehDaCadeiraFrente(m)) continue;
      /* mesmo sombreador e mesmos uniformes vivos, só que com transparência */
      const mat = new ShaderMaterial({
        name: `${original.name}-perto`,
        vertexShader: original.vertexShader,
        fragmentShader: original.fragmentShader,
        defines: { ...original.defines },
        uniforms: { ...original.uniforms, ...perto },
        vertexColors: original.vertexColors,
        transparent: true,
        toneMapped: false,
      });
      if (nome === "pinho") {
        mat.defines.VEIO = "";
        if (!leve) mat.defines.PERTO = RECORTE.map((n) => n.toFixed(4)).join(", ");
      }
      materiais.push(mat);
      const c = new Mesh(m.geometry, mat);
      c.matrixAutoUpdate = false;
      c.matrix.copy(m.matrixWorld);
      c.matrixWorld.copy(m.matrixWorld);
      c.renderOrder = nome === "pinho" ? 0 : 2;
      cenaPerto.add(c);
    }
  }

  /* sombra: a silhueta vista de cima numa imagem pequena, lida com mipmap (contato + sombra longa) */
  const alvoSombra = new WebGLRenderTarget(256, 256, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  const matSombra = new ShaderMaterial({
    name: "sombra-navalha",
    vertexShader: SOMBRA_V,
    fragmentShader: SOMBRA_F,
    uniforms: { uImagem: { value: alvoSombra.texture }, uAlfa: { value: 1 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const plano = new Mesh(new PlaneGeometry(LADO, LADO).rotateX(-Math.PI / 2), matSombra);
  plano.position.set(ponto.x, ponto.y + 0.0008, ponto.z);
  plano.renderOrder = 1;
  plano.updateMatrixWorld(true);
  cenaPerto.add(plano);

  /* navalha: a pose aberta lê como no logo para quem olha da câmera desta cena, 40° para o fundo do salão */
  const cenaNavalha = new Scene();
  const suporte = new Group();
  const dados = navalha.grupo.userData as { giroLogo?: number; meiaEspessura?: number };
  suporte.position.set(ponto.x, ponto.y + (dados.meiaEspessura ?? 0.008) + 0.0004, ponto.z);
  suporte.rotation.y = (dados.giroLogo ?? 0) - Math.PI / 2 + GIRO;
  suporte.add(navalha.grupo);
  cenaNavalha.add(suporte);

  const silhueta = new MeshBasicMaterial({ color: 0x000000 });
  const camSombra = new OrthographicCamera(-LADO / 2, LADO / 2, LADO / 2, -LADO / 2, 0.01, 1);
  camSombra.position.set(ponto.x, ponto.y + 0.5, ponto.z);
  camSombra.rotation.x = -Math.PI / 2;
  camSombra.updateMatrixWorld(true);

  let abreAntes = -1;
  let brilhoAntes = -1;
  let sombraVelha = true;

  function atualizaSombra() {
    sombraVelha = false;
    renderer.setRenderTarget(alvoSombra);
    renderer.setClearColor(0xffffff, 1);
    renderer.clear();
    cenaNavalha.overrideMaterial = silhueta;
    renderer.render(cenaNavalha, camSombra);
    cenaNavalha.overrideMaterial = null;
    renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(null);
  }

  return {
    ponto,
    pose(abre, brilho) {
      let mudou = false;
      if (Math.abs(abre - abreAntes) > 0.0008) {
        navalha.abre(abre);
        abreAntes = abre;
        sombraVelha = true;
        mudou = true;
      }
      if (Math.abs(brilho - brilhoAntes) > 0.0008) {
        navalha.brilho(brilho);
        brilhoAntes = brilho;
        mudou = true;
      }
      return mudou;
    },
    tamanho(w, h) {
      const k = Math.min(1, 540 / Math.max(w, h));
      const rw = Math.max(8, Math.round(w * k));
      const rh = Math.max(8, Math.round(h * k));
      if (rw !== alvo.width || rh !== alvo.height) alvo.setSize(rw, rh);
      (matFundo.uniforms.uPx.value as Vector2).set((0.016 * h) / w, 0.016);
    },
    borra(cena, cam) {
      const { x, y } = comuns.uRes.value;
      comuns.uTela.value = 0;
      comuns.uRes.value.set(alvo.width, alvo.height);
      const reflexo = comuns.uReflGanho.value;
      comuns.uReflGanho.value = 0;
      renderer.setRenderTarget(alvo);
      renderer.clear();
      for (const m of ferragens) m.visible = false;
      comuns.uRente.value = 0.6;
      renderer.render(cena, cam);
      comuns.uRente.value = -1;
      for (const m of ferragens) m.visible = true;
      renderer.setRenderTarget(null);
      comuns.uReflGanho.value = reflexo;
      comuns.uTela.value = 1;
      comuns.uRes.value.set(x, y);
    },
    desenha(cam, alfa, modoPeca) {
      if (sombraVelha) atualizaSombra();
      renderer.autoClear = false;
      if (alfa > 0) {
        if (alfa >= 1) renderer.clear();
        matFundo.uniforms.uAlfa.value = alfa;
        renderer.render(cenaFundo, cam);
        const d = cam.position.distanceTo(ponto);
        comuns.uFoco.value.set(d * 1.12, d * 1.75, alfa);
      } else {
        comuns.uFoco.value.set(0.2, 6, 1);
      }
      matSombra.uniforms.uAlfa.value = 1;
      renderer.render(cenaPerto, cam);
      comuns.uFoco.value.z = 0;
      modoPeca(true);
      renderer.render(cenaNavalha, cam);
      modoPeca(false);
      renderer.autoClear = true;
    },
    async prepara(cam, modoPeca) {
      const a = renderer.compileAsync(cenaPerto, cam);
      const b = renderer.compileAsync(cenaFundo, cam);
      modoPeca(true);
      const c = renderer.compileAsync(cenaNavalha, cam);
      modoPeca(false);
      await Promise.all([a, b, c]);
    },
    async aproxima(url, folga) {
      const t = await textura(url, "unica", renderer);
      if (t && vivo) await folga?.();
      if (!t || !vivo) {
        if (t?.image instanceof ImageBitmap) t.image.close();
        return false;
      }
      renderer.initTexture(t);
      perto.uPerto.value = t;
      perto.uPertoK.value = 1;
      return true;
    },
    dispose() {
      vivo = false;
      const t = perto.uPerto.value;
      t?.dispose();
      if (t?.image instanceof ImageBitmap) t.image.close();
      alvo.dispose();
      alvoSombra.dispose();
      tri.dispose();
      plano.geometry.dispose();
      matFundo.dispose();
      matSombra.dispose();
      silhueta.dispose();
      for (const m of materiais) m.dispose();
      navalha.dispose();
    },
  };
}
