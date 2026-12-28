/**
 * Tubos de LED e os pedaços de luz da anamorfose. Cada segmento é um retângulo voltado para a câmera e a
 * forma sai de uma distância calculada em pixels: borda lisa em qualquer distância, com espessura mínima.
 * O halo é a luz de uma linha (integral de 1/d²), então pedaços emendados somam como um tubo inteiro.
 * Dois desenhos no total: um para a luz, um para o halo.
 */
import {
  AddEquation,
  BufferAttribute,
  CustomBlending,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
} from "three";
import cenaJson from "./cena.json";
import { GLSL_SAIDA, type Comuns } from "./sombreador";
import type { CenaJson, GrupoLuz, V3 } from "./tipos";

const cena = cenaJson as unknown as CenaJson;

const VERTICE = /* glsl */ `
  attribute vec4 iA;
  attribute vec4 iB;
  attribute vec3 iForca;
  uniform vec2 uRes;
  uniform float uPxMin;
  uniform float uPiso;
  flat varying vec2 vA;
  flat varying vec2 vB;
  flat varying vec4 vR;
  flat varying float vF;
  flat varying float vH;
  varying vec2 vPx;
  void main() {
    vec4 a = viewMatrix * vec4(iA.xyz, 1.0);
    vec4 b = viewMatrix * vec4(iB.xyz, 1.0);
    const float perto = -0.06;
    vF = iForca.x * mix(1.0, iForca.z, uPiso);
    vH = iForca.y;
    if (vF < 0.002 || (a.z > perto && b.z > perto)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    if (a.z > perto) a = mix(a, b, (perto - a.z) / (b.z - a.z));
    if (b.z > perto) b = mix(b, a, (perto - b.z) / (a.z - b.z));
    vec4 ca = projectionMatrix * a;
    vec4 cb = projectionMatrix * b;
    vA = (ca.xy / ca.w * 0.5 + 0.5) * uRes;
    vB = (cb.xy / cb.w * 0.5 + 0.5) * uRes;
    /* a câmera de cubo do three usa campo negativo: sem o abs, o tubo saía preto nos reflexos */
    float foco = abs(projectionMatrix[1][1]) * uRes.y * 0.5;
    float ka = foco / ca.w;
    float kb = foco / cb.w;
    vec2 d = vB - vA;
    float c = length(d);
    d = c > 0.001 ? d / c : vec2(1.0, 0.0);
    #ifdef HALO
      vR = vec4(ka, kb, iA.w, iB.w);
      vec2 folga = min(vec2(ka, kb) * iForca.y, vec2(uRes.y * 0.42));
      vH = min(iForca.y, min(folga.x / ka, folga.y / kb));
      ca = projectionMatrix * vec4(a.xy, min(a.z + 0.3, perto), 1.0);
      cb = projectionMatrix * vec4(b.xy, min(b.z + 0.3, perto), 1.0);
    #else
      vec2 real = vec2(iA.w * ka, iB.w * kb);
      vec2 usado = max(real, vec2(uPxMin));
      vR = vec4(usado, real / usado);
      vec2 folga = usado + 1.5;
    #endif
    float fo = mix(folga.x, folga.y, position.x);
    vPx = mix(vA, vB, position.x) + d * (position.x * 2.0 - 1.0) * fo + vec2(-d.y, d.x) * position.y * fo;
    gl_Position = vec4(vPx / uRes * 2.0 - 1.0, mix(ca.z / ca.w, cb.z / cb.w, position.x), 1.0);
  }
`;

const FRAGMENTO = /* glsl */ `
  flat varying vec2 vA;
  flat varying vec2 vB;
  flat varying vec4 vR;
  flat varying float vF;
  flat varying float vH;
  varying vec2 vPx;
  uniform float uBrilho;
  uniform float uPiso;
  ${GLSL_SAIDA}
  void main() {
    vec2 pa = vPx - vA;
    vec2 ba = vB - vA;
    float c2 = max(dot(ba, ba), 1e-4);
    float t = clamp(dot(pa, ba) / c2, 0.0, 1.0);
    float d = length(pa - ba * t);
    #ifdef HALO
      float c = sqrt(c2);
      float k = mix(vR.x, vR.y, t);
      float r = mix(vR.z, vR.w, t);
      float dm = d / k;
      float along = dot(pa, ba) / c;
      float D = sqrt(dm * dm + r * r);
      float lin = (atan((c - along) / k / D) + atan(along / k / D)) / D;
      float some = 1.0 - smoothstep(0.0, 1.0, dm / vH);
      float h = lin * 0.0052 * some * some * vF * uBrilho;
      vec3 cor = vec3(0.70, 0.83, 1.0) * h;
      /* na tela soma como "screen"; no reflexo e no cubo HDR soma pura (alfa 0) */
      if (uTela > 0.5) gl_FragColor = vec4(min(cor, vec3(1.0)), min(cor.r, 1.0));
      else gl_FragColor = vec4(min(cor * cor * (1.0 + 5.0 * uPiso), vec3(4.0)), 0.0);
    #else
      float r = mix(vR.x, vR.y, t);
      float cob = clamp(r - d + 0.5, 0.0, 1.0);
      if (cob <= 0.0) discard;
      float miolo = 1.0 - 0.32 * smoothstep(0.55, 1.0, d / r);
      vec3 cor = vec3(0.93, 0.975, 1.05) * miolo * min(vF, 1.0) * uBrilho * mix(vR.z, vR.w, t);
      /* o porcelanato devolve só uma fração da luz: sem esta força o tubo refletido saía cinza, não branco */
      cor *= 1.0 + 5.5 * uPiso;
      gl_FragColor = vec4(saidaTubo(cor), cob * clamp(vF * 6.0, 0.0, 1.0));
    #endif
  }
`;

export interface Tubos {
  grupo: Group;
  /** quanto cada grupo de luz está aceso agora (média dos seus tubos) para a luz assada acompanhar */
  luz: Record<GrupoLuz, number>;
  /**
   * intensidades por grupo, modo Z (0..1), segundos desde que as letras do logo começaram a acender, o
   * quanto delas resta (0 = invisíveis) e o quanto o logo já encheu por cima (1 = letreiro apagado).
   * Devolve true se algo mudou.
   */
  atualiza(frente: number, fundo: number, extra: number, z: number, letras: number, vida: number, cheio: number): boolean;
  dispose(): void;
}

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Partida de um LED: dois lampejos curtos, uma queda e a luz firme. */
export function partida(t: number): number {
  if (t <= 0) return 0;
  if (t < 0.035) return 0.75;
  if (t < 0.075) return 0.06;
  if (t < 0.105) return 0.95;
  if (t < 0.165) return 0.18;
  return 0.55 + 0.45 * suave(0.165, 0.34, t);
}

/** Onde o traço do logo começa (x = 66 no avatar) sobre o primeiro tubo do Z, visto de C2. */
export const INICIO_Z = 66;
export function pontaNoTraco(a: V3, b: V3): V3 {
  const { pos, quat, focalPx, centroPx } = cena.z.camera;
  const [x, y, z, w] = quat;
  const dir: V3 = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)];
  const fre: V3 = [-2 * (x * z + w * y), -2 * (y * z - w * x), -(1 - 2 * (x * x + y * y))];
  const k = (INICIO_Z - centroPx[0]) / focalPx;
  /* resolve (p - pos)·(dir - k·fre) = 0 ao longo do tubo */
  let na = 0;
  let nb = 0;
  for (let i = 0; i < 3; i++) {
    const n = dir[i] - k * fre[i];
    na += (a[i] - pos[i]) * n;
    nb += (b[i] - pos[i]) * n;
  }
  const t = na / (na - nb);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function criaTubos(comuns: Comuns): Tubos {
  const { esquerda, direita, travessa, espelho, sinuca, raio } = cena.tubos;
  const cam = cena.z.camera;
  /* `piso`: aparece no reflexo do chão; `inicio`: segundos até a letra acender */
  type Item = { a: V3; b: V3; ra: number; rb: number; halo: number; grupo: GrupoLuz | null; doZ: boolean; piso: number; inicio: number };
  const itens: Item[] = [];
  const fixos: { t: { a: V3; b: V3; grupo: GrupoLuz }; doZ: boolean }[] = [];
  for (let i = 0; i < esquerda.length; i++) {
    fixos.push({ t: esquerda[i], doZ: cena.z.indicesEsquerda.includes(i) });
    if (direita[i]) fixos.push({ t: direita[i], doZ: false });
  }
  fixos.push({ t: travessa, doZ: false }, { t: espelho, doZ: false }, { t: sinuca, doZ: false });
  for (const { t, doZ } of fixos) {
    const r = t === espelho ? raio * 0.8 : raio;
    /* o LED comprido da bancada também não entra no piso: riscava o chão ao lado do zigue-zague, que é o protagonista */
    itens.push({ a: t.a, b: t.b, ra: r, rb: r, halo: 0.42, grupo: t.grupo, doZ, piso: t === sinuca || t === espelho ? 0 : 1, inicio: 0 });
  }
  /* a ponta de fora do primeiro tubo do Z passa 12 px do avatar além do traço do logo: no modo Z ela recua */
  const primeiro = itens.findIndex((it) => it.doZ);
  const pontaCheia: V3 = [...itens[primeiro].a];
  const pontaZ = pontaNoTraco(itens[primeiro].a, itens[primeiro].b);
  /* pedaços: o raio cresce com a distância até C2, então lá todos têm a mesma grossura do Z */
  const [qx, qy, qz, qw] = cam.quat;
  const frente: V3 = [-2 * (qx * qz + qw * qy), -2 * (qy * qz - qw * qx), -(1 - 2 * (qx * qx + qy * qy))];
  const fundura = (p: V3) => (p[0] - cam.pos[0]) * frente[0] + (p[1] - cam.pos[1]) * frente[1] + (p[2] - cam.pos[2]) * frente[2];
  const doZ = cena.z.indicesEsquerda.map((i) => esquerda[i]);
  const refer = fundura(doZ[1].a) * 0.5 + fundura(doZ[1].b) * 0.5;
  let letra = "";
  let ordem = -1;
  for (const p of cena.z.pedacos) {
    /* o nome do pedaço começa pela letra (m-1, m-2...): acendem na ordem de leitura */
    const nome = p.id.split("-")[0];
    if (nome !== letra) {
      letra = nome;
      ordem++;
    }
    const inicio = ordem * 0.1 + Number(p.id.split("-").pop()) * 0.018;
    for (let i = 1; i < p.pontos.length; i++) {
      const a = p.pontos[i - 1];
      const b = p.pontos[i];
      itens.push({ a, b, ra: (raio * fundura(a)) / refer, rb: (raio * fundura(b)) / refer, halo: 0.15, grupo: null, doZ: true, piso: 0, inicio });
    }
  }

  const n = itens.length;
  const A = new Float32Array(n * 4);
  const B = new Float32Array(n * 4);
  const forca = new Float32Array(n * 3);
  itens.forEach((it, i) => {
    A.set([...it.a, it.ra], i * 4);
    B.set([...it.b, it.rb], i * 4);
    forca[i * 3 + 1] = it.halo;
    forca[i * 3 + 2] = it.piso;
  });
  const geo = new InstancedBufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const atrA = new InstancedBufferAttribute(A, 4);
  geo.setAttribute("iA", atrA);
  let recuoAntes = 0;
  geo.setAttribute("iB", new InstancedBufferAttribute(B, 4));
  const atrForca = new InstancedBufferAttribute(forca, 3);
  atrForca.setUsage(DynamicDrawUsage);
  geo.setAttribute("iForca", atrForca);
  geo.instanceCount = n;

  const comunsTubo = { uTela: comuns.uTela, uExposicao: comuns.uExposicao, uRes: comuns.uRes, uPiso: comuns.uPiso };
  const matLuz = new ShaderMaterial({
    name: "tubo",
    vertexShader: VERTICE,
    fragmentShader: FRAGMENTO,
    uniforms: { ...comunsTubo, uPxMin: { value: 0.85 }, uBrilho: { value: 9 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const matHalo = new ShaderMaterial({
    name: "halo",
    vertexShader: VERTICE,
    fragmentShader: FRAGMENTO,
    defines: { HALO: "" },
    uniforms: { ...comunsTubo, uPxMin: { value: 0.85 }, uBrilho: { value: 1 } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const luzes = new Mesh(geo, matLuz);
  const halos = new Mesh(geo, matHalo);
  for (const m of [luzes, halos]) {
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
  }
  luzes.renderOrder = 10;
  halos.renderOrder = 11;
  const grupo = new Group();
  grupo.matrixAutoUpdate = false;
  grupo.add(luzes, halos);

  const luz: Record<GrupoLuz, number> = { frente: 0, fundo: 0, extra: 0 };
  const conta: Record<GrupoLuz, number> = { frente: 0, fundo: 0, extra: 0 };
  for (const it of itens) if (it.grupo) conta[it.grupo]++;

  return {
    grupo,
    luz,
    atualiza(vFrente, vFundo, vExtra, z, letras, vida, cheio) {
      const resto = 1 - 0.978 * suave(0.45, 1, z);
      luz.frente = luz.fundo = luz.extra = 0;
      let mudou = false;
      for (let i = 0; i < n; i++) {
        const it = itens[i];
        let v: number;
        if (it.grupo) {
          v = it.grupo === "frente" ? vFrente : it.grupo === "fundo" ? vFundo : vExtra;
          if (!it.doZ && it.grupo !== "extra") v *= resto;
          luz[it.grupo] += v / conta[it.grupo];
          /* o tubo que faz o Z apaga como os outros quando o logo enche, e volta com a sala na saída */
          if (it.doZ) v *= 1 - cheio * (1 - resto);
        } else {
          v = vida > 0 ? partida(letras - it.inicio) * vida * (1 - cheio) : 0;
        }
        if (Math.abs(forca[i * 3] - v) > 0.0015) {
          forca[i * 3] = v;
          mudou = true;
        }
      }
      const recuo = suave(0.55, 0.95, z);
      if (recuo !== recuoAntes) {
        recuoAntes = recuo;
        for (let k = 0; k < 3; k++) A[primeiro * 4 + k] = pontaCheia[k] + (pontaZ[k] - pontaCheia[k]) * recuo;
        atrA.needsUpdate = true;
        mudou = true;
      }
      if (mudou) atrForca.needsUpdate = true;
      return mudou;
    },
    dispose() {
      geo.dispose();
      matLuz.dispose();
      matHalo.dispose();
    },
  };
}
