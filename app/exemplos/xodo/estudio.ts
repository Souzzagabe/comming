/**
 * Estúdio de luz da Xodó: painéis macios de foto de bebida e paredes na cor do sabor,
 * para o alumínio refletir o fundo da página. Nada é baixado: a luz é montada aqui.
 */
import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderChunk,
  SRGBColorSpace,
  CanvasTexture,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from "three";
import { tela } from "./rotulo";

function painelMacio() {
  const { c, g } = tela(128, 128);
  const im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const borda = (a: number) => Math.min(1, Math.min(a, 127 - a) / 16);
      const meio = 1 - 0.38 * Math.hypot((x - 64) / 64, (y - 64) / 64);
      const k = (y * 128 + x) * 4;
      im.data[k] = im.data[k + 1] = im.data[k + 2] = 255 * meio;
      im.data[k + 3] = 255 * borda(x) * borda(y);
    }
  g.putImageData(im, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function criarEstudio(render: WebGLRenderer, fundos: string[], tamanho: number) {
  const macio = painelMacio();
  const plano = new PlaneGeometry(1, 1);
  const pmrem = new PMREMGenerator(render);
  const alvo = new Vector3();
  const sala = (cor: string) => {
    const s = new Scene();
    const parede = new Color(cor).lerp(new Color("#ffffff"), 0.3);
    const caixa = new Mesh(new BoxGeometry(24, 18, 24), [0.95, 0.95, 1.5, 0.35, 0.5, 1.1].map((f) => new MeshBasicMaterial({ color: parede.clone().multiplyScalar(f), side: BackSide })));
    s.add(caixa);
    const placa = (x: number, y: number, z: number, w: number, h: number, forca: number, tom = "#ffffff") => {
      const m = new Mesh(plano, new MeshBasicMaterial({ map: macio, transparent: true, color: new Color(tom).multiplyScalar(forca) }));
      m.position.set(x, y, z);
      m.scale.set(w, h, 1);
      m.lookAt(alvo);
      s.add(m);
    };
    placa(-7, 3.5, 6.5, 5, 11, 15); // principal, alta e à esquerda
    placa(8.5, 1, 3.5, 1.7, 12, 13); // tira fina à direita
    placa(-9, 0, -5, 2.2, 12, 9, "#fff2dd"); // contorno por trás
    placa(7, 2, -8, 4, 10, 6);
    placa(0, 8.6, 1, 9, 7, 7); // teto
    // bandeiras escuras: dão o traço preto na borda do metal
    placa(4.4, 0, 9.5, 2.6, 14, 0.01, "#0b0705");
    placa(-10.5, 0, 0.6, 2.6, 14, 0.01, "#0b0705");
    const alvoLuz = pmrem.fromScene(s, 0.012, 0.1, 60, { size: tamanho });
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) for (const x of [m.material].flat()) x.dispose();
    });
    caixa.geometry.dispose();
    return alvoLuz;
  };
  const luzes = fundos.map(sala);
  pmrem.dispose();
  macio.dispose();

  return {
    luzes: luzes.map((l) => l.texture),
    descartar() {
      luzes.forEach((l) => l.dispose());
      plano.dispose();
    },
  };
}

/** faz um material refletir dois estúdios ao mesmo tempo: a cor do reflexo muda junto com o fundo */
export type MisturaDeLuz = { uLuzB: { value: Texture | null }; uLuzMix: { value: number } };
export function refletirDois(codigo: string) {
  const trecho = ShaderChunk.envmap_physical_pars_fragment.replace(/textureLod\( envMap, ([^;]+) \);/g, "mix(textureLod(envMap, $1), textureLod(uLuzB, $1), uLuzMix);");
  return `uniform samplerCube uLuzB; uniform float uLuzMix;\n${codigo.replace("#include <envmap_physical_pars_fragment>", trecho)}`;
}
