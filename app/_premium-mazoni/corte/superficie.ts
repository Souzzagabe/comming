import * as THREE from "three";

/**
 * O "morro" onde o cabelo nasce: um paraboloide largo. Curvo o bastante para a luz correr
 * e para os fios do alto recortarem contra o preto. Unidade: centímetro.
 */
export const RX = 46;
export const RZ = 19;
/** comprimento do cabelo antes do corte, em cm */
export const COMP = 2.4;
/** altura guardada no mapa: 1.0 = ALT_MAX */
export const ALT_MAX = 2.9;
/** quanto fio sobra em cada pente, em cm (um pouco esticado para o degradê ler na tela) */
export const ALTURA_PENTE = { 3: 1.25, 2: 0.74, 1: 0.32, 0: 0.03 } as const;
/** altura real de um fio penteado com `sobra` cm: ele deita, então sobe menos do que mede */
export function altoDoFio(sobra: number) {
  const s = Math.min(1, sobra / COMP);
  return (0.8 - 0.42 * s) * s * COMP;
}

export const alturaBase = (x: number, z: number) => -(x * x) / (2 * RX) - (z * z) / (2 * RZ);

export function normalBase(x: number, z: number, alvo: THREE.Vector3) {
  return alvo.set(x / RX, 1, z / RZ).normalize();
}

/** Raio contra o paraboloide levantado em `h`. Devolve falso se passa por cima do horizonte. */
export function tocaBase(o: THREE.Vector3, d: THREE.Vector3, h: number, alvo: THREE.Vector3) {
  const a = (d.x * d.x) / (2 * RX) + (d.z * d.z) / (2 * RZ);
  const b = d.y + (o.x * d.x) / RX + (o.z * d.z) / RZ;
  const c = o.y - h + (o.x * o.x) / (2 * RX) + (o.z * o.z) / (2 * RZ);
  const q = b * b - 4 * a * c;
  if (q < 0) return false;
  const t = a < 1e-9 ? -c / b : (-b - Math.sqrt(q)) / (2 * a);
  if (!(t > 0)) return false;
  alvo.copy(d).multiplyScalar(t).add(o);
  return true;
}

/** Trechos de GLSL repetidos nos três materiais do cabelo. */
export const GLSL_BASE = /* glsl */ `
#define RX ${RX.toFixed(3)}
#define RZ ${RZ.toFixed(3)}
#define ALT_MAX ${ALT_MAX.toFixed(3)}
uniform sampler2D uMapa;
uniform vec4 uArea;      // x0, z0, 1/larg, 1/fundo
uniform vec4 uMaq;       // xz da lâmina, cos e sin do giro
uniform vec3 uMaqAlt;    // altura, presença 0..1, vibração
uniform vec3 uLuz;       // direção da luz principal (LED, de trás)
uniform float uTempo;
uniform float uEntrada;
uniform float uMaqEsc;   // tamanho da máquina
float alturaBase(vec2 p){ return -p.x*p.x/(2.0*RX) - p.y*p.y/(2.0*RZ); }
vec3 normalBase(vec2 p){ return normalize(vec3(p.x/RX, 1.0, p.y/RZ)); }
vec2 noMapa(vec2 p){ return (p - uArea.xy) * uArea.zw; }
// sombra do corpo da máquina: caixa macia no plano, presa ao giro dela
float sombraMaquina(vec2 p, float y){
  vec2 q = p - uMaq.xy - uLuz.xz * (-(uMaqAlt.x + 1.6 - y) * 0.55);
  vec2 m = vec2(q.x*uMaq.z - q.y*uMaq.w, q.x*uMaq.w + q.y*uMaq.z);
  float larg = 2.25 * uMaqEsc;
  float f = 1.3 + uMaqAlt.x * 0.9;
  float dx = abs(m.x) - larg;
  float dz = max(-m.y - 0.2, m.y - 15.0 * uMaqEsc);
  float longe = clamp(m.y / 15.0, 0.0, 1.0);
  f += longe * 3.5;
  float d = max(dx, dz);
  return 1.0 - uMaqAlt.y * (0.86 - 0.46*longe) * (1.0 - smoothstep(-f*0.55, f, d));
}
`;
