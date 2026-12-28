import * as THREE from "three";
import type { Passos } from "./fatia";
import { limita, mistura, sorteio, suave } from "./geo";
import { alturaBase, COMP, GLSL_BASE, normalBase } from "./superficie";

/** Mapa de altura do corte: R = quanto resta de cabelo, G = momento do desenho (0 = fora dele). */
export class MapaCorte {
  readonly textura: THREE.DataTexture;
  readonly dados: Uint8Array;
  readonly larg: number;
  readonly alt: number;
  readonly x0: number;
  readonly z0: number;
  readonly w: number;
  readonly d: number;
  readonly passo: number;
  private suja: [number, number, number, number] | null = null;
  /** mesmos dados, nunca vai inteira para a placa: é a origem do envio parcial */
  private fonte: THREE.DataTexture;
  private janela = new THREE.Box2();
  private canto = new THREE.Vector2();

  constructor(area: { x0: number; z0: number; x1: number; z1: number }, porCm: number) {
    this.x0 = area.x0;
    this.z0 = area.z0;
    this.w = area.x1 - area.x0;
    this.d = area.z1 - area.z0;
    this.passo = 1 / porCm;
    this.larg = Math.min(2048, Math.ceil(this.w * porCm));
    this.alt = Math.min(2048, Math.ceil(this.d * porCm));
    this.dados = new Uint8Array(this.larg * this.alt * 2);
    new Uint16Array(this.dados.buffer).fill(0x00ff); // R cheio, G zero
    this.textura = new THREE.DataTexture(this.dados, this.larg, this.alt, THREE.RGFormat, THREE.UnsignedByteType);
    this.textura.minFilter = THREE.LinearFilter;
    this.textura.magFilter = THREE.LinearFilter;
    this.textura.unpackAlignment = 1;
    this.textura.needsUpdate = true;
    this.fonte = new THREE.DataTexture(this.dados, this.larg, this.alt, THREE.RGFormat, THREE.UnsignedByteType);
  }

  /** marca as linhas (e colunas) que mudaram */
  linhas(a: number, b: number, c = 0, d = this.larg - 1) {
    const s = this.suja;
    if (!s) this.suja = [a, b, c, d];
    else {
      s[0] = Math.min(s[0], a);
      s[1] = Math.max(s[1], b);
      s[2] = Math.min(s[2], c);
      s[3] = Math.max(s[3], d);
    }
  }

  /** mapa que ainda não foi para a placa: ele já sobe inteiro, não precisa do envio parcial */
  estreia() {
    this.suja = null;
  }

  /** traz o corte de outro mapa, ponto a ponto do morro: mudar o formato da tela não apaga o que a pessoa fez */
  *herda(m: MapaCorte): Passos<void> {
    for (let j = 0; j < this.alt; j++) {
      if (j % 8 === 0) yield;
      const v = Math.floor(((this.z0 + ((j + 0.5) / this.alt) * this.d - m.z0) / m.d) * m.alt);
      if (v < 0 || v >= m.alt) continue;
      for (let i = 0; i < this.larg; i++) {
        const c = Math.floor(((this.x0 + ((i + 0.5) / this.larg) * this.w - m.x0) / m.w) * m.larg);
        if (c < 0 || c >= m.larg) continue;
        const k = (j * this.larg + i) * 2;
        const q = (v * m.larg + c) * 2;
        this.dados[k] = m.dados[q];
        this.dados[k + 1] = m.dados[q + 1];
      }
    }
  }

  /** manda para a placa só o retângulo que mudou */
  envia(renderer: THREE.WebGLRenderer) {
    if (!this.suja) return;
    const [a, b, c, d] = this.suja;
    this.suja = null;
    this.janela.min.set(c, a);
    this.janela.max.set(d + 1, b + 1);
    renderer.copyTextureToTexture(this.fonte, this.textura, this.janela, this.canto.set(c, a));
  }

  le(x: number, z: number) {
    const i = limita(Math.floor(((x - this.x0) / this.w) * this.larg), 0, this.larg - 1);
    const j = limita(Math.floor(((z - this.z0) / this.d) * this.alt), 0, this.alt - 1);
    return this.dados[(j * this.larg + i) * 2] / 255;
  }

  dispose() {
    this.textura.dispose();
    this.fonte.dispose();
  }
}

export interface UniformesCabelo {
  [nome: string]: THREE.IUniform;
  uMapa: THREE.IUniform<THREE.Texture | null>;
  uArea: THREE.IUniform<THREE.Vector4>;
  uMaq: THREE.IUniform<THREE.Vector4>;
  uMaqAlt: THREE.IUniform<THREE.Vector3>;
  uLuz: THREE.IUniform<THREE.Vector3>;
  uTempo: THREE.IUniform<number>;
  uEntrada: THREE.IUniform<number>;
  uMaqEsc: THREE.IUniform<number>;
  uBalanco: THREE.IUniform<number>;
  uPx: THREE.IUniform<number>;
  uVarre: THREE.IUniform<number>;
  uRaiz: THREE.IUniform<THREE.Color>;
  uFio: THREE.IUniform<THREE.Color>;
  uClaro: THREE.IUniform<THREE.Color>;
  uFrio: THREE.IUniform<THREE.Color>;
  uPele: THREE.IUniform<THREE.Color>;
}

export function criaUniformes(): UniformesCabelo {
  return {
    uMapa: { value: null },
    uArea: { value: new THREE.Vector4() },
    uMaq: { value: new THREE.Vector4(0, 0, 1, 0) },
    uMaqAlt: { value: new THREE.Vector3(3, 0, 0) },
    uLuz: { value: new THREE.Vector3(-0.42, 0.62, -0.66).normalize() },
    uTempo: { value: 0 },
    uEntrada: { value: 1 },
    uMaqEsc: { value: 0.8 },
    uBalanco: { value: 1 },
    uPx: { value: 0.001 },
    uVarre: { value: -1 },
    uRaiz: { value: new THREE.Color("#080605") },
    uFio: { value: new THREE.Color("#1a130e") },
    uClaro: { value: new THREE.Color("#3c2b1f") },
    uFrio: { value: new THREE.Color("#dfe9ff") },
    uPele: { value: new THREE.Color("#a07e69") },
  };
}

/** Luz do fio (Kajiya-Kay por vértice): barata e já dá o brilho que corre pelo cabelo. */
const GLSL_LUZ = /* glsl */ `
uniform vec3 uRaiz, uFio, uClaro, uFrio;
/** mechas largas: o contorno e a faixa de cima acendem em grupos de fios, nunca por igual */
float mechaLuz(vec2 p){
  float q = p.x + 0.35*p.y;
  float a = sin(q*1.35 + 2.0*sin(p.y*0.55 + 0.7)) * 0.5 + sin(q*3.9 + 1.3 + p.y*0.8) * 0.32 + sin(q*9.7 + p.y*2.1) * 0.18;
  return smoothstep(-0.05, 0.75, a);
}
vec3 luzFio(vec3 T, vec3 V, vec3 N, float tom, float oclusao, float sombra, float mecha){
  vec3 L = uLuz;
  float tl = dot(T, L);
  float difusa = sqrt(max(0.0, 1.0 - tl*tl));
  float frente = clamp(dot(N, L)*0.65 + 0.42, 0.0, 1.0);
  float th = dot(T, normalize(L + V));
  vec3 cor = mix(uFio, uClaro, tom);
  vec3 c = cor * (0.36 + 1.45*difusa*frente*sombra);
  // duas faixas de brilho que acompanham a curva da cabeça; cada fio desvia um tico.
  // a primeira tem a cor da luz, a segunda atravessa o fio e volta castanha
  float d1 = (th - 0.06 - (tom - 0.5)*0.16) / 0.06;
  float d2 = (th + 0.32 + (tom - 0.5)*0.26) / 0.17;
  float rasante = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  float longe = 1.0 - 0.82*smoothstep(0.55, 0.86, rasante);
  c += vec3(0.90, 0.80, 0.71) * exp(-d1*d1) * (0.045 + 0.50*tom*tom) * (0.45 + 0.7*mecha) * longe * frente * sombra;
  c += vec3(0.58, 0.40, 0.28) * exp(-d2*d2) * (0.035 + 0.25*tom*tom) * (0.6 + 0.5*mecha) * frente * sombra;
  // contorno fino dos tubos no alto da cabeça
  float contra = pow(rasante, 9.0);
  c += uFrio * contra * 0.205 * (0.10 + 1.5*mecha*(0.35 + 0.9*tom)) * difusa * sombra;
  // luz quente e fraca de quem está na frente: a metade de baixo não some no preto
  vec3 F = vec3(0.12, 0.52, 0.846);
  float tf = dot(T, normalize(F + V));
  float praFrente = smoothstep(0.35, 0.98, dot(N, F));
  float d3 = (tf - 0.10 - (tom - 0.5)*0.3) / 0.30;
  c += vec3(1.0, 0.83, 0.69) * praFrente * sombra * (exp(-d3*d3) * (0.008 + 0.052*tom*tom) + 0.0032);
  return mix(uRaiz*0.35, c, oclusao);
}
`;

const VERTICE_FIO = /* glsl */ `
${GLSL_BASE}
${GLSL_LUZ}
uniform float uBalanco, uPx;
uniform vec3 uPele;
attribute vec2 aBase;
attribute vec2 aLado;
attribute vec4 aSorte;
varying vec3 vCor;
#define COMP ${COMP.toFixed(3)}
void main(){
  vec2 noM = noMapa(aBase);
  float h = textureLod(uMapa, noM, 0.0).r;
  float L = COMP * (0.74 + 0.42*aSorte.x);
  float resta = h > 0.997 ? L : min(L, h*ALT_MAX*(0.95 + 0.1*aSorte.y));
  resta *= uEntrada;
  float s = position.y * resta / L;           // o fio não encolhe: a ponta some, como num corte
  vec3 N = normalBase(aBase);
  vec2 lat = aLado * L;
  // vento quase nada, mais o sopro da máquina
  float fase = aBase.x*0.45 + aBase.y*0.6 + aSorte.w*1.6;
  lat += uBalanco * vec2(sin(uTempo*1.15 + fase), cos(uTempo*0.9 + fase*1.3)) * 0.045 * L;
  vec2 rel = aBase - uMaq.xy;
  float perto = exp(-dot(rel, rel)*0.075) * uMaqAlt.y * smoothstep(2.4, 0.2, uMaqAlt.x);
  lat += normalize(rel + 1e-3) * perto * 0.30 * L;
  lat.x += sin(uTempo*210.0 + aSorte.w*40.0) * perto * uMaqAlt.z * 0.05;
  vec3 lado3 = vec3(lat.x, 0.0, lat.y);
  lado3 -= N * dot(N, lado3);
  float sobe = L * (0.8 - 0.42*s);
  vec3 p = vec3(aBase.x, alturaBase(aBase), aBase.y) + N*(sobe*s) + lado3*s*s;
  vec3 T = normalize(N*(L*(0.8 - 0.84*s)) + lado3*(2.0*s) + 1e-4);
  vec3 V = cameraPosition - p;
  float dist = length(V);
  V /= dist;
  vec3 lat3 = normalize(cross(T, V));
  float larg = (0.0085 + 0.0070*aSorte.z) * (1.0 - 0.72*s*s*s);
  // rente à pele o fio vira ponto: mais fino e menos preto, para somar em sombra lisa
  float curto = 1.0 - smoothstep(0.18, 1.1, resta);
  larg = max(larg * (1.0 - 0.35*curto), uPx*dist*0.55*(1.0 - 0.18*curto));
  p += lat3 * position.x * larg;

  // profundidade dentro do cabelo: raiz escura, topo aceso
  float cs = min(resta/L, 0.94);
  float altura = (0.8 - 0.42*s)*s*L;
  float topo = (0.8 - 0.42*cs)*cs*L;
  float fundo = max(0.0, topo - altura);
  float vizinho = textureLod(uMapa, noM + uLuz.xz*vec2(1.15)*uArea.zw, 0.0).r;
  float parede = max(0.0, min(COMP*0.95, vizinho*ALT_MAX)*0.42 - altura - 0.12);
  float sombra = exp(-parede*1.5) * sombraMaquina(aBase, altura);
  // na beira do que já foi raspado a luz entra por baixo: a raiz aparece, com pele no meio
  float oposto = textureLod(uMapa, noM - uLuz.xz*vec2(1.3)*uArea.zw, 0.0).r;
  float beira = (1.0 - smoothstep(0.22, 0.85, min(vizinho, oposto))) * smoothstep(0.5, 0.9, h);
  float oclusao = exp(-fundo*(3.4 - 2.3*beira));
  vCor = luzFio(T, V, normalize(N + lado3*0.12), aSorte.y, oclusao, sombra, mechaLuz(aBase));
  vCor *= 0.82 + 0.36*step(0.0, position.x);
  vCor = mix(vCor, uPele*(0.035 + 0.10*sombra), curto*0.62);
  vCor += uPele * beira * sombra * (1.0 - smoothstep(0.05, 0.55, s)) * 0.10;
  // corte fresco: a ponta reta pega luz
  vCor += uFrio * 0.035 * step(0.98, position.y) * step(h, 0.99) * sombra;
  // pentes 3 e 2: cabelo curto em pé tem que ler como cabelo, com luz nas pontas
  float baixo = (1.0 - smoothstep(0.52, 0.80, h)) * smoothstep(0.36, 0.80, resta);
  float acesa = clamp(dot(N, uLuz)*0.72 + 0.34, 0.0, 1.0) * sombra * baixo;
  vCor += vec3(0.88, 0.84, 0.80) * acesa * smoothstep(0.5, 1.0, position.y) * (0.026 + 0.17*aSorte.y*aSorte.y) * (0.45 + 0.75*mechaLuz(aBase));
  vCor += uPele * acesa * (0.03 + 0.05*position.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const FRAGMENTO_FIO = /* glsl */ `
varying vec3 vCor;
void main(){
  gl_FragColor = vec4(vCor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const VERTICE_BASE = /* glsl */ `
${GLSL_BASE}
varying vec2 vP;
varying vec3 vMundo;
void main(){
  vP = position.xz;
  vec3 p = vec3(position.x, alturaBase(position.xz), position.z);
  vMundo = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const FRAGMENTO_BASE = /* glsl */ `
${GLSL_BASE}
uniform vec3 uPele, uRaiz, uFrio;
uniform sampler2D uPoros;
uniform float uVarre;
#define COMP ${COMP.toFixed(3)}
varying vec2 vP;
varying vec3 vMundo;
void main(){
  vec2 m = noMapa(vP);
  vec2 hg = texture(uMapa, m).rg;
  float h = hg.r * ALT_MAX;
  vec3 N = normalBase(vP);
  vec3 V = normalize(cameraPosition - vMundo);
  vec3 poro = texture(uPoros, vP*0.21).rgb;
  // altura dos vizinhos na direção da luz: a parede de cabelo faz sombra no raspado
  float s1 = texture(uMapa, m + uLuz.xz*0.35*uArea.zw).r * ALT_MAX;
  float s2 = texture(uMapa, m + uLuz.xz*0.95*uArea.zw).r * ALT_MAX;
  float s3 = texture(uMapa, m - uLuz.xz*0.30*uArea.zw).r * ALT_MAX;
  float par = max(0.0, min(s1, COMP) - h)*0.36 + max(0.0, min(s2, COMP) - h - 0.35)*0.24 + max(0.0, min(s3, COMP) - h)*0.2;
  float sombra = exp(-par*1.3) * sombraMaquina(vP, 0.0);
  // sombra de barba: quanto mais comprido o fio, menos pele aparece, sem degrau
  // no pente 3 ainda se vê um tico de couro entre os fios; no cabelo inteiro, nada
  float hc = max(0.0, h - 0.012);
  float cobre = 1.0 - exp(-1.15*(1.0 - exp(-hc*4.0)) - 0.05*hc - 0.25*pow(hc, 2.6) - 0.36*smoothstep(0.35, 0.78, hc));
  cobre = clamp(cobre + (poro.r - 0.30)*0.34*(1.0 - cobre)*smoothstep(0.008, 0.05, h), 0.0, 1.0);
  // perto do que foi raspado o cabelo abre e deixa ver o couro na raiz
  float beira = (1.0 - smoothstep(0.35, 1.7, min(min(s1, s2), min(s3, texture(uMapa, m - uLuz.xz*1.1*uArea.zw).r * ALT_MAX)))) * smoothstep(0.6, 1.6, h);
  cobre *= 1.0 - 0.42*beira;
  vec3 pele = uPele * (0.90 + 0.20*(poro.g - 0.5));
  float dif = clamp(dot(N, uLuz)*0.72 + 0.34, 0.0, 1.0);
  vec3 H = normalize(uLuz + V);
  float esp = pow(max(0.0, dot(normalize(N + (poro.b-0.5)*0.22), H)), 22.0);
  vec3 c = pele * (0.10 + 1.18*dif*sombra) * vec3(0.96,0.99,1.05);
  c += uFrio * esp * 0.10 * sombra;
  c *= mix(1.0, 0.62, smoothstep(0.4, 1.3, h)); // mais fundo, menos luz chega
  c = mix(c, uRaiz*0.45, cobre);
  // luz correndo pelo desenho quando ele termina: clareia a própria pele, sem mudar o tom
  float t = hg.g;
  float noDesenho = step(0.012, t) * (1.0 - smoothstep(0.02, 0.20, h));
  float onda = exp(-abs(t - uVarre)*9.0) * step(-0.5, uVarre);
  c *= 1.0 + 0.6 * noDesenho * onda;
  gl_FragColor = vec4(c * uEntrada, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function* texturaPoros(): Passos<THREE.DataTexture> {
  const n = 256;
  const r = sorteio(77);
  const d = new Uint8Array(n * n * 4);
  const a = new Float32Array(n * n);
  const b = new Float32Array(n * n);
  // poros em grade tremida, para não formar bolos
  const cel = 5;
  for (let j = 0; j < n; j += cel) {
    if (j % 25 === 0) yield;
    for (let i = 0; i < n; i += cel) {
      const x = i + r() * cel;
      const y = j + r() * cel;
      const raio = 0.8 + r() * 0.7;
      for (let q = -2; q <= 2; q++)
        for (let p = -2; p <= 2; p++) {
          const X = Math.floor(x) + p;
          const Y = Math.floor(y) + q;
          const v = Math.max(0, 1 - Math.hypot(X + 0.5 - x, Y + 0.5 - y) / raio);
          const k = ((Y + n) % n) * n + ((X + n) % n);
          a[k] = Math.max(a[k], v);
        }
    }
  }
  yield;
  for (let i = 0; i < n * n; i++) b[i] = r();
  // média de s × s vizinhos em duas passadas: primeiro as linhas, depois as colunas
  const emLinha = (s: number) => {
    const t = new Float64Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let p = 0; p < s; p++) t[y * n + x] += b[y * n + ((x + p) % n)];
    return t;
  };
  const media = (t: Float64Array, x: number, y: number, s: number) => {
    let m = 0;
    for (let q = 0; q < s; q++) m += t[((y + q) % n) * n + x];
    return m / (s * s);
  };
  yield;
  const l7 = emLinha(7);
  yield;
  const l2 = emLinha(2);
  for (let y = 0; y < n; y++) {
    if (y % 16 === 0) yield;
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4;
      d[k] = a[y * n + x] * 255;
      d[k + 1] = limita(0.5 + (media(l7, x, y, 7) - 0.5) * 4, 0, 1) * 255;
      d[k + 2] = media(l2, x, y, 2) * 255;
      d[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** ruído de valor simples, só para pentear o cabelo */
function ruido(semente: number) {
  const r = sorteio(semente);
  const n = 64;
  const v = Float32Array.from({ length: n * n }, () => r());
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const a = fx * fx * (3 - 2 * fx);
    const b = fy * fy * (3 - 2 * fy);
    const g = (i: number, j: number) => v[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
    return mistura(mistura(g(xi, yi), g(xi + 1, yi), a), mistura(g(xi, yi + 1), g(xi + 1, yi + 1), a), b) * 2 - 1;
  };
}

export interface MateriaisCabelo {
  fio: THREE.ShaderMaterial;
  pele: THREE.ShaderMaterial;
  dispose(): void;
}

/** Fio e couro cabeludo: servem para qualquer plantio, então ficam quando a tela muda de formato. */
export function* passosMateriais(u: UniformesCabelo): Passos<MateriaisCabelo> {
  const poros = yield* texturaPoros();
  const fio = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTICE_FIO, fragmentShader: FRAGMENTO_FIO, side: THREE.DoubleSide });
  const pele = new THREE.ShaderMaterial({
    // cada valor é o mesmo objeto de `u`: mudou lá, mudou aqui
    uniforms: { ...u, uPoros: { value: poros } },
    vertexShader: VERTICE_BASE,
    fragmentShader: FRAGMENTO_BASE,
  });
  return {
    fio,
    pele,
    dispose() {
      fio.dispose();
      pele.dispose();
      poros.dispose();
    },
  };
}

export interface CampoCabelo {
  grupo: THREE.Group;
  geometria: THREE.InstancedBufferGeometry;
  fios: number;
  dispose(): void;
}

/** Planta os fios só onde a câmera vê, da frente para o fundo (o z-buffer descarta o resto). */
export function* passosCabelo(
  mat: MateriaisCabelo,
  camera: THREE.PerspectiveCamera,
  area: { x0: number; z0: number; x1: number; z1: number },
  quantos: number,
  segmentos: number,
  redemoinho: { x: number; z: number },
): Passos<CampoCabelo> {
  const r = sorteio(2026);
  const n1 = ruido(5);
  const n2 = ruido(9);
  const w = area.x1 - area.x0;
  const d = area.z1 - area.z0;
  const vista = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const p = new THREE.Vector3();
  const N = new THREE.Vector3();
  const V = new THREE.Vector3();
  // a câmera pode mudar entre uma fatia e outra: vale a do começo
  const olho = camera.position.clone();
  const dRef = olho.length();
  // peso: perto do horizonte os fios se amontoam na tela, então planta menos
  const peso = (x: number, z: number) => {
    const y = alturaBase(x, z);
    V.set(olho.x - x, olho.y - y, olho.z - z);
    const dist = V.length();
    const frente = normalBase(x, z, N).dot(V) / dist;
    if (frente < -0.34) return 0;
    p.set(x, y + 0.7, z).applyMatrix4(vista);
    if (Math.abs(p.x) > 1.09 || p.y < -1.2 || p.y > 1.25) return 0;
    const k = dRef / dist;
    return limita((frente * 0.8 + 0.42) * k * k, 0.34, 1.25);
  };
  let soma = 0;
  const am = 70;
  for (let j = 0; j < am; j++) {
    if (j % 4 === 0) yield;
    for (let i = 0; i < am; i++) soma += peso(area.x0 + ((i + 0.5) / am) * w, area.z0 + ((j + 0.5) / am) * d);
  }
  const areaUtil = (soma / (am * am)) * w * d;
  const passo = Math.sqrt((areaUtil * 1.25) / quantos);
  const bases = new Float32Array(quantos * 2);
  const lados = new Int16Array(quantos * 2);
  const sortes = new Uint8Array(quantos * 4);
  let k = 0;
  let covas = 0;
  const cel = 0.62;
  const centro = (i: number, j: number, eixo: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7 + eixo * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let z = area.z1; z > area.z0 && k < quantos; z -= passo) {
    for (let x = area.x0; x < area.x1 && k < quantos; x += passo) {
      if ((covas++ & 127) === 0) yield;
      const X = x + r() * passo;
      const Z = z - r() * passo;
      if (r() * 1.25 > peso(X, Z)) continue;
      // penteado para a frente e para a direita; só perto do redemoinho os fios abrem em espiral
      const rx = X - redemoinho.x;
      const rz = Z - redemoinho.z;
      const dist = Math.hypot(rx, rz) + 0.01;
      const solto = Math.exp(-dist / 5.5);
      const gira = 0.9 * solto + 0.06;
      let ang = Math.atan2((rz / dist) * solto + 0.86 * (1 - solto), (rx / dist) * solto + 0.5 * (1 - solto));
      ang += gira + n1(X * 0.07, Z * 0.07) * 0.3 + n2(X * 0.4, Z * 0.4) * 0.05 + (r() - 0.5) * 0.12;
      const deita = (0.8 + 0.1 * n1(X * 0.12 + 9, Z * 0.12) + (r() - 0.5) * 0.14) * suave(-0.6, 2.4, dist);
      let lx = Math.cos(ang) * deita;
      let lz = Math.sin(ang) * deita;
      // mechas: as pontas se procuram
      const ci = Math.floor(X / cel);
      const cj = Math.floor(Z / cel);
      const mx = (ci + 0.15 + 0.7 * centro(ci, cj, 1)) * cel - X;
      const mz = (cj + 0.15 + 0.7 * centro(ci, cj, 2)) * cel - Z;
      const junta = 0.2 * (0.4 + 0.6 * centro(ci, cj, 3));
      lx += (mx * junta) / COMP;
      lz += (mz * junta) / COMP;
      bases[k * 2] = X;
      bases[k * 2 + 1] = Z;
      lados[k * 2] = limita(lx, -1, 1) * 32767;
      lados[k * 2 + 1] = limita(lz, -1, 1) * 32767;
      sortes[k * 4] = limita(0.25 + 0.5 * centro(ci, cj, 4) + (r() - 0.5) * 0.5, 0, 1) * 255;
      sortes[k * 4 + 1] = limita(0.72 * r() + 0.28 * centro(ci, cj, 5), 0, 1) * 255;
      sortes[k * 4 + 2] = r() * 255;
      sortes[k * 4 + 3] = r() * 255;
      k++;
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  const vert = new Float32Array((segmentos + 1) * 2 * 3);
  const idx: number[] = [];
  for (let i = 0; i <= segmentos; i++) {
    vert.set([-1, i / segmentos, 0, 1, i / segmentos, 0], i * 6);
    if (i < segmentos) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(vert, 3));
  geo.setIndex(idx);
  geo.setAttribute("aBase", new THREE.InstancedBufferAttribute(bases.subarray(0, k * 2), 2));
  geo.setAttribute("aLado", new THREE.InstancedBufferAttribute(lados.subarray(0, k * 2), 2, true));
  geo.setAttribute("aSorte", new THREE.InstancedBufferAttribute(sortes.subarray(0, k * 4), 4, true));
  geo.instanceCount = k;
  const malha = new THREE.Mesh(geo, mat.fio);
  malha.frustumCulled = false;
  malha.renderOrder = 1;

  yield;
  const chao = new THREE.PlaneGeometry(w, d, 40, 56);
  chao.rotateX(-Math.PI / 2);
  chao.translate((area.x0 + area.x1) / 2, 0, (area.z0 + area.z1) / 2);
  const base = new THREE.Mesh(chao, mat.pele);
  base.frustumCulled = false;
  base.renderOrder = 2;
  const grupo = new THREE.Group();
  grupo.add(malha, base);
  return {
    grupo,
    geometria: geo,
    fios: k,
    dispose() {
      geo.dispose();
      chao.dispose();
    },
  };
}

/* ------------------------------------------------------------------ mechas que caem */

const VERTICE_MECHA = /* glsl */ `
${GLSL_BASE}
${GLSL_LUZ}
uniform float uPx;
attribute vec3 aTang;
attribute vec3 aInfo;     // lado, largura, tom
varying vec3 vCor;
void main(){
  mat4 M = modelMatrix * instanceMatrix;
  vec3 p = (M * vec4(position, 1.0)).xyz;
  vec3 T = normalize(mat3(M) * aTang);
  vec3 V = cameraPosition - p;
  float dist = length(V);
  V /= dist;
  float esc = length(mat3(M)[0]);
  float larg = max(aInfo.y * esc, uPx*dist*0.36 * smoothstep(0.02, 0.5, esc));
  p += normalize(cross(T, V)) * aInfo.x * larg;
  float s = sombraMaquina(p.xz, p.y - alturaBase(p.xz));
  vCor = luzFio(T, V, normalize(V*0.4 + vec3(0.0,1.0,0.0)), aInfo.z, 0.95, s, 0.5) * (0.85 + 0.3*step(0.0, aInfo.x));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

interface Mecha {
  viva: boolean;
  p: THREE.Vector3;
  v: THREE.Vector3;
  q: THREE.Quaternion;
  giro: THREE.Vector3;
  escala: number;
  idade: number;
  parada: number;
}

export class Mechas {
  readonly malha: THREE.InstancedMesh;
  private lista: Mecha[] = [];
  private prox = 0;
  private r = sorteio(31);
  private vivas = 0;
  private m = new THREE.Matrix4();
  private e = new THREE.Vector3();
  private dq = new THREE.Quaternion();
  private n = new THREE.Vector3();

  constructor(u: UniformesCabelo, quantas: number) {
    const geo = this.geometria();
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTICE_MECHA, fragmentShader: FRAGMENTO_FIO, side: THREE.DoubleSide });
    this.malha = new THREE.InstancedMesh(geo, mat, quantas);
    this.malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.malha.frustumCulled = false;
    this.malha.renderOrder = 0;
    this.malha.count = 0;
    for (let i = 0; i < quantas; i++)
      this.lista.push({ viva: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), giro: new THREE.Vector3(), escala: 1, idade: 0, parada: 0 });
  }

  /** uma apara: um fio só, curto e quase reto. Cada um cai por conta própria, então nunca vira tufo */
  private geometria() {
    const seg = 3;
    const pos: number[] = [];
    const tan: number[] = [];
    const inf: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * 2 - 1;
      for (const l of [-1, 1]) {
        pos.push(t * 0.27, 0.04 * (1 - t * t), 0);
        tan.push(1, -0.296 * t, 0);
        inf.push(l, 0.0055 * (1 - 0.7 * Math.abs(t) ** 3), 0.4);
      }
      const o = i * 2;
      if (i < seg) idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aTang", new THREE.Float32BufferAttribute(tan, 3));
    g.setAttribute("aInfo", new THREE.Float32BufferAttribute(inf, 3));
    g.setIndex(idx);
    return g;
  }

  solta(x: number, y: number, z: number, vx: number, vz: number, escala: number) {
    const m = this.lista[this.prox];
    this.prox = (this.prox + 1) % this.lista.length;
    const r = this.r;
    if (!m.viva) this.vivas++;
    m.viva = true;
    m.p.set(x, y, z);
    m.v.set(vx * 0.2 + (r() - 0.5) * 11, 5 + r() * 10, vz * 0.2 + (r() - 0.2) * 11);
    m.q.set(r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    m.giro.set((r() - 0.5) * 16, (r() - 0.5) * 16, (r() - 0.5) * 16);
    m.escala = escala * (0.55 + r() * 0.8);
    m.idade = 0;
    m.parada = 0;
  }

  limpa() {
    for (const m of this.lista) m.viva = false;
    this.vivas = 0;
    this.malha.count = 0;
  }

  get ativas() {
    return this.vivas;
  }

  /** gravidade, ar, pouso no cabelo e escorregada morro abaixo até sumir */
  passo(dt: number, altura: (x: number, z: number) => number, bordaZ: number) {
    if (!this.vivas) {
      this.malha.count = 0;
      return;
    }
    let k = 0;
    const arr = this.malha.instanceMatrix;
    for (const m of this.lista) {
      if (!m.viva) continue;
      m.idade += dt;
      m.v.y -= 105 * dt;
      const ar = Math.exp(-1.9 * dt);
      m.v.multiplyScalar(ar);
      // fio é leve: a queda tem velocidade máxima
      if (m.v.y < -26) m.v.y = -26;
      m.p.addScaledVector(m.v, dt);
      const chao = alturaBase(m.p.x, m.p.z) + altura(m.p.x, m.p.z) * 0.86 + 0.1 * m.escala;
      let giro = 1;
      if (m.p.y < chao) {
        m.p.y = chao;
        normalBase(m.p.x, m.p.z, this.n);
        const vn = m.v.dot(this.n);
        if (vn < 0) m.v.addScaledVector(this.n, -vn * 1.12);
        // escorrega para fora e para perto da câmera
        m.v.x += (this.n.x * 34 + m.p.x * 0.5) * dt;
        m.v.z += (this.n.z * 40 + 17) * dt;
        m.v.multiplyScalar(Math.exp(-3.4 * dt));
        m.parada += dt;
        giro = 0.16;
      }
      this.e.copy(m.giro).multiplyScalar(dt * giro);
      this.dq.set(this.e.x * 0.5, this.e.y * 0.5, this.e.z * 0.5, 1).normalize();
      m.q.premultiply(this.dq);
      const some = (1 - suave(0.1, 0.6, m.parada)) * (1 - suave(1.7, 2.4, m.idade));
      if (some <= 0.02 || m.p.z > bordaZ + 3) {
        m.viva = false;
        this.vivas--;
        continue;
      }
      const esc = m.escala * some * suave(0, 0.08, m.idade);
      this.e.set(esc, esc, esc);
      this.m.compose(m.p, m.q, this.e);
      this.m.toArray(arr.array, k * 16);
      k++;
    }
    this.malha.count = k;
    arr.clearUpdateRanges();
    arr.addUpdateRange(0, k * 16);
    arr.needsUpdate = true;
  }

  dispose() {
    this.malha.geometry.dispose();
    (this.malha.material as THREE.Material).dispose();
    this.malha.dispose();
  }
}

