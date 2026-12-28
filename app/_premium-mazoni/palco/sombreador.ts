/**
 * Luz do salão: albedo que repete × luz assada em três grupos + reflexo do próprio salão.
 * Um sombreador só, com variações por `defines`. O mapeamento de tom fica aqui dentro para o mesmo
 * programa servir à tela e ao reflexo do piso (sem trocar de programa a cada quadro).
 */
import { Color, Vector2, Vector3, Vector4, type CubeTexture, type IUniform } from "three";
import cena from "./cena.json";

export interface Comuns {
  uTela: IUniform<number>;
  uExposicao: IUniform<number>;
  uGrupo: IUniform<Vector3>;
  uCorFrente: IUniform<Color>;
  uCorFundo: IUniform<Color>;
  uCorExtra: IUniform<Color>;
  uEscala: IUniform<Vector3>;
  /** exposição da luz assada (a foto do salão é clara) e luz ambiente mínima */
  uGanho: IUniform<number>;
  uAmbiente: IUniform<Color>;
  uEnv: IUniform<CubeTexture | null>;
  uEnvGanho: IUniform<number>;
  uEnvPos: IUniform<Vector3>;
  /** lado de cada face do cubo, em pixels: escolhe o nível de mipmap que não cintila */
  uEnvLado: IUniform<number>;
  uCaixaMin: IUniform<Vector3>;
  uCaixaMax: IUniform<Vector3>;
  uRes: IUniform<Vector2>;
  uFoco: IUniform<Vector3>;
  /** itens abaixo desta altura (m) não são desenhados: usado só no fundo desfocado da navalha */
  uRente: IUniform<number>;
  uReflGanho: IUniform<number>;
  /** 1 só enquanto o reflexo do piso é desenhado: lá os tubos saem mais fortes e a calha da sinuca não entra */
  uPiso: IUniform<number>;
  /** sinuca: centro de cada bola (w = 1 na mesa, 0 caída) e o taco, da ponta (A) ao cabo (B), com o raio em w */
  uBola: IUniform<Vector4[]>;
  uTacoA: IUniform<Vector4>;
  uTacoB: IUniform<Vector4>;
}

export function criaComuns(): Comuns {
  const { sala } = cena;
  return {
    uTela: { value: 1 },
    uExposicao: { value: 1 },
    uGrupo: { value: new Vector3(1, 1, 1) },
    uCorFrente: { value: new Color().setRGB(0.95, 0.985, 1.06) },
    uCorFundo: { value: new Color().setRGB(0.93, 0.98, 1.08) },
    uCorExtra: { value: new Color().setRGB(1.06, 0.98, 0.88) },
    uEscala: { value: new Vector3(1, 1, 1) },
    uGanho: { value: 2.1 },
    uAmbiente: { value: new Color().setRGB(0.002, 0.0023, 0.0028) },
    uEnv: { value: null },
    uEnvGanho: { value: 0 },
    uEnvPos: { value: new Vector3(0.4, 1.1, -3.2) },
    uEnvLado: { value: 512 },
    uCaixaMin: { value: new Vector3(sala.x[0], sala.y[0], sala.z[1]) },
    uCaixaMax: { value: new Vector3(sala.x[1], sala.y[1], 0.6) },
    uRes: { value: new Vector2(1, 1) },
    /* x: distância nítida, y: distância em que some; z: opacidade, 0 desliga (cena da navalha) */
    uFoco: { value: new Vector3(0, 0, 0) },
    uRente: { value: -1 },
    uReflGanho: { value: 0 },
    uPiso: { value: 0 },
    uBola: { value: Array.from({ length: 9 }, () => new Vector4()) },
    uTacoA: { value: new Vector4() },
    uTacoB: { value: new Vector4(0, 0, 1, 0) },
  };
}

/**
 * Saída: linear para o reflexo; na tela, curva AgX (preto de verdade, brilho que perde cor como em foto),
 * um tom só (sombra levemente fria) e um grão mínimo que evita faixas no preto.
 * Os tubos usam a curva ACES, que chega ao branco puro.
 */
export const GLSL_SAIDA = /* glsl */ `
  uniform float uTela;
  uniform float uExposicao;
  vec3 paraTela(vec3 x) {
    x = clamp(x, 0.0, 1.0);
    return mix(x * 12.92, 1.055 * pow(max(x, vec3(1e-5)), vec3(0.41666)) - 0.055, step(0.0031308, x));
  }
  vec3 curva(vec3 x) {
    x = mat3(0.544812, 0.140419, 0.088817, 0.373797, 0.754108, 0.178860, 0.081381, 0.105397, 0.732315) * (x * uExposicao);
    x = clamp((log2(max(x, vec3(1e-10))) + 12.47393) / 16.5, 0.0, 1.0);
    vec3 x2 = x * x;
    vec3 x4 = x2 * x2;
    x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
    /* acabamento: contraste um pouco maior e cor quase natural */
    x = pow(max(x, vec3(0.0)), vec3(1.18, 1.17, 1.15));
    x = max(mix(vec3(dot(x, vec3(0.2126, 0.7152, 0.0722))), x, 1.08), 0.0);
    x = mat3(1.127101, -0.141330, -0.141330, -0.110607, 1.157824, -0.110607, -0.016494, -0.016494, 1.251936) * x;
    x = pow(max(x, vec3(0.0)), vec3(2.2));
    x = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187) * x;
    return paraTela(x);
  }
  float grao(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5;
  }
  vec3 saida(vec3 c) {
    if (uTela < 0.5) return min(c, vec3(60.0));
    return curva(c) + grao(gl_FragCoord.xy) * (1.6 / 255.0);
  }
  vec3 saidaTubo(vec3 c) {
    if (uTela < 0.5) return min(c, vec3(60.0));
    return paraTela((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14));
  }
`;

/**
 * Mesa de sinuca: as bolas e o taco são peças vivas, então a sombra deles é calculada aqui
 * (a luz assada foi feita com a mesa sem sombra de nenhum dos dois).
 */
const GLSL_MESA_VIVA = /* glsl */ `
  uniform vec4 uTacoA;
  uniform vec4 uTacoB;
  #ifdef PANO
    uniform vec4 uBola[9];
  #endif
  float sombraMesa(vec3 p) {
    float s = 1.0;
    float t = clamp(dot(p.xz - uTacoA.xz, uTacoB.xz - uTacoA.xz) / dot(uTacoB.xz - uTacoA.xz, uTacoB.xz - uTacoA.xz), 0.0, 1.0);
    vec4 c = mix(uTacoA, uTacoB, t);
    float h = c.y - p.y;
    if (h > 0.0) {
      vec2 d = p.xz - c.xz + vec2(0.2 - c.x, 0.0) * h * 0.64;
      float abre = c.w * 0.85 + h * 0.2;
      s -= clamp(c.w * 1.1 / abre, 0.0, 0.9) * 0.85 * exp(-dot(d, d) / (abre * abre));
    }
    #ifdef PANO
      for (int i = 0; i < 9; i++) {
        vec3 b = uBola[i].xyz - p;
        float l2 = dot(b, b);
        /* a bola tapa o céu do ponto (contato) e deixa um rastro curto no sentido da calha comprida */
        float tapa = 0.0278 * 0.0278 * b.y / (l2 * sqrt(l2));
        vec2 q = (b.xz - vec2(0.2 - uBola[i].x, clamp(uBola[i].z, -10.0, -9.0) * 0.4 - uBola[i].z * 0.4) * b.y * 0.64) / vec2(0.027, 0.042);
        s *= 1.0 - uBola[i].w * step(0.0, b.y) * min(0.96, tapa * 1.05 + 0.5 * exp(-dot(q, q)));
      }
    #endif
    return s;
  }
`;

/** meio da mesa de sinuca no plano do chão (x, z) */
const MESA = ["(-0.04)", "(-9.86)"];

export const VERTICE_SALAO = /* glsl */ `
  attribute vec2 uv1;
  varying vec2 vUv;
  varying vec2 vUv1;
  varying vec3 vPos;
  varying vec3 vN;
  #ifdef COR_VERTICE
    varying vec3 vCor;
  #endif
  void main() {
    vUv = uv;
    vUv1 = uv1;
    #ifdef COR_VERTICE
      vCor = color.rgb;
    #endif
    vec4 m = modelMatrix * vec4(position, 1.0);
    vPos = m.xyz;
    vN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * m;
  }
`;

export const GLSL_LUZ = /* glsl */ `
  uniform vec3 uGrupo;
  uniform vec3 uCorFrente;
  uniform vec3 uCorFundo;
  uniform vec3 uCorExtra;
  uniform vec3 uEscala;
  uniform float uGanho;
  uniform vec3 uAmbiente;
  uniform sampler2D uLuz;
  vec3 irradiancia(vec2 uvLuz) {
    vec3 g = texture2D(uLuz, uvLuz).rgb;
    g *= g * uEscala * uGrupo;
    return (g.r * uCorFrente + g.g * uCorFundo + g.b * uCorExtra) * uGanho + uAmbiente * max(uGrupo.x, max(uGrupo.y, uGrupo.z));
  }
`;

export const GLSL_ENV = /* glsl */ `
  uniform samplerCube uEnv;
  uniform float uEnvGanho;
  uniform vec3 uEnvPos;
  uniform vec3 uCaixaMin;
  uniform vec3 uCaixaMax;
  uniform float uEnvLado;
  /* reflexo do salão corrigido pela caixa da sala: anda com a câmera como espelho de verdade */
  vec3 refleteSala(vec3 p, vec3 r, float lod) {
    vec3 plano = mix(uCaixaMin, uCaixaMax, step(vec3(0.0), r));
    vec3 t = (plano - p) / (r + vec3(equal(r, vec3(0.0))) * 1e-5);
    float d = max(min(min(t.x, t.y), t.z), 0.0);
    vec3 w = normalize(p + r * d - uEnvPos);
    /* onde a superfície curva depressa na tela, o reflexo já nasce borrado: nada de pontinhos brancos */
    float px = max(length(dFdx(w)), length(dFdy(w))) * uEnvLado * 0.64;
    return textureLod(uEnv, w, max(lod, log2(max(px, 1.0)))).rgb * uEnvGanho;
  }
`;

export const FRAGMENTO_SALAO = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vUv1;
  varying vec3 vPos;
  varying vec3 vN;
  uniform vec3 uCor;
  uniform float uRug;
  uniform float uF0;
  uniform float uMetal;
  uniform float uEmissao;
  uniform float uSat;
  uniform float uSatCor;
  uniform vec3 uFoco;
  uniform float uPiso;
  #ifdef COR_VERTICE
    varying vec3 vCor;
    uniform float uRente;
  #endif
  #ifdef TEM_MAPA
    uniform sampler2D uMapa;
  #endif
  #if defined(TEM_MAPA) || defined(TEM_NORMAL)
    uniform vec2 uRepete;
  #endif
  #ifdef PERTO
    uniform sampler2D uPerto;
    uniform float uPertoK;
  #endif
  #ifdef TEM_NORMAL
    uniform sampler2D uNormalMapa;
    uniform float uRelevo;
    uniform float uLonge;
  #endif
  ${GLSL_SAIDA}
  ${GLSL_LUZ}
  ${GLSL_ENV}
  #ifdef SOMBRA_VIVA
    ${GLSL_MESA_VIVA}
  #endif

  #ifdef TEM_NORMAL
    vec3 perturba(vec3 n, vec3 p, vec2 uv, vec3 m) {
      vec3 dx = dFdx(p); vec3 dy = dFdy(p);
      vec2 ux = dFdx(uv); vec2 uy = dFdy(uv);
      vec3 cy = cross(dy, n); vec3 cx = cross(n, dx);
      vec3 t = cy * ux.x + cx * uy.x;
      vec3 b = cy * ux.y + cx * uy.y;
      float s = inversesqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
      /* normal no padrão OpenGL e uv do glTF que cresce para baixo: o verde entra invertido */
      return normalize(t * (m.x * s) - b * (m.y * s) + n * m.z);
    }
  #endif

  void main() {
    #ifdef COR_VERTICE
      if (vPos.y < uRente) discard;
    #endif
    vec3 ng = normalize(vN);
    vec3 v = normalize(cameraPosition - vPos);
    #ifdef DUPLO
      if (dot(ng, v) < 0.0) ng = -ng;
    #endif
    float foco = 1.0;
    if (uFoco.z > 0.0) {
      foco = uFoco.z * (1.0 - smoothstep(uFoco.x, uFoco.y, distance(cameraPosition, vPos)));
      if (foco < 0.004) discard;
    }
    #ifdef REFLEXO_MACIO
      /* no piso, o que está alto na cadeira reflete aos poucos mais fraco: o encosto preto não corta o LED em linha reta */
      if (vPos.x > 0.3 && vPos.x < 1.6 && vPos.z > -6.6) foco *= 1.0 - smoothstep(0.4, 0.92, vPos.y);
      #ifdef SEM_TRILHO
        /* os trilhos pretos do teto passam na frente dos tubos vistos do piso e picotavam o zigue-zague */
        if (vPos.y > 2.4 && vPos.z > -6.9) discard;
      #endif
      if (foco < 0.004) discard;
    #endif
    vec3 n = ng;
    vec3 alb = uCor;
    float rug = uRug;
    #if defined(TEM_MAPA) || defined(TEM_NORMAL)
      vec2 uvm = vUv * uRepete;
    #endif
    #ifdef TEM_MAPA
      vec3 tinta = texture2D(uMapa, uvm).rgb;
      #ifdef MACIO
        tinta = mix(tinta, texture2D(uMapa, uvm, MACIO_NIVEL).rgb, MACIO);
      #endif
      alb *= tinta;
      #ifdef VEIO
        float fibra = 0.55;
        #ifdef PERTO
          /* no computador o tampo tem um recorte próprio, assado a 4 pixels por milímetro, no lugar em que a câmera chega */
          vec4 r = vec4(PERTO);
          vec2 q = (vPos.xz - r.xy) / (r.zw - r.xy);
          float nitido = uPertoK * smoothstep(0.0, 0.12, min(q.y, 1.0 - q.y)) * step(0.0, min(q.x, 1.0 - q.x));
          nitido *= smoothstep(0.8, 0.96, ng.y) * step(0.865, vPos.y);
          alb = mix(alb, uCor * texture2D(uPerto, q).rgb, nitido);
          fibra = mix(fibra, 0.2, nitido);
        #endif
        /* close da bancada: o fio da madeira reaparece menor, esticado no sentido da tábua */
        float fio = texture2D(uMapa, uvm * vec2(1.7, 9.0) + 0.37).r + texture2D(uMapa, uvm * vec2(4.1, 31.0) + 0.11).r;
        alb *= mix(1.0, clamp(fio / 1.02, 0.45, 1.35), fibra);
        /* topo das tábuas (elas correm em z): escuro, para a emenda ler como fresta e não como friso claro */
        alb *= 1.0 - 0.9 * smoothstep(0.12, 0.5, abs(ng.z));
      #endif
    #endif
    #ifdef COR_VERTICE
      alb *= vCor;
    #endif
    alb = mix(vec3(dot(alb, vec3(0.2126, 0.7152, 0.0722))), alb, uSatCor);
    vec3 e = irradiancia(vUv1);
    float metal = uMetal;
    #ifdef MESA
      /* a calha pendente pesa mais no meio do pano; multiplica o assado, então as sombras das bolas ficam */
      vec2 meio = vec2(vPos.x - ${MESA[0]}, max(abs(vPos.z - ${MESA[1]}) - 0.35, 0.0)) / vec2(0.5, 0.6);
      e *= 1.0 + vec3(5.2, 4.75, 4.05) * exp(-dot(meio, meio)) * uGrupo.z;
      #ifdef COR_VERTICE
        /* os cantos e marcas da mesa são pequenos demais para a luz assada: recebem a calha pela própria curva */
        vec3 doMeio = abs(vPos - vec3(${MESA[0]}, 0.822, ${MESA[1]}));
        if (doMeio.x < 0.78 && doMeio.y < 0.05 && doMeio.z < 1.25) {
          e = vec3(1.5, 1.42, 1.3) * (0.16 + 0.84 * smoothstep(-0.75, 1.0, ng.y)) * uGrupo.z;
          /* as cantoneiras claras são de aço: quase só reflexo */
          metal = smoothstep(0.3, 0.45, min(vCor.r, vCor.b));
          alb = mix(alb, vec3(0.46, 0.47, 0.49), metal);
        }
      #endif
    #endif
    #ifdef SOMBRA_VIVA
      if (ng.y > 0.5) e *= sombraMesa(vPos);
    #endif
    float brilhoLocal = dot(e, vec3(0.333));
    #ifdef TEM_NORMAL
      vec3 mn = texture2D(uNormalMapa, uvm).xyz * 2.0 - 1.0;
      /* de longe o relevo vira aspereza: o mipmap encurta a normal e o que falta abre o brilho */
      vec2 passo = fwidth(vUv);
      float longe = smoothstep(uLonge * 0.2, uLonge, max(passo.x, passo.y));
      rug = min(1.0, rug + (1.0 - min(length(mn), 1.0)) * 0.9 + longe * 0.12);
      mn.xy *= uRelevo * (1.0 - 0.94 * longe);
      n = perturba(ng, vPos, vUv, normalize(mn));
      /* a luz assada não conhece o relevo: compensa pela direção dos tubos mais próximos */
      vec3 l = normalize(vec3(sign(vPos.x) * 1.42, 2.62, vPos.z) - vPos);
      e *= max(0.0, 1.0 + 0.9 * (dot(n, l) - dot(ng, l)));
    #endif
    #ifdef COM_REFLEXO
      /* luz que volta do salão inteiro: dá volume ao couro e ao preto fosco onde a luz assada é quase zero */
      e += textureLod(uEnv, n, 6.5).rgb * uEnvGanho * 0.3;
      /* claridade fria da porta, atrás da câmera de abertura: separa do preto as faces viradas para a rua */
      e += vec3(0.075, 0.08, 0.088) * max(ng.z, 0.0) * uGrupo.x;
    #endif
    vec3 cor = alb * e * (1.0 - metal);
    #ifdef COM_REFLEXO
      float nv = clamp(dot(n, v), 0.0, 1.0);
      vec3 f0 = mix(vec3(uF0), alb, metal);
      vec3 fr = f0 + (max(vec3(1.0 - rug), f0) - f0) * pow(1.0 - nv, 5.0);
      vec3 volta = reflect(-v, n);
      /* o cubo foi feito na sala da frente: na da sinuca o zigue-zague refletido estaria no lugar errado, então lá ele vira só brilho */
      float salaFundo = smoothstep(6.6, 7.0, -vPos.z);
      vec3 esp = refleteSala(vPos, volta, max(min(rug * 8.0, 7.0), 5.6 * salaFundo));
      esp = mix(vec3(dot(esp, vec3(0.2126, 0.7152, 0.0722))), esp, uSat * (1.0 - 0.8 * (metal - uMetal)));
      #ifdef VERNIZ
        /* o cubo tem poucos pixels por tubo e o borrão apaga o LED: no couro envernizado ele volta a marcar */
        esp *= (1.0 + VERNIZ * (1.0 - salaFundo) * smoothstep(0.35, 2.2, esp.g)) * (1.0 - 0.3 * salaFundo);
        /* e de raspão o sofá do fundo não devolve o tijolo da sala da frente, que dali nem se vê */
        fr = min(fr, vec3(mix(1.0, 0.12, salaFundo)));
        /* e o brilho aberto do grão, que tira o couro do preto chapado sem virar feltro */
        cor += refleteSala(vPos, volta, 5.6) * vec3(0.05, 0.05, 0.052) * (0.35 + 0.65 * min(brilhoLocal * 2.0, 1.0));
        /* recorte frio: o LED da esquerda pega de lado as cadeiras da bancada e mostra o grão do couro */
        vec3 led = normalize(vec3(-1.2, 2.5, clamp(vPos.z + 0.7, -6.0, -0.9)) - vPos);
        cor += vec3(0.05, 0.054, 0.061) * (pow(max(dot(n, normalize(led + v)), 0.0), 9.0) + 0.42 * pow(max(dot(n, led), 0.0), 2.0)) * smoothstep(0.3, 0.6, vPos.x) * uGrupo.x;
      #endif
      cor += esp * fr * mix(clamp(0.4 + brilhoLocal * 1.6, 0.0, 1.0), 1.0, step(0.95, uMetal) * 0.6);
      #if defined(FILETE) || defined(COR_VERTICE)
        /* sala do fundo: a calha da sinuca, comprida em z, marca o capitonê do sofá e o aço das cantoneiras */
        vec3 calha = vec3(0.2, 2.36, clamp(vPos.z + volta.z * (2.36 - vPos.y) / max(volta.y, 0.05), -10.4, -9.2)) - vPos;
        float marca = max(dot(normalize(calha), volta), 0.0);
        #ifdef FILETE
          cor += vec3(0.15, 0.144, 0.135) * pow(marca, 5.0) * salaFundo * uGrupo.z;
        #else
          cor += vec3(1.5, 1.42, 1.3) * f0 * metal * (0.09 * pow(marca, 3.0) + 0.42 * pow(marca, 170.0) * exp(-3.0 * length(fwidth(ng)))) * uGrupo.z;
        #endif
      #endif
    #endif
    #ifdef FILETE
      /* quina arredondada (raio de 1 a 3 cm) pega um fio de luz: costura e braço do sofá ganham contorno */
      vec3 dn = abs(dFdx(ng)) + abs(dFdy(ng));
      vec3 dp = abs(dFdx(vPos)) + abs(dFdy(vPos));
      float quina = smoothstep(14.0, 60.0, (dn.x + dn.y + dn.z) / max(dp.x + dp.y + dp.z, 1e-5));
      cor += vec3(0.046, 0.049, 0.055) * quina * (0.3 + 0.7 * max(ng.y, 0.0)) * max(uGrupo.x, uGrupo.y);
    #endif
    cor += alb * uEmissao * uGrupo.z;
    /* no piso, só de raspão o porcelanato devolve a sala; visto mais de cima sobra o que é luz (os tubos) */
    if (uPiso > 0.5) cor *= 1.0 - 0.97 * smoothstep(0.17, 0.35, abs(v.y));
    gl_FragColor = vec4(saida(cor), foco);
  }
`;
