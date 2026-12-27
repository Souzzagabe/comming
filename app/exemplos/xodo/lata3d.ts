/** Lata de alumínio com medidas de lata de verdade: ombro, virola, tampa com anel e fundo côncavo. */
import {
  CanvasTexture,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SplineCurve,
  TorusGeometry,
  Vector2,
  type Texture,
} from "three";
import { refletirDois, type MisturaDeLuz } from "./estudio";
import { sorteio, tela } from "./rotulo";

const pts = (a: [number, number][]) => a.map(([x, y]) => new Vector2(x, y));
const curva = (a: [number, number][], n: number) => new SplineCurve(pts(a)).getPoints(n);

/** contorno impresso, de baixo para cima, com o desenho medido pelo comprimento da curva */
function corpoGeo(voltas: number) {
  const base = curva([[0.79, -2.2], [0.86, -2.13], [0.95, -2.0], [0.99, -1.9], [1, -1.8]], 14);
  const ombro = curva([[1, 1.68], [0.995, 1.78], [0.965, 1.9], [0.9, 2.05], [0.835, 2.16], [0.805, 2.225], [0.8, 2.26]], 20);
  const p = [...base, new Vector2(1, 0), ...ombro];
  const geo = new LatheGeometry(p, voltas);
  const soma = [0];
  for (let i = 1; i < p.length; i++) soma.push(soma[i - 1] + p[i].distanceTo(p[i - 1]));
  const uv: number[] = [];
  for (let i = 0; i <= voltas; i++) for (let j = 0; j < p.length; j++) uv.push(i / voltas, soma[j] / soma[p.length - 1]);
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return geo;
}

/** riscos finos da chapa laminada da tampa */
function laminado() {
  const { c, g } = tela(256, 256);
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 256, 256);
  const az = sorteio(33);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${az() < 0.5 ? "0,0,0" : "255,255,255"},${0.04 + az() * 0.12})`;
    g.fillRect(az() * 256 - 60, az() * 256, 60 + az() * 200, 0.5 + az());
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export function criarLata(rotulos: Texture[], agua: Texture, leve: boolean) {
  const uni = { uA: { value: rotulos[0] }, uB: { value: rotulos[1] }, uT: { value: 0 }, uTempo: { value: 0 }, uAgua: { value: agua } };
  const luz: MisturaDeLuz = { uLuzB: { value: null }, uLuzMix: { value: 0 } };
  const tinta = new MeshPhysicalMaterial({ map: rotulos[0], metalness: 1, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.06 });
  tinta.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni, luz);
    sh.vertexShader = `varying vec3 vCima;\n${sh.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n vCima = normalize(normalMatrix * vec3(0., 1., 0.));")}`;
    sh.fragmentShader = refletirDois(`uniform sampler2D uA, uB, uAgua; uniform float uT, uTempo; varying vec3 vCima;\n${sh.fragmentShader
      .replace(
        "#include <map_fragment>",
        `vec4 agua = texture2D(uAgua, vMapUv);
         vec2 inclina = (agua.rg - .502) * 2.1;
         float gota = agua.b;
         vec2 uvR = vMapUv - inclina * gota * vec2(.010, .014);
         float onda = 0.022 * sin(vMapUv.x * 37.7 + uTempo * 3.0) + 0.012 * sin(vMapUv.x * 75.4 - uTempo * 4.0);
         float nivel = smoothstep(-0.004, 0.004, uT * 1.12 - 0.06 + onda - vMapUv.y);
         diffuseColor *= mix(texture2D(uA, uvR), texture2D(uB, uvR), nivel);
         float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
         float mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
         // tinta clara leva base branca e não brilha como metal; as cores fortes deixam o alumínio aparecer
         float tintaMetal = smoothstep(.32, .62, (mx - mn) / max(mx, .001));
         diffuseColor.rgb *= 1. - gota * inclina.y * .42;`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(.2, .36, agua.a), .05, gota);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = mix(.0, .62, tintaMetal) * (1. - gota * .45);")
      .replace(
        "#include <normal_fragment_maps>",
        `vec3 lado = normalize(cross(vCima, normal));
         normal = normalize(normal + (lado * inclina.x + vCima * inclina.y) * gota * .95);`,
      )
      .replace("#include <clearcoat_normal_fragment_maps>", "clearcoatNormal = normal;")}`);
  };

  const risco = laminado();
  const aluminio = new MeshStandardMaterial({ color: "#e3e6ea", metalness: 1, roughness: 0.2 });
  const chapa = new MeshStandardMaterial({ color: "#d9dde2", metalness: 1, roughness: 0.3, bumpMap: risco, bumpScale: 0.5, roughnessMap: risco });
  chapa.roughness = 0.62;
  const escuro = new MeshStandardMaterial({ color: "#5d6268", metalness: 1, roughness: 0.45 });
  const metais = [aluminio, chapa, escuro];
  metais.forEach((m) => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, luz);
      sh.fragmentShader = refletirDois(sh.fragmentShader);
    };
  });
  const iluminar = (a: Texture, b: Texture, f: number) => {
    for (const m of [tinta, ...metais]) {
      m.envMap = a;
      m.envMapIntensity = m === tinta ? 0.72 : 0.95;
    }
    luz.uLuzB.value = b;
    luz.uLuzMix.value = f;
  };
  const voltas = leve ? 72 : 128;
  const g = new Group();
  const por = (geo: ConstructorParameters<typeof Mesh>[0], mat: ConstructorParameters<typeof Mesh>[1], sombra = true) => {
    const m = new Mesh(geo, mat);
    m.castShadow = sombra;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const corpo = por(corpoGeo(voltas), tinta);
  corpo.rotation.y = -Math.PI / 2; // o meio da face fica virado para a câmera

  // pescoço nu, virola (a borda dobrada) e o canal em volta da tampa
  por(
    new LatheGeometry(
      [
        ...curva([[0.8, 2.255], [0.802, 2.285], [0.835, 2.3], [0.868, 2.32]], 8),
        ...curva([[0.872, 2.335], [0.874, 2.42], [0.866, 2.455], [0.842, 2.47], [0.815, 2.462], [0.8, 2.44]], 14),
        ...curva([[0.796, 2.42], [0.775, 2.27], [0.755, 2.215], [0.735, 2.2], [0.715, 2.215], [0.702, 2.27], [0.694, 2.315], [0.675, 2.332]], 18),
      ],
      voltas,
    ),
    aluminio,
  );
  // chapa da tampa, com o rebaixo onde fica o anel
  const tampa = new LatheGeometry([...curva([[0.676, 2.332], [0.64, 2.334], [0.6, 2.334]], 4), ...curva([[0.585, 2.33], [0.57, 2.315], [0.55, 2.312]], 5), new Vector2(0.3, 2.312), new Vector2(0, 2.312)], voltas);
  const pt = tampa.attributes.position;
  tampa.setAttribute("uv", new Float32BufferAttribute(Array.from({ length: pt.count }, (_, i) => [pt.getX(i) * 0.7 + 0.5, pt.getZ(i) * 0.7 + 0.5]).flat(), 2));
  por(tampa, chapa);

  const topo = new Group();
  topo.rotation.y = -0.5;
  g.add(topo);
  const noTopo = (geo: ConstructorParameters<typeof Mesh>[0], mat: ConstructorParameters<typeof Mesh>[1]) => {
    const m = new Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    topo.add(m);
    return m;
  };
  // sulco da abertura e o vinco ao lado
  const boca = noTopo(new TorusGeometry(0.2, 0.0075, 8, 56), escuro);
  boca.rotation.x = Math.PI / 2;
  boca.scale.set(1.12, 1.2, 1);
  boca.position.set(0, 2.314, 0.3);
  const vinco = noTopo(new TorusGeometry(0.13, 0.012, 8, 40), chapa);
  vinco.rotation.x = Math.PI / 2;
  vinco.scale.set(1.1, 1.15, 0.8);
  vinco.position.set(0, 2.313, 0.32);
  // anel: chapa dobrada com furo para o dedo
  const forma = new Shape();
  forma.moveTo(-0.13, 0.17);
  forma.bezierCurveTo(-0.15, 0.27, 0.15, 0.27, 0.13, 0.17);
  forma.bezierCurveTo(0.17, 0.02, 0.17, -0.12, 0.15, -0.24);
  forma.bezierCurveTo(0.12, -0.38, -0.12, -0.38, -0.15, -0.24);
  forma.bezierCurveTo(-0.17, -0.12, -0.17, 0.02, -0.13, 0.17);
  const furo = new Path();
  furo.absellipse(0, -0.19, 0.092, 0.1, 0, Math.PI * 2, true, 0);
  const fenda = new Path();
  fenda.absarc(0, 0.045, 0.075, Math.PI * 0.95, Math.PI * 0.05, true);
  fenda.absarc(0, 0.045, 0.058, Math.PI * 0.05, Math.PI * 0.95, false);
  forma.holes.push(furo, fenda);
  const anel = noTopo(new ExtrudeGeometry(forma, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: leve ? 3 : 5, curveSegments: leve ? 14 : 26 }), aluminio);
  anel.rotation.x = Math.PI / 2;
  anel.rotation.y = 0;
  anel.position.set(0, 2.372, 0);
  const rebite = noTopo(new SphereGeometry(0.052, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), aluminio);
  rebite.scale.y = 0.5;
  rebite.position.set(0, 2.374, 0.045);

  // fundo: aro de apoio e a cúpula para dentro
  por(new LatheGeometry(curva([[0, -1.98], [0.3, -2.0], [0.52, -2.08], [0.64, -2.2], [0.69, -2.29], [0.725, -2.31], [0.755, -2.29], [0.775, -2.235], [0.792, -2.195]], 34), voltas), aluminio);

  return { grupo: g, uni, iluminar, descartar: () => [risco, tinta, aluminio, chapa, escuro].forEach((x) => x.dispose()) };
}
