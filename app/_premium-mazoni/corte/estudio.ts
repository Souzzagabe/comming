import * as THREE from "three";
import { agora, type Passos } from "./fatia";

/**
 * Estúdio de reflexo: o teto do salão reduzido ao que importa para metal polido,
 * tubos de LED em zigue-zague sobre preto, um painel lateral frio e um resto quente de tijolo.
 */
export function* passosEstudio(renderer: THREE.WebGLRenderer): Passos<{ textura: THREE.Texture; dispose(): void }> {
  const cena = new THREE.Scene();
  const usados: Array<{ dispose(): void }> = [];
  const material = (r: number, g: number, b: number) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b), side: THREE.DoubleSide });
    usados.push(m);
    return m;
  };
  const caixa = new THREE.BoxGeometry(1, 1, 1);
  usados.push(caixa);
  const barra = (a: THREE.Vector3, b: THREE.Vector3, larg: number, m: THREE.Material) => {
    const o = new THREE.Mesh(caixa, m);
    o.position.addVectors(a, b).multiplyScalar(0.5);
    o.scale.set(larg, larg * 0.5, a.distanceTo(b));
    o.lookAt(b);
    cena.add(o);
  };
  yield;
  // sala: chão quase preto, paredes escuras, tijolo à direita
  const parede = new THREE.Mesh(caixa, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.012, 0.012, 0.014), side: THREE.BackSide }));
  usados.push(parede.material as THREE.Material);
  parede.scale.set(12, 7, 14);
  cena.add(parede);
  const led = material(17, 18.5, 21);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // zigue-zague do teto, dos dois lados do corredor
  const y = 2.9;
  const zs = [-5.6, -4.1, -2.6, -1.1, 0.4, 1.9, 3.4, 4.9];
  for (let i = 0; i < zs.length - 1; i++) {
    const p = i % 2 === 0;
    barra(v(p ? -4.4 : -1.2, y, zs[i]), v(p ? -1.2 : -4.4, y, zs[i + 1]), 0.17, led);
    barra(v(p ? 1.2 : 4.4, y, zs[i]), v(p ? 4.4 : 1.2, y, zs[i + 1]), 0.17, led);
  }
  yield;
  // painel frio macio à esquerda, atrás: dá a linha de contorno do objeto
  const painel = new THREE.Mesh(caixa, material(2.6, 2.9, 3.5));
  painel.scale.set(0.05, 2.2, 5.5);
  painel.position.set(-5.6, 0.9, -2.2);
  cena.add(painel);
  // faixa estreita na altura do objeto: risco vivo nas quinas
  barra(v(-4.5, 0.15, -6.4), v(3.8, 0.35, -6.4), 0.16, material(7, 7.6, 8.6));
  // tijolo e pinho, quentes e fracos
  const tijolo = new THREE.Mesh(caixa, material(0.2, 0.105, 0.062));
  tijolo.scale.set(0.05, 2.6, 9);
  tijolo.position.set(5.7, 0.5, 0);
  cena.add(tijolo);
  const pinho = new THREE.Mesh(caixa, material(0.4, 0.27, 0.13));
  pinho.scale.set(1.6, 0.08, 8);
  pinho.position.set(4.8, -1.1, 0);
  cena.add(pinho);

  try {
    const alvo = yield* passosReflexo(renderer, cena, 0.012, 0.1, 40);
    return { textura: alvo.texture, dispose: () => alvo.dispose() };
  } finally {
    usados.forEach((u) => u.dispose());
  }
}

/** as peças internas do gerador do three (r188) que permitem abrir o trabalho em etapas */
interface PorDentro {
  _setSize(lado: number): void;
  _allocateTarget(): THREE.WebGLCubeRenderTarget;
  _getSourceTarget(fundo: boolean): THREE.WebGLCubeRenderTarget;
  _blur(alvo: THREE.WebGLCubeRenderTarget, sigma: number): void;
  _applyPMREM(alvo: THREE.WebGLCubeRenderTarget): void;
  _cubeMapGenerator: {
    _boxMesh: THREE.Mesh;
    render(alvo: THREE.WebGLCubeRenderTarget, lod: number, m: THREE.ShaderMaterial): void;
  };
}

/**
 * O mesmo que `PMREMGenerator.fromScene`, passo a passo e com o mesmo resultado: compila sem travar
 * e desenha uma etapa por quadro. Se o three mudar por dentro, volta ao caminho de uma vez só.
 */
function* passosReflexo(renderer: THREE.WebGLRenderer, cena: THREE.Scene, sigma: number, perto: number, longe: number): Passos<THREE.WebGLCubeRenderTarget> {
  const gerador = new THREE.PMREMGenerator(renderer);
  const g = gerador as unknown as Partial<PorDentro>;
  const cubo = g._cubeMapGenerator;
  let alvo: THREE.WebGLCubeRenderTarget | null = null;
  let inteiro = false;
  try {
    if (!g._setSize || !g._allocateTarget || !g._getSourceTarget || !g._blur || !g._applyPMREM || !cubo?._boxMesh || !cubo.render) {
      yield "quadro";
      alvo = gerador.fromScene(cena, sigma, perto, longe);
      inteiro = true;
      return alvo;
    }
    yield;
    g._setSize(256);
    alvo = g._allocateTarget();
    const fonte = g._getSourceTarget(true);
    const camera = new THREE.CubeCamera(perto, longe, fonte);
    camera.coordinateSystem = renderer.coordinateSystem;
    camera.updateCoordinateSystem();
    camera.updateMatrixWorld();
    const olhos = camera.children as THREE.PerspectiveCamera[];
    /** faz algo com o alvo dado e devolve o renderer como estava */
    const em = <T>(onde: THREE.WebGLCubeRenderTarget, face: number, f: () => T) => {
      const de = { alvo: renderer.getRenderTarget(), face: renderer.getActiveCubeFace(), lod: renderer.getActiveMipmapLevel(), limpa: renderer.autoClear, xr: renderer.xr.enabled };
      renderer.xr.enabled = false;
      renderer.autoClear = true;
      renderer.setRenderTarget(onde, face);
      try {
        return f();
      } finally {
        renderer.setRenderTarget(de.alvo, de.face, de.lod);
        renderer.autoClear = de.limpa;
        renderer.xr.enabled = de.xr;
      }
    };

    // o gerador diz o que desenharia, sem desenhar: material, alvo, nível e valores de cada etapa
    const etapas: Array<{ alvo: THREE.WebGLCubeRenderTarget; lod: number; m: THREE.ShaderMaterial; valores: Array<[string, unknown]> }> = [];
    const desenha = cubo.render;
    cubo.render = (onde, lod, m) => {
      etapas.push({ alvo: onde, lod, m, valores: Object.entries(m.uniforms).map(([nome, x]) => [nome, x.value as unknown]) });
    };
    g._blur(alvo, sigma);
    yield;
    g._applyPMREM(alvo);
    cubo.render = desenha;

    yield "quadro";
    const espera: Array<Promise<unknown>> = [em(fonte, 0, () => renderer.compileAsync(cena, olhos[0]))];
    for (const m of new Set(etapas.map((e) => e.m))) {
      yield "quadro";
      cubo._boxMesh.material = m;
      espera.push(em(fonte, 0, () => renderer.compileAsync(cubo._boxMesh, olhos[0])));
    }
    yield Promise.all(espera);

    fonte.texture.mipmapsAutoUpdate = false;
    for (let face = 0; face < 6; face++) {
      yield "quadro";
      em(fonte, face, () => renderer.render(cena, olhos[face]));
    }
    fonte.texture.mipmapsAutoUpdate = true;
    for (const e of etapas) {
      yield "quadro";
      for (const [nome, valor] of e.valores) e.m.uniforms[nome].value = valor;
      cubo.render(e.alvo, e.lod, e.m);
    }
    inteiro = true;
    return alvo;
  } finally {
    gerador.dispose();
    if (!inteiro) alvo?.dispose();
  }
}

export const criaEstudio = (renderer: THREE.WebGLRenderer) => agora(passosEstudio(renderer));
