/**
 * Porcelanato preto brilhante. O salão é desenhado de novo de cabeça para baixo (câmera espelhada no plano
 * y = 0) numa imagem de meia resolução ou menos; o piso lê essa imagem com o desnível mínimo de cada placa,
 * que é o que quebra o reflexo dos tubos nas juntas, como na foto. Nada existe abaixo do piso, então o
 * recorte no plano já sai certo sem plano oblíquo.
 */
import {
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  PerspectiveCamera,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";
import { GLSL_ENV, GLSL_LUZ, GLSL_SAIDA, VERTICE_SALAO, type Comuns } from "./sombreador";
import type { V2 } from "./tipos";

/** camada dos objetos que aparecem no reflexo do piso */
export const CAMADA_REFLEXO = 1;

const FRAGMENTO = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vUv1;
  varying vec3 vPos;
  varying vec3 vN;
  uniform sampler2D uRefl;
  uniform vec2 uReflPx;
  uniform float uReflGanho;
  uniform vec2 uRes;
  uniform float uFocal;
  #ifdef TEM_MAPA
    uniform sampler2D uMapa;
    uniform vec2 uRepete;
  #endif
  ${GLSL_SAIDA}
  ${GLSL_LUZ}
  ${GLSL_ENV}
  vec2 acaso(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  void main() {
    vec2 placa = vUv / 1.2;
    vec2 id = floor(placa);
    vec2 borda = abs(fract(placa) - 0.5) * 1.2;
    vec2 px = fwidth(vUv);
    vec2 junta = smoothstep(vec2(0.5985) - px, vec2(0.5985) + px * 0.5, borda);
    float rejunte = max(junta.x * min(1.0, 0.003 / px.x), junta.y * min(1.0, 0.003 / px.y));
    #ifdef TEM_MAPA
      vec3 alb = texture2D(uMapa, vUv * uRepete).rgb;
    #else
      vec3 alb = mix(vec3(0.012, 0.012, 0.0135), vec3(0.05), rejunte);
    #endif
    vec3 v = cameraPosition - vPos;
    float dist = length(v);
    v /= dist;
    vec3 e = irradiancia(vUv1);
    vec3 cor = alb * e;

    /* cada placa assentada com um tombo próprio + ondulação leve do porcelanato */
    vec2 tombo = (acaso(id + 7.0) - 0.5) * 0.0105;
    tombo += 0.0011 * vec2(sin(vUv.x * 5.1 + vUv.y * 2.3), sin(vUv.y * 4.3 - vUv.x * 3.1));
    vec2 uvr = gl_FragCoord.xy / uRes;
    uvr.x = 1.0 - uvr.x;
    /* inclinação lateral desloca em x, a de frente desloca em y */
    uvr += vec2(-tombo.x, tombo.y) * uFocal;
    /* perto da câmera é espelho; de longe o porcelanato espalha: mipmap maior e as quatro leituras mais abertas */
    float lod = clamp((dist - 0.9) * 0.22, 0.0, 1.6) + rejunte * 2.0;
    vec2 raio = uReflPx * exp2(lod) * 0.55;
    vec3 r = textureLod(uRefl, uvr + raio * vec2(-0.5, -0.9), lod).rgb;
    r += textureLod(uRefl, uvr + raio * vec2(0.5, 0.9), lod).rgb;
    r += textureLod(uRefl, uvr + raio * vec2(0.9, -0.5), lod).rgb;
    r += textureLod(uRefl, uvr + raio * vec2(-0.9, 0.5), lod).rgb;
    r *= 0.25;
    float nv = clamp(v.y, 0.0, 1.0);
    float fr = 0.045 + 0.955 * pow(1.0 - nv, 5.0);
    fr *= 1.0 - rejunte * 0.75;
    cor = cor * ESCURO + r * fr * uReflGanho;
    gl_FragColor = vec4(saida(cor), 1.0);
  }
`;

export interface Piso {
  material: ShaderMaterial;
  /** tamanho da tela em pixels do canvas e fração do reflexo (0,5 = metade) */
  tamanho(w: number, h: number, fracao: number): void;
  /** redesenha o reflexo visto por `cam` */
  desenha(renderer: WebGLRenderer, cena: Scene, cam: PerspectiveCamera): void;
  dispose(): void;
}

export function criaPiso(comuns: Comuns, luz: Texture | null, mapa: Texture | null, repete: V2): Piso {
  const alvo = new WebGLRenderTarget(4, 4, {
    type: HalfFloatType,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
  });
  const uReflPx = { value: new Vector2(0.25, 0.25) };
  const uFocal = { value: 1 };
  /* o preto do piso é o que faz o tubo refletido ler branco */
  const defines: Record<string, string> = { ESCURO: "0.6" };
  if (mapa) defines.TEM_MAPA = "";
  const material = new ShaderMaterial({
    name: "piso",
    vertexShader: VERTICE_SALAO,
    fragmentShader: FRAGMENTO,
    defines,
    uniforms: { ...comuns, uLuz: { value: luz }, uMapa: { value: mapa }, uRepete: { value: new Vector2(...repete) }, uRefl: { value: alvo.texture }, uReflPx, uFocal },
    toneMapped: false,
  });
  const virtual = new PerspectiveCamera();
  virtual.matrixAutoUpdate = false;
  virtual.matrixWorldAutoUpdate = false;
  virtual.layers.set(CAMADA_REFLEXO);

  return {
    material,
    tamanho(w, h, fracao) {
      const rw = Math.max(8, Math.round(w * fracao));
      const rh = Math.max(8, Math.round(h * fracao));
      if (alvo.width === rw && alvo.height === rh) return;
      alvo.setSize(rw, rh);
      uReflPx.value.set(1 / rw, 1 / rh);
    },
    desenha(renderer, cena, cam) {
      /* espelha a base da câmera em y = 0; o eixo x troca de sinal para continuar uma câmera de mão direita */
      const c = cam.matrixWorld.elements;
      const m = virtual.matrixWorld.elements;
      m[0] = -c[0];
      m[1] = c[1];
      m[2] = -c[2];
      m[3] = 0;
      m[4] = c[4];
      m[5] = -c[5];
      m[6] = c[6];
      m[7] = 0;
      m[8] = c[8];
      m[9] = -c[9];
      m[10] = c[10];
      m[11] = 0;
      m[12] = c[12];
      m[13] = -c[13];
      m[14] = c[14];
      m[15] = 1;
      virtual.matrixWorldInverse.copy(virtual.matrixWorld).invert();
      virtual.projectionMatrix.copy(cam.projectionMatrix);
      virtual.projectionMatrix.elements[8] *= -1;
      virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
      uFocal.value = cam.projectionMatrix.elements[5];

      const w = comuns.uRes.value.x;
      const h = comuns.uRes.value.y;
      const antes = renderer.getRenderTarget();
      comuns.uTela.value = 0;
      comuns.uPiso.value = 1;
      comuns.uRes.value.set(alvo.width, alvo.height);
      renderer.setRenderTarget(alvo);
      renderer.clear();
      renderer.render(cena, virtual);
      renderer.setRenderTarget(antes);
      comuns.uTela.value = 1;
      comuns.uPiso.value = 0;
      comuns.uRes.value.set(w, h);
    },
    dispose() {
      alvo.dispose();
      material.dispose();
    },
  };
}
