import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  Scene,
  type WebGLRenderer,
} from "three";

/** Um material só para tudo: obsidiana e ouro mudam pela cor do vértice; a preta ganha veios dourados. */
export function materialPedra() {
  const m = new MeshStandardMaterial({ metalness: 1, roughness: 0.2, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aRocha;\nvarying vec3 vRocha;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRocha = aRocha;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vRocha;
float pdH(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float pdN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(pdH(i),pdH(i+vec3(1,0,0)),f.x),mix(pdH(i+vec3(0,1,0)),pdH(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(pdH(i+vec3(0,0,1)),pdH(i+vec3(1,0,1)),f.x),mix(pdH(i+vec3(0,1,1)),pdH(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float pdA = pdN(vRocha*1.7), pdB = pdN(vRocha*6.3);
float pdPreta = 1.-smoothstep(.2,.4,vColor.r);
float pdVeio = pdPreta*(1.-smoothstep(.004,.02,abs(pdA+(pdB-.5)*.16-.56)));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.62,.12), pdVeio);`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(.25,.13,pdPreta) + (pdB-.5)*mix(.16,.06,pdPreta) + pdVeio*.12;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(pdB-.5, pdA-.5, pdB-pdA)*mix(.09,.05,pdPreta));");
  };
  return m;
}

/** Estúdio de luz que as pedras refletem: sala amarela (seções amarelas) ou escura (seção preta). */
export function estudio(render: WebGLRenderer, claro: boolean, lado: number) {
  const s = new Scene();
  const caixa = new BoxGeometry();
  const mats: MeshBasicMaterial[] = [];
  const por = (cor: string, forca: number, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const m = new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca) });
    if (w > 15) m.side = BackSide;
    const o = new Mesh(caixa, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    mats.push(m);
    s.add(o);
  };
  por(claro ? "#caa53a" : "#17130a", claro ? 0.5 : 1, 0, 0, 0, 20, 20, 20);
  por("#090909", 1, 0, -8, 0, 14, 0.4, 14);
  por("#090909", 1, 8.5, -2, 4, 0.4, 7, 7);
  por("#fffaf0", 15, -3.5, 8.5, 3, 6, 0.3, 4.5);
  por("#fff4d6", 9, -9, 1.5, 4, 0.3, 7, 2);
  por("#ffffff", 11, 6.5, 3.5, 8, 1.1, 7, 0.3);
  por("#ffc531", 5, 4, -5.5, 7.5, 6, 0.8, 0.3);
  por("#fff", 5, -1.5, 1.4, 9.6, 3.2, 1.6, 0.2);
  por("#fff0c8", 6, -7.5, -3.5, 6.5, 2.4, 0.5, 0.3);
  por("#ffffff", 7, 2.4, -2.2, 9.5, 0.35, 3, 0.2);
  const gerador = new PMREMGenerator(render);
  const alvo = gerador.fromScene(s, 0.02, 0.1, 100, { size: lado });
  gerador.dispose();
  caixa.dispose();
  mats.forEach((m) => m.dispose());
  return alvo;
}
