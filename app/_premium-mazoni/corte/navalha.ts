import * as THREE from "three";
import { BARRA, CABO, CAUDA, LAMINA_BAIXO, LAMINA_X0, LAMINA_X1, PINO } from "./desenho";
import { criaEstudio } from "./estudio";
import { curva, grade, junta, libera, limita, mistura, sorteio, suave, torneado, triangulos, type Ponto3 } from "./geo";
import type { Navalha, PecaContexto } from "./tipos";

/**
 * A navalha do logo em 3D. Cada medida sai do avatar: 1 px do logo = 0,478 mm.
 * Grupo: origem no pino, deitada em XZ, cabo para +x. Vista de cima, com o grupo girado
 * `userData.giroLogo` em y, a pose de `abre(1)` cobre o desenho do logo.
 */

const MM = 0.001;
const PX = 0.000478;
const rad = THREE.MathUtils.degToRad;
/** direção do cabo e da lâmina no logo, em graus, y para cima */
const ANG_CABO = 240.2;
const ANG_LAMINA = 173.7;
const ABERTA = rad(ANG_LAMINA - ANG_CABO);
/** fechada, o fio dorme dentro do cabo e a barra fica de fora */
const FECHADA = rad(-7.5);

/** px do logo → plano da peça (metros), com o eixo x na direção `ang` */
function plano(ang: number) {
  const c = Math.cos(rad(ang));
  const s = Math.sin(rad(ang));
  return (x: number, y: number): [number, number] => {
    const vx = (x - PINO[0]) * PX;
    const vy = -(y - PINO[1]) * PX;
    return [vx * c + vy * s, vx * s - vy * c];
  };
}

/** linha com raio variável, medida pelo comprimento; as pontas são redondas */
function linha(pts: ReadonlyArray<readonly [number, number, number]>, ang: number) {
  const p = plano(ang);
  const s: number[] = [0];
  const q = pts.map((k) => p(k[0], k[1]));
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const fx = curva(q.map((k, i) => [s[i], k[0]] as const));
  const fz = curva(q.map((k, i) => [s[i], k[1]] as const));
  const fr = curva(pts.map((k, i) => [s[i], k[2] * PX] as const));
  const total = s[s.length - 1];
  const e = total * 0.004;
  const tangente = (a: number) => {
    const a0 = limita(a - e, 0, total);
    const a1 = limita(a + e, 0, total);
    const dx = fx(a1) - fx(a0);
    const dz = fz(a1) - fz(a0);
    const l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l] as const;
  };
  return {
    total,
    raio: fr,
    /** ponto, direção e lado em qualquer comprimento, inclusive além das pontas */
    em(a: number) {
      const c = limita(a, 0, total);
      const t = tangente(c);
      return { x: fx(c) + t[0] * (a - c), z: fz(c) + t[1] * (a - c), tx: t[0], tz: t[1] };
    },
  };
}

const pot = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);

/** posições mais juntas nas duas pontas, onde a curva fecha */
function passos(n: number, ponta: number, nPonta: number) {
  const r: number[] = [];
  for (let i = 0; i < nPonta; i++) r.push(ponta * (1 - Math.cos((i / nPonta) * Math.PI * 0.5)));
  for (let i = 0; i <= n; i++) r.push(mistura(ponta, 1 - ponta, i / n));
  for (let i = nPonta - 1; i >= 0; i--) r.push(1 - ponta * (1 - Math.cos((i / nPonta) * Math.PI * 0.5)));
  return r;
}

const FENDA = 2.9 * MM;
const TALA = 3.1 * MM;

/** Uma tala do cabo: face de dentro reta e na sombra, face de fora abaulada, borda arredondada. */
function tala(lado: 1 | -1, face: "fora" | "dentro") {
  const eixo = linha(CABO, ANG_CABO);
  const r0 = eixo.raio(0);
  const r1 = eixo.raio(eixo.total);
  const f = (u: number, v: number): Ponto3 => {
    const a = mistura(-r0, eixo.total + r1, u);
    const k = eixo.em(a);
    let r = eixo.raio(limita(a, 0, eixo.total));
    let fim = 1;
    if (a < 0) fim = Math.sqrt(Math.max(0, 1 - (a / r0) ** 2));
    if (a > eixo.total) fim = Math.sqrt(Math.max(0, 1 - ((a - eixo.total) / r1) ** 2));
    r *= fim;
    // seção: reta por dentro; por fora é bombeada, para a luz correr em filete ao longo do cabo
    const bomba = mistura(0.28, 0.62, suave(0.04, 0.22, u));
    const g = v * Math.PI * 2;
    const wn = pot(Math.cos(g), 0.62);
    const w = wn * r;
    const s = Math.sin(g);
    const h = s >= 0 ? pot(s, 0.6) * (1 - bomba * wn * wn) * TALA * (0.35 + 0.65 * Math.sqrt(fim)) : 0;
    return [k.x - k.tz * w, lado * (FENDA / 2 + h), k.z + k.tx * w];
  };
  const vs = face === "fora" ? Array.from({ length: 19 }, (_, i) => (i / 18) * 0.5) : [0.5, 0.55, 0.75, 0.95, 1];
  const g = grade(0, 0, f, { volta: true, us: passos(34, 0.045, 9), vs, inverte: lado === -1 });
  // veio projetado de cima, sem esticar
  const p = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.16 + (lado < 0 ? 0.37 : 0), p.getZ(i) / 0.04 + 0.5);
  return g;
}

/** Cunha dourada entre as talas, na ponta do cabo. */
function cunha() {
  const eixo = linha(CABO, ANG_CABO);
  const r1 = eixo.raio(eixo.total);
  const ini = eixo.total * 0.9;
  return grade(0, 0, (u, v) => {
    const a = mistura(ini, eixo.total + r1, u);
    const k = eixo.em(a);
    const fim = a > eixo.total ? Math.sqrt(Math.max(0, 1 - ((a - eixo.total) / r1) ** 2)) : 1;
    const r = eixo.raio(Math.min(a, eixo.total)) * fim * 1.004 + 0.0001 * fim;
    const g = v * Math.PI * 2;
    return [k.x - k.tz * pot(Math.cos(g), 0.35) * r, (pot(Math.sin(g), 0.35) * FENDA) / 2, k.z + k.tx * pot(Math.cos(g), 0.35) * r];
  }, { volta: true, us: [0, 0.2, 0.4, 0.55, 0.68, 0.78, 0.86, 0.92, 0.97, 1], vs: Array.from({ length: 13 }, (_, i) => i / 12) });
}

/** Arruela e pino, dos dois lados. */
function pino(x: number, z: number, raio: number, topo: number, comArruela: boolean) {
  const r = raio * PX;
  const perfil: Array<[number, number]> = comArruela
    ? [[0, 1.02], [0.3, 0.98], [0.46, 0.8], [0.52, 0.52], [0.54, 0.42], [0.62, 0.4], [0.86, 0.36], [0.95, 0.27], [1, 0.1], [1, -1.3]]
    : [[0, 0.8], [0.4, 0.74], [0.75, 0.52], [0.94, 0.22], [1, 0], [1, -0.7]];
  const lados: THREE.BufferGeometry[] = [];
  for (const l of [1, -1]) {
    // o perfil do torno sobe de fora para dentro: assim a face aponta para fora
    const g = torneado([...perfil].reverse().map(([a, b]) => [a * r, b * 0.95 * MM] as const), 28);
    if (l < 0) g.rotateX(Math.PI);
    g.translate(x, l * topo, z);
    lados.push(g);
  }
  return junta(lados);
}

/** meia espessura (mm) do aço: grossa na lâmina, fina onde passa entre as talas */
const grossura = (x: number) => mistura(1.32, 2.35, suave(812, 790, x));
const BRACO_Y = curva(BARRA.map((k) => [k[0], k[1]] as const));
const BRACO_R = curva(BARRA.map((k) => [k[0], k[2]] as const));
/** o braço nasce de dentro da lâmina e ela termina dentro dele: uma peça só, sem emenda */
const EMENDA0 = 780;
const EMENDA1 = 804;

/** Braço e cauda, do ombro da lâmina à ponta enrolada. */
function braco() {
  const inicio = [EMENDA0, BRACO_Y(EMENDA0), BRACO_R(EMENDA0)] as const;
  const eixo = linha([inicio, ...BARRA.filter((k) => k[0] > EMENDA0), ...CAUDA.slice(1)], ANG_LAMINA);
  const p = plano(ANG_LAMINA);
  const xe0 = p(804, 353)[0];
  const xe1 = p(792, 352)[0];
  // de volta para o px do logo: aqui o eixo é quase reto
  const doLogo = (x: number) => PINO[0] - x / PX / Math.cos(rad(ANG_LAMINA - 180));
  return grade(0, 0, (u, v) => {
    const a = u * eixo.total;
    const k = eixo.em(a);
    const dentro = 1 - 0.08 * suave(xe0, xe1, k.x);
    const r = eixo.raio(a) * dentro;
    const cauda = limita(-k.x / (78 * PX), 0, 1);
    const meia = grossura(doLogo(k.x)) * (1 - cauda * 0.82) * dentro * MM + 0.0001;
    const e = mistura(QUINA, 0.7, cauda);
    const g = v * Math.PI * 2;
    return [k.x - k.tz * pot(Math.cos(g), e) * r, pot(Math.sin(g), e) * meia, k.z + k.tx * pot(Math.cos(g), e) * r];
  }, { volta: true, us: Array.from({ length: 53 }, (_, i) => i / 52), vs: Array.from({ length: 21 }, (_, i) => i / 20) });
}
const QUINA = 0.55;

/** contorno da lâmina inteira, como no logo: ponta única e redonda, lombo em cima, fio embaixo */
const LOMBO = curva([[604.2, 350], [604.9, 343.6], [606.4, 337.2], [609, 331.6], [612.6, 328.2], [617.5, 327], [624, 327.4], [640, 328.8], [700, 335.2], [770, 342.7], [780, 344], [795, 345.8], [830, 349.5]]);
const PE = (x: number) => (x < 776 ? LAMINA_BAIXO(x) : Math.max(x < LAMINA_X1 ? LAMINA_BAIXO(x) : 0, BRACO_Y(x) + BRACO_R(x)));

/** onde acaba o arredondado das costas, onde o lombo vira face e onde começa o fio (0 costas, 1 fio) */
const COSTAS = 0.1;
const OMBRO = 0.2;
const FIO = 0.945;
const FIO_MM = 0.14;
/** daqui (0 ponta, 1 ombro) em diante o fio acaba e começa o talão */
const VIRA_TALAO = 0.866;
/** meia espessura (0 a 1 do lombo) das costas ao fio: lombo cheio e, dali, uma concha só até o fio */
const oca = (q: number) => {
  if (q <= COSTAS) return Math.sqrt(Math.max(0, 1 - (1 - q / COSTAS) ** 2));
  if (q <= OMBRO) return 1;
  // a concha sai tangente ao lombo e chega quase deitada ao fio: um arco de esmeril
  const k = (q - OMBRO) / (1 - OMBRO);
  return Math.pow(1 - suave(-0.02, 1.35, k) / suave(-0.02, 1.35, 1), 1.35);
};

/** Lâmina de barbeiro numa peça só; `fio` é o chanfro polido, à parte para brilhar sozinho; no `talao` ele vira aço comum. */
function lamina(parte: "corpo" | "fio" | "talao") {
  const p = plano(ANG_LAMINA);
  const em = (u: number, q: number, lado: 1 | -1): Ponto3 => {
    const x = mistura(LAMINA_X0, EMENDA1, u);
    const y0 = LOMBO(x);
    const y1 = PE(x);
    const k = p(x, mistura(y0, y1, q));
    // no ombro a seção da lâmina vira a do braço
    const w = Math.abs(2 * q - 1);
    const roda = Math.pow(Math.max(0, 1 - Math.pow(w, 2 / QUINA)), QUINA / 2);
    const vira = suave(768, 796, x);
    const face = q >= FIO ? mistura(FIO_MM, 0.004, (q - FIO) / (1 - FIO)) : FIO_MM * suave(0, COSTAS, q) + (grossura(x) - FIO_MM) * oca(q);
    // na ponta a espessura cai junto com o contorno redondo
    const cai = Math.min(1, Math.sqrt(Math.max(0, (x - LAMINA_X0) / 9)) * 0.94 + 0.06) * (1 - 0.1 * suave(797, EMENDA1, x));
    return [k[0], lado * mistura(face, grossura(x) * roda, vira) * cai * MM, k[1]];
  };
  const todos = [0, 0.0015, 0.004, 0.008, 0.014, 0.022, 0.032, 0.046, 0.064, ...Array.from({ length: 24 }, (_, i) => 0.085 + (0.68 * i) / 23), 0.79, 0.812, 0.832, 0.85, 0.866, 0.882, 0.898, 0.913, 0.927, 0.94, 0.953, 0.962, 0.972, 0.986, 1];
  const us = parte === "corpo" ? todos : todos.filter((u) => (parte === "fio" ? u <= VIRA_TALAO : u >= VIRA_TALAO));
  const vs = parte === "corpo"
    ? [0, 0.06, 0.18, 0.34, 0.55, 0.78, 1].map((k) => k * COSTAS).concat([0.15, 0.2, 0.24, 0.28, 0.33, 0.39, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, FIO])
    : [FIO, (FIO + 1) / 2, 1];
  return junta([
    grade(0, 0, (u, v) => em(u, v, 1), { us, vs, inverte: true }),
    grade(0, 0, (u, v) => em(u, v, -1), { us, vs }),
  ]);
}

/** Veio de ébano: riscos longos, quase pretos, com um castanho que só aparece na luz. */
function veio() {
  const l = 512;
  const a = 128;
  const d = new Uint8Array(l * a * 4);
  const s = sorteio(77);
  const riscos = Array.from({ length: 46 }, () => ({ y: s() * a, f: 0.4 + s() * 1.5, fase: s() * 6.28, amp: 1.5 + s() * 6, larg: 0.5 + s() * 2.6, forca: (s() * 0.75 + 0.25) * (s() < 0.3 ? -0.6 : 1) }));
  const linhaTom = new Float32Array(a);
  for (let x = 0; x < l; x++) {
    linhaTom.fill(0);
    const t = (x / l) * Math.PI * 2;
    for (const r of riscos) {
      const y = r.y + Math.sin(t * Math.round(r.f * 2) + r.fase) * r.amp;
      const some = 0.6 + 0.4 * Math.sin(t * 3 + r.fase * 5);
      for (let k = -6; k <= 6; k++) {
        const yy = Math.round(y) + k;
        const w = Math.exp(-(((yy - y) / r.larg) ** 2)) * r.forca * some;
        linhaTom[((yy % a) + a) % a] += w;
      }
    }
    for (let y = 0; y < a; y++) {
      const v = limita(0.16 + linhaTom[y] * 0.34 + (s() - 0.5) * 0.05, 0, 1);
      const i = (y * l + x) * 4;
      d[i] = 13 + v * 58;
      d[i + 1] = 11 + v * 38;
      d[i + 2] = 11 + v * 25;
      d[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, l, a, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function criaNavalha(ctx: PecaContexto): Navalha {
  const alto = ctx.nivel === "alto";
  const grupo = new THREE.Group();
  const proprio = ctx.env ? null : criaEstudio(ctx.renderer);
  const envMap = ctx.env ?? proprio?.textura ?? null;
  const mapaVeio = veio();

  const uLinha = { value: new THREE.Vector2(-1, 0) };
  const talao = plano(ANG_LAMINA)(mistura(LAMINA_X0, EMENDA1, VIRA_TALAO), 370)[0];
  const aco = (cor: string, rugoso: number, risca: number, polido = false) => {
    const m = new THREE.MeshStandardMaterial({ color: cor, metalness: 1, roughness: rugoso, envMap });
    m.onBeforeCompile = (s) => {
      s.uniforms.uLinha = uLinha;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLoc;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLoc = position;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", /* glsl */ `#include <common>
          varying vec3 vLoc; uniform vec2 uLinha;
          float rz(float x){ return fract(sin(x*127.1)*43758.5453); }
          float risca(float x){ float i=floor(x), f=fract(x); return mix(rz(i), rz(i+1.0), f*f*(3.0-2.0*f)); }`)
        .replace("#include <roughnessmap_fragment>", /* glsl */ `#include <roughnessmap_fragment>
          // retífica: riscos finos atravessados, somem quando ficam menores que o pixel
          float larguraPx = fwidth(vLoc.x)*5200.0;
          float marca = (risca(vLoc.x*5200.0 + vLoc.z*160.0)*0.6 + risca(vLoc.x*1900.0)*0.4 - 0.5) * (1.0 - smoothstep(0.35, 1.2, larguraPx));
          roughnessFactor = clamp(roughnessFactor + marca * ${risca.toFixed(3)}, 0.04, 1.0);`)
        .replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
          float dl = vLoc.x + vLoc.z*0.9 - uLinha.x;
          totalEmissiveRadiance += vec3(0.86,0.93,1.0) * uLinha.y * (exp(-dl*dl*42000.0)*2.4 + exp(-dl*dl*2600.0)*0.35);`)
        .replace("#include <metalnessmap_fragment>", /* glsl */ `#include <metalnessmap_fragment>
          ${polido ? `// o polimento do fio morre macio antes do talão
          float some = 1.0 - smoothstep(${talao.toFixed(5)}, ${(talao + 0.017).toFixed(5)}, vLoc.x);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.175, 0.199, 0.235), some);
          totalEmissiveRadiance *= 1.0 - some;` : ""}`)
        // luz forte de frente não vira chapa leitosa: o aço segura o meio-tom e só o reflexo estoura
        .replace("#include <opaque_fragment>", /* glsl */ `
          float claro = dot(reflectedLight.indirectSpecular + reflectedLight.directSpecular, vec3(0.3333));
          outgoingLight -= (reflectedLight.indirectSpecular + reflectedLight.directSpecular) * (1.0 - 1.0/(1.0 + 1.5*max(0.0, claro - 0.12)));
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `mz-aco-${risca}-${polido}`;
    return m;
  };
  // aço escuro no corpo, para o brilho ficar só no fio
  const acoCorpo = aco("#747b85", 0.19, 0.14);
  const acoFio = aco("#f3f6fa", 0.09, 0.05, true);
  // o fio polido sempre acha uma luz: uma linha fina acesa, de ponta a ponta
  acoFio.emissive.set("#dfe9ff");
  acoFio.emissiveIntensity = 0.3;
  const ouro = new THREE.MeshStandardMaterial({ color: "#d9a441", metalness: 1, roughness: 0.2, envMap });
  const laca = alto
    ? new THREE.MeshPhysicalMaterial({ map: mapaVeio, roughness: 0.55, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMap, envMapIntensity: 0.9 })
    : new THREE.MeshStandardMaterial({ map: mapaVeio, roughness: 0.2, metalness: 0, envMap, envMapIntensity: 0.9 });

  /** o vão entre as talas quase não recebe luz */
  const vao = new THREE.MeshStandardMaterial({ color: "#0b0a0a", roughness: 0.85, metalness: 0, envMap, envMapIntensity: 0.25 });

  const p = plano(ANG_CABO);
  const eixo = linha(CABO, ANG_CABO);
  const pinoEm = (f: number, r: number) => {
    const k = eixo.em(eixo.total * f);
    return pino(k.x, k.z, r, FENDA / 2 + TALA * 0.94, false);
  };
  const origem = p(PINO[0], PINO[1]);
  grupo.add(
    new THREE.Mesh(junta([tala(1, "fora"), tala(-1, "fora")]), laca),
    new THREE.Mesh(junta([tala(1, "dentro"), tala(-1, "dentro")]), vao),
    new THREE.Mesh(junta([cunha(), pino(origem[0], origem[1], 8.6, FENDA / 2 + TALA * 0.96, true), pinoEm(0.6, 4), pinoEm(0.93, 4)]), ouro),
  );

  const folha = new THREE.Group();
  folha.add(
    new THREE.Mesh(junta([lamina("corpo"), lamina("talao"), braco()]), acoCorpo),
    new THREE.Mesh(lamina("fio"), acoFio),
  );
  grupo.add(folha);

  const x0 = plano(ANG_LAMINA)(LAMINA_X1, 360)[0] - 0.05;
  const x1 = plano(ANG_LAMINA)(LAMINA_X0, 340)[0] + 0.03;

  grupo.userData = {
    /** rotation.y do grupo para ler como no logo, vista de cima com -z para o alto */
    giroLogo: rad(ANG_CABO),
    /** distância do pino até a mesa quando a navalha está deitada */
    meiaEspessura: FENDA / 2 + TALA + 0.9 * MM,
    triangulos: triangulos(grupo),
  };

  const peca: Navalha = {
    grupo,
    abre(v) {
      folha.rotation.y = mistura(FECHADA, ABERTA, limita(v, 0, 1));
    },
    brilho(v) {
      const k = limita(v, 0, 1);
      uLinha.value.set(mistura(x0, x1, k), Math.sin(k * Math.PI) ** 0.6);
    },
    dispose() {
      libera(grupo);
      mapaVeio.dispose();
      proprio?.dispose();
      grupo.clear();
    },
  };
  peca.abre(1);
  peca.brilho(0);
  return peca;
}
