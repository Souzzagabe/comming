import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderChunk,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer,
} from "three";

/**
 * Um material só para tudo: obsidiana e ouro mudam pela cor do vértice. A preta é vidro vulcânico
 * (ondas de fratura, beirada âmbar e veios de ouro em relevo); o ouro é batido, com manchas de uso.
 */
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
uniform mat3 normalMatrix;
float pdH(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float pdN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(pdH(i),pdH(i+vec3(1,0,0)),f.x),mix(pdH(i+vec3(0,1,0)),pdH(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(pdH(i+vec3(0,0,1)),pdH(i+vec3(1,0,1)),f.x),mix(pdH(i+vec3(0,1,1)),pdH(i+vec3(1,1,1)),f.x),f.y),f.z); }
// inclinação do mesmo ruído, por derivada exata: custa uma leitura, em vez de quatro
vec3 pdSobe(vec3 x){ vec3 i=floor(x), f=fract(x), u=f*f*(3.-2.*f);
  float a=pdH(i), b=pdH(i+vec3(1,0,0)), c=pdH(i+vec3(0,1,0)), d=pdH(i+vec3(1,1,0)), e=pdH(i+vec3(0,0,1)), g=pdH(i+vec3(1,0,1)), h=pdH(i+vec3(0,1,1)), j=pdH(i+vec3(1,1,1));
  float xy=a-b-c+d, yz=a-c-e+h, zx=a-b-e+g, t=b+c+e+j-a-d-g-h;
  return 6.*f*(1.-f)*vec3(b-a+xy*u.y+zx*u.z+t*u.y*u.z, c-a+yz*u.z+xy*u.x+t*u.z*u.x, e-a+zx*u.x+yz*u.y+t*u.x*u.y); }
float pdLuz = 1.;`,
      )
      // guarda a sombra que a luz já calculou, para o reflexo usar também
      .replace("#include <lights_fragment_begin>", ShaderChunk.lights_fragment_begin.replace("? getShadow( directionalShadowMap", "? pdLuz = getShadow( directionalShadowMap"))
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float pdA = pdN(vRocha*1.7), pdB = pdN(vRocha*6.3);
float pdPreta = 1.-smoothstep(.2,.4,vColor.r);
float pdRisco = abs(pdA+(pdB-.5)*.16-.56);
float pdVeio = pdPreta*(1.-smoothstep(.003,.016+fwidth(pdRisco),pdRisco));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.62,.12), pdVeio);`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(.13+.13*smoothstep(.35,.75,pdB), .06+.09*smoothstep(.5,.8,pdA), pdPreta) + pdVeio*.16;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
{ // relevo medido na própria pedra: ouro martelado, vidro com ondas suaves de fratura
  vec3 sobe = normalMatrix * pdSobe(vRocha*mix(3.4,1.5,pdPreta)) * mix(.05,.04,pdPreta);
  normal = normalize(normal - (sobe - dot(sobe, normal)*normal));
}`,
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
reflectedLight.indirectSpecular *= mix(.6,1.,pdLuz);
// beirada fina de obsidiana deixa passar um fio de luz âmbar
float pdBeira = pow(1.-saturate(dot(normal, normalize(vViewPosition))),5.);
reflectedLight.indirectSpecular += pdPreta*(1.-pdVeio)*pdBeira*vec3(.16,.065,.008)*pdLuz;`,
      );
  };
  return m;
}

/** Folha de luz com borda macia, como o difusor de um estúdio de fotografia. */
function difusor() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const borda = (a: number) => Math.min(1, Math.min(a, 127 - a) / 12);
      const k = (y * 128 + x) * 4;
      im.data[k] = im.data[k + 1] = im.data[k + 2] = 255 * (1 - 0.4 * Math.hypot((x - 64) / 64, (y - 64) / 64));
      im.data[k + 3] = 255 * borda(x) * borda(y);
    }
  g.putImageData(im, 0, 0);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Estúdio de luz que as pedras refletem: sala amarela (seções amarelas) ou escura (seção preta). */
export function estudio(render: WebGLRenderer, claro: boolean, lado: number) {
  const s = new Scene();
  const caixa = new BoxGeometry(24, 20, 24);
  const plano = new PlaneGeometry(1, 1);
  const luz = difusor();
  const centro = new Vector3();
  const mats: MeshBasicMaterial[] = [];
  const base = new Color(claro ? "#d9a514" : "#1c1508");
  const paredes = (claro ? [0.26, 0.3, 0.5, 0.05, 0.11, 0.4] : [1, 1, 1.4, 0.3, 0.6, 1]).map((f) => new MeshBasicMaterial({ color: base.clone().multiplyScalar(f), side: BackSide }));
  mats.push(...paredes);
  s.add(new Mesh(caixa, paredes));
  const placa = (cor: string, forca: number, x: number, y: number, z: number, w: number, h: number) => {
    const m = new MeshBasicMaterial({ map: luz, transparent: true, color: new Color(cor).multiplyScalar(forca) });
    const o = new Mesh(plano, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, 1);
    o.lookAt(centro);
    mats.push(m);
    s.add(o);
  };
  placa("#fff8ea", 21, -5, 6, 7.5, 7.5, 5); // principal: alta, à esquerda
  placa("#ffffff", 12, 8.5, 2.5, 5, 1.4, 11); // tira fria à direita
  placa("#ffe2a0", 9, -9.5, 0, -1, 2, 11); // contorno quente
  placa("#fff1cf", 6, 6.5, 4, -8, 6, 7); // contraluz
  placa("#ffb52b", 4.5, 2, -7.5, 6, 9, 1.6); // rebatido do chão
  // fio de frente; na sala escura há uma folha larga e fraca, que acende a face das letras, e três
  // pequenas e fortes, que desenham o degradê de peça para peça
  if (claro) placa("#ffffff", 8, 1.8, 1.4, 10.5, 1.8, 5.5);
  else {
    placa("#ffedb0", 1.75, 0.2, -1, 10.8, 13, 9);
    placa("#fffaf0", 7, -1.7, 1, 10, 3, 1.5);
    placa("#fffaf0", 6, 2.2, -1.3, 9.8, 0.7, 3.4);
    placa("#fff0bc", 3.4, -2, -2.4, 9.6, 3.6, 0.9);
    placa("#fff9e2", 10, -2.4, 8.8, 1.2, 8, 4.6); // teto: acende os chanfros de cima
  }
  placa("#050403", 0.02, claro ? 4.9 : 6.4, 0, 9, 2.6, 15); // bandeiras pretas: o corte escuro que dá peso ao metal
  placa("#050403", 0.02, -9, -2.5, 6.5, 3.6, 7);
  const gerador = new PMREMGenerator(render);
  const alvo = gerador.fromScene(s, 0.012, 0.1, 100, { size: lado });
  gerador.dispose();
  caixa.dispose();
  plano.dispose();
  luz.dispose();
  mats.forEach((m) => m.dispose());
  return alvo;
}
