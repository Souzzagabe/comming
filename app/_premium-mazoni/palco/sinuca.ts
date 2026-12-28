/**
 * Mesa de sinuca viva: as bolas e o taco saem do GLB e voltam como peças próprias, movidas pela rolagem.
 * A tacada foi calculada fora daqui (mazoni/agentes/palco/tacada.mjs) e gravada em quadros, então dá o mesmo
 * resultado em qualquer aparelho e anda para trás quando a pessoa sobe a página.
 */
import {
  BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from "three";
import { GLSL_ENV, GLSL_SAIDA, type Comuns } from "./sombreador";
import tacada from "./tacada.json";

/** meio da mesa no chão do salão (x, z); no plano da mesa, y cresce para o fundo */
const MEIO = [-0.1, -9.9];
const RAIO = 0.0275;
/** altura do centro da bola parada no pano */
const ALTURA = 0.8067;
const TACO = { comprimento: 1.435, subida: 0.07 };
/** trecho da rolagem: a ponta encosta na branca em `bate` e as bolas param em `para` */
const FILME = { bate: 0.28, para: 0.98 };

/** cor linear de cada bola; a segunda é a que cai */
const CORES = [
  [0.8, 0.78, 0.7],
  [0.62, 0.02, 0.02],
  [0.8, 0.47, 0.03],
  [0.02, 0.07, 0.47],
  [0.012, 0.012, 0.013],
  [0.02, 0.23, 0.08],
  [0.75, 0.18, 0.02],
  [0.11, 0.02, 0.27],
  [0.27, 0.02, 0.03],
];

const VERTICE = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vN;
  #ifdef BOLA
    attribute float aId;
    uniform vec4 uBola[9];
    uniform vec3 uCores[9];
    varying vec3 vCor;
  #else
    varying float vT;
    varying float vA;
  #endif
  void main() {
    #ifdef BOLA
      int i = int(aId + 0.5);
      vec3 p = position * uBola[i].w + uBola[i].xyz;
      vCor = uCores[i];
      vN = normal;
    #else
      vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
      vN = mat3(modelMatrix) * normal;
      vT = position.y;
      vA = atan(position.x, position.z);
    #endif
    vPos = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENTO = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vN;
  uniform vec3 uGrupo;
  #ifdef BOLA
    varying vec3 vCor;
  #else
    varying float vT;
    varying float vA;
  #endif
  ${GLSL_SAIDA}
  ${GLSL_ENV}
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vPos);
    #ifdef BOLA
      vec3 alb = vCor;
      float liso = 1.0;
    #else
      /* da ponta para o cabo: giz, virola, maple, anel, madeira escura com pontas, linha preta e madeira */
      float fio = sin(vA * 9.0 + sin(vT * 11.0) * 1.6) * 0.5 + sin(vA * 23.0 + vT * 31.0) * 0.3;
      vec3 claro = vec3(0.60, 0.36, 0.16) * (1.0 + 0.10 * fio);
      vec3 escuro = vec3(0.085, 0.022, 0.012) * (1.0 + 0.45 * fio);
      float bico = abs(fract(vA * 0.63662) - 0.5) * 2.0;
      vec3 alb = mix(claro, escuro, step(0.735, vT));
      alb = mix(alb, claro, step(0.735, vT) * step(vT, 0.735 + 0.21 * bico));
      alb = mix(alb, vec3(0.62, 0.47, 0.22), step(0.718, vT) * step(vT, 0.735));
      float linha = step(1.02, vT) * step(vT, 1.3);
      alb = mix(alb, vec3(0.014) * (1.0 + 0.6 * sin(vT * 2600.0) * step(fwidth(vT), 0.0008)), linha);
      alb = mix(alb, vec3(0.75, 0.73, 0.68), step(vT, 0.034));
      alb = mix(alb, vec3(0.05, 0.16, 0.36), step(vT, 0.012));
      alb = mix(alb, vec3(0.01), step(1.418, vT));
      float liso = (1.0 - linha) * step(0.012, vT);
    #endif
    /* a calha comprida em cima da mesa ilumina e aparece refletida */
    vec3 l = vec3(0.2, 2.38, clamp(vPos.z, -10.4, -8.6)) - vPos;
    float d2 = dot(l, l);
    float nl = dot(n, l) / sqrt(d2);
    vec3 e = vec3(1.0, 0.95, 0.87) * uGrupo.z * (3.8 / d2) * (0.12 + 0.88 * smoothstep(-0.4, 1.0, nl));
    e += textureLod(uEnv, n, 6.5).rgb * uEnvGanho * 0.35;
    #ifdef BOLA
      e *= mix(0.3, 1.0, smoothstep(-1.0, 0.25, n.y));
    #endif
    vec3 r = reflect(-v, n);
    float ceu = smoothstep(-0.12, 0.12, r.y);
    vec3 esp = refleteSala(vPos, r, 1.5) * ceu + vec3(0.03, 0.034, 0.042) * uGrupo.z * (1.0 - ceu);
    vec3 q = vPos + r * ((2.38 - vPos.y) / max(r.y, 0.05));
    float calha = smoothstep(0.13, 0.04, abs(q.x - 0.2)) * smoothstep(0.0, 0.1, min(q.z + 10.45, -8.55 - q.z)) * step(0.05, r.y);
    esp += vec3(8.6, 8.9, 9.4) * calha * uGrupo.z;
    float fr = 0.045 + 0.7 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
    gl_FragColor = vec4(saida(alb * e + esp * fr * mix(0.15, 1.0, liso)), 1.0);
  }
`;

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** quanto a ponta está afastada da branca (m) na posição `p` da rolagem; negativo = passou do ponto da batida */
function recuo(p: number): number {
  const { bate } = FILME;
  if (p < bate) {
    const puxa = 0.03 + 0.17 * suave(-0.12, bate - 0.09, p);
    const t = Math.min(1, Math.max(0, (p - (bate - 0.09)) / 0.09));
    return puxa * (1 - t * t);
  }
  return -0.08 * Math.sin((Math.min(1, (p - bate) / 0.07) * Math.PI) / 2) + 0.62 * suave(bate + 0.1, 0.86, p);
}

/**
 * Tira do GLB as bolas e o taco deitado, que aqui viram peças vivas. Uma mesa publicada sem eles também serve:
 * não há triângulo para tirar.
 */
export function esvaziaMesa(porMaterial: Map<string, Mesh[]>) {
  const dentro: Record<string, (x: number, y: number, h: number) => boolean> = {
    itens: (x, y, h) => Math.abs(x) < 0.53 && Math.abs(y) < 1 && h > 0.779 && h < 0.9,
    pinho: (x, y, h) => Math.abs(x) < 0.6 && Math.abs(y) < 1.2 && h > 0.786 && h < 0.9,
    madeira_escura: (x, y, h) => Math.abs(x) < 0.5 && Math.abs(y) < 1.5 && h > 0.826 && h < 0.9,
  };
  const v = new Vector3();
  for (const [nome, tira] of Object.entries(dentro)) {
    for (const m of porMaterial.get(nome) ?? []) {
      const { index, attributes } = m.geometry;
      if (!index) continue;
      const fica: number[] = [];
      const antes = index.array;
      for (let i = 0; i < antes.length; i += 3) {
        v.fromBufferAttribute(attributes.position, antes[i]).applyMatrix4(m.matrixWorld);
        if (!tira(v.x - MEIO[0], MEIO[1] - v.z, v.y)) fica.push(antes[i], antes[i + 1], antes[i + 2]);
      }
      if (fica.length === antes.length) continue;
      const Tipo = antes instanceof Uint16Array ? Uint16Array : Uint32Array;
      m.geometry.setIndex(new BufferAttribute(new Tipo(fica), 1));
    }
  }
}

export interface Sinuca {
  grupo: Group;
  /** posição da rolagem na cena; devolve se algo mexeu */
  pose(p: number): boolean;
  dispose(): void;
}

export function criaSinuca(comuns: Comuns, leve: boolean): Sinuca {
  const grupo = new Group();
  grupo.name = "sinuca";

  const esfera = new SphereGeometry(RAIO, leve ? 24 : 36, leve ? 16 : 24);
  const varias = new InstancedBufferGeometry();
  varias.index = esfera.index;
  varias.setAttribute("position", esfera.attributes.position);
  varias.setAttribute("normal", esfera.attributes.normal);
  varias.setAttribute("aId", new InstancedBufferAttribute(Float32Array.from(CORES, (_, i) => i), 1));
  varias.instanceCount = CORES.length;
  const matBolas = new ShaderMaterial({
    name: "bolas",
    vertexShader: VERTICE,
    fragmentShader: FRAGMENTO,
    defines: { BOLA: "" },
    uniforms: { ...comuns, uCores: { value: CORES.map((c) => new Vector3(...c)) } },
    toneMapped: false,
  });
  const bolas = new Mesh(varias, matBolas);

  const perfil = [
    [0, 0.0004], [0.0008, 0.0034], [0.003, 0.0056], [0.012, 0.0062], [0.034, 0.0062], [0.3, 0.0074], [0.718, 0.0105],
    [0.7185, 0.0109], [0.7345, 0.0109], [0.735, 0.0107], [1.02, 0.0127], [1.0205, 0.0131], [1.2995, 0.0139],
    [1.3, 0.0136], [1.418, 0.0146], [1.419, 0.0132], [1.43, 0.0128], [TACO.comprimento, 0.001],
  ].map(([y, r]) => new Vector2(r, y));
  const matTaco = new ShaderMaterial({ name: "taco", vertexShader: VERTICE, fragmentShader: FRAGMENTO, uniforms: { ...comuns }, toneMapped: false });
  const taco = new Mesh(new LatheGeometry(perfil, leve ? 14 : 22), matTaco);
  taco.matrixAutoUpdate = false;

  for (const m of [bolas, taco]) {
    m.frustumCulled = false;
    m.renderOrder = 1;
    grupo.add(m);
  }

  /* eixo do taco: da ponta para o cabo, subindo de leve para passar por cima da tabela */
  const seno = Math.sin(tacada.mira);
  const cosseno = Math.cos(tacada.mira);
  const eixo = new Vector3(-seno, TACO.subida, cosseno).normalize();
  const lado = new Vector3(cosseno, 0, seno).normalize();
  const base = new Matrix4().makeBasis(lado, eixo, new Vector3().crossVectors(lado, eixo));
  const alvo = new Vector3(MEIO[0] + tacada.branca[0], ALTURA, MEIO[1] - tacada.branca[1]);
  const ponta = new Vector3();
  const { quadros, cai } = tacada;
  let antes = NaN;

  return {
    grupo,
    pose(rolagem) {
      const p = Math.min(1.05, Math.max(-0.15, rolagem));
      if (Math.abs(p - antes) < 1e-5) return false;
      antes = p;
      const s = Math.min(1, Math.max(0, (p - FILME.bate) / (FILME.para - FILME.bate)));
      const i = s * (quadros.length - 1);
      const k = Math.min(quadros.length - 2, Math.floor(i));
      const f = i - k;
      const a = quadros[k];
      const b = quadros[k + 1];
      /* a queda é um pouco mais lenta que a real, para dar tempo de ver */
      const queda = Math.min(1, Math.max(0, (s - cai.s) / 0.05));
      for (let n = 0; n < CORES.length; n++) {
        let x = (a[n * 2] + (b[n * 2] - a[n * 2]) * f) / 1e4;
        let y = (a[n * 2 + 1] + (b[n * 2 + 1] - a[n * 2 + 1]) * f) / 1e4;
        let h = ALTURA;
        if (n === 1 && queda > 0) {
          const puxa = Math.min(1, queda * 1.6);
          x += (cai.caca[0] - x) * puxa;
          y += (cai.caca[1] - y) * puxa;
          h -= 0.07 * queda * queda;
        }
        comuns.uBola.value[n].set(MEIO[0] + x, h, MEIO[1] - y, n === 1 && queda >= 1 ? 0 : 1);
      }
      ponta.copy(alvo).addScaledVector(eixo, RAIO + 0.0005 + recuo(p));
      taco.matrix.copy(base).setPosition(ponta);
      taco.matrixWorld.copy(taco.matrix);
      comuns.uTacoA.value.set(ponta.x, ponta.y, ponta.z, 0.0065);
      ponta.addScaledVector(eixo, TACO.comprimento);
      comuns.uTacoB.value.set(ponta.x, ponta.y, ponta.z, 0.0145);
      return true;
    },
    dispose() {
      esfera.dispose();
      varias.dispose();
      taco.geometry.dispose();
      matBolas.dispose();
      matTaco.dispose();
    },
  };
}
