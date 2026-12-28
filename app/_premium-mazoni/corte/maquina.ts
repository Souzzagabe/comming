import * as THREE from "three";
import { passosEstudio } from "./estudio";
import { agora, type Passos } from "./fatia";
import { curva, junta, libera, limita, passosGrade, sorteio, torneado, triangulos } from "./geo";
import type { Pente } from "./tipos";

/**
 * Máquina dourada, sem marca. Unidade: centímetro. Origem no fio da lâmina, a lâmina deitada em y = 0,
 * corte para -z, corpo subindo para +z.
 */
export interface MaquinaDourada {
  grupo: THREE.Group;
  /** de onde sai o fio elétrico (o eixo z local aponta para fora) */
  saida: THREE.Object3D;
  /** vibração da lâmina: 0 parada, 1 ligada */
  vibra(tempo: number, forca: number): void;
  /** encaixa o pente (3, 2, 1) ou tira (0); t = 0..1 de encaixe */
  pente(p: Pente, t: number): void;
  luz(ligada: number): void;
  triangulos: number;
  dispose(): void;
}

const N_SEC = 2.7;
const INCLINA = 0.42; // rad: quanto o corpo levanta em relação à lâmina

/** perfil do corpo ao longo do comprimento (z a partir da lâmina) */
const MEIA_LARG = curva([[1.75, 2.12], [2.4, 2.3], [3.6, 2.42], [5.4, 2.3], [8.2, 1.98], [11, 1.86], [14, 1.95], [15.6, 1.92], [16.4, 1.62]]);
const MEIA_ALT = curva([[1.75, 0.92], [2.4, 1.24], [3.8, 1.62], [5.6, 1.7], [8.5, 1.46], [11.5, 1.34], [14.2, 1.38], [15.6, 1.3], [16.4, 1.02]]);
const EIXO_Y = curva([[1.75, 0.95], [3.4, 1.12], [6, 1.2], [10, 1.02], [14, 0.86], [16.4, 0.8]]);

function secao(z: number, a: number): [number, number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const e = 2 / N_SEC;
  return [MEIA_LARG(z) * Math.sign(c) * Math.abs(c) ** e, EIXO_Y(z) + MEIA_ALT(z) * Math.sign(s) * Math.abs(s) ** e, z];
}

/** altura da face de cima do corpo em (x, z) */
function topo(x: number, z: number) {
  const k = limita(Math.abs(x) / MEIA_LARG(z), 0, 0.999);
  return EIXO_Y(z) + MEIA_ALT(z) * (1 - k ** N_SEC) ** (1 / N_SEC);
}

function* corpo(): Passos<THREE.BufferGeometry> {
  const z0 = 1.75;
  // as duas pontas viram por um raio curto; atrás o corpo termina num colarinho onde a tampa encaixa
  const us = [0, 0.004, 0.01, 0.018, 0.027, 0.035];
  for (let i = 1; i <= 38; i++) us.push(0.035 + (0.935 * i) / 38);
  for (const x of [0.976, 0.982, 0.988, 0.994, 1]) us.push(x);
  const g = yield* passosGrade(
    0,
    0,
    (u, v) => {
      const a = v * Math.PI * 2;
      const fim = limita((u - 0.97) / 0.03, 0, 1);
      const ini = limita((0.035 - u) / 0.035, 0, 1);
      const z = u < 0.035 ? z0 + u * 2 : u > 0.97 ? FIM - 0.14 + 0.14 * Math.sin((fim * Math.PI) / 2) : z0 + 0.07 + ((u - 0.035) / 0.935) * (FIM - 0.14 - z0 - 0.07);
      const enc = 1 - 0.09 * (1 - Math.sqrt(1 - ini * ini)) - 0.075 * (1 - Math.cos((fim * Math.PI) / 2));
      return encolhe(z, a, enc);
    },
    { volta: true, us, vs: VOLTA, inverte: true },
  );
  yield;
  // a anisotropia pede tangente por vértice; sem ela o brilho quebra em quadradinhos
  g.computeTangents();
  return g;
}

/** corpo dourado termina aqui; daí para trás é a tampa */
const FIM = 15.3;
/** a volta do corpo, com mais pontos nas quinas da superelipse */
const VOLTA = (() => {
  const r: number[] = [];
  for (let q = 0; q < 4; q++) for (let i = 0; i < 18; i++) {
    const t = i / 18;
    r.push((q + 0.5 - 0.5 * Math.cos(t * Math.PI) * 0.35 - 0.5 * 0.65 * (1 - 2 * t)) / 4);
  }
  r.push(1);
  return r;
})();
function encolhe(z: number, a: number, k: number): [number, number, number] {
  const p = secao(z, a);
  const cy = EIXO_Y(z);
  return [p[0] * k, cy + (p[1] - cy) * k, z];
}

/** tampa preta de trás: gomo liso que fecha em cúpula, com um vinco antes do ouro */
function tampaTras() {
  return passosGrade(
    0,
    0,
    (u, v) => {
      const a = v * Math.PI * 2;
      // cúpula de superelipse: reta no começo, vira no fim
      const t = (u * Math.PI) / 2;
      const c = Math.max(0, Math.cos(t)) ** 0.5;
      const z = FIM - 0.1 + 0.95 * Math.sin(t) ** 0.9;
      return encolhe(z, a, 0.945 * c);
    },
    { volta: true, us: [0, 0.08, 0.17, 0.27, 0.38, 0.5, 0.61, 0.71, 0.8, 0.87, 0.93, 0.97, 1], vs: VOLTA, inverte: true },
  );
}

/** friso fino que dá a volta no corpo em z */
function friso(z: number, raio: number, folga: number) {
  return passosGrade(
    0,
    0,
    (u, v) => {
      const b = v * Math.PI * 2;
      return encolhe(z + Math.sin(b) * raio, u * Math.PI * 2, folga + (Math.cos(b) * raio) / 1.6);
    },
    { us: VOLTA, vs: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], volta: false },
  );
}

/** painel preto: contorno de cápsula afunilada assentado na face de cima */
const PAINEL = { z0: 6.1, z1: 14.55 };
function contornoPainel(a: number, folga: number): [number, number] {
  // cápsula com ponta de cima larga e corpo levemente cinturado
  const zc = (PAINEL.z0 + PAINEL.z1) / 2;
  const zl = (PAINEL.z1 - PAINEL.z0) / 2 + folga;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const e = 2 / 5.2;
  const z = zc + zl * Math.sign(c) * Math.abs(c) ** e;
  const t = limita((z - PAINEL.z0) / (PAINEL.z1 - PAINEL.z0), 0, 1);
  const largura = 1.3 - 0.16 * Math.sin(t * Math.PI) - 0.05 * t + folga;
  return [largura * Math.sign(s) * Math.abs(s) ** e, z];
}

function painel() {
  return passosGrade(
    12,
    72,
    (u, v) => {
      const a = v * Math.PI * 2;
      const [cx, cz] = contornoPainel(a, 0);
      const zc = (PAINEL.z0 + PAINEL.z1) / 2;
      const r = u < 0.86 ? (u / 0.86) * 0.93 : 0.93 + 0.07 * Math.sin((((u - 0.86) / 0.14) * Math.PI) / 2);
      const borda = u < 0.86 ? 1 : Math.cos((((u - 0.86) / 0.14) * Math.PI) / 2);
      const x = cx * r;
      const z = zc + (cz - zc) * r;
      return [x, topo(x, z) - 0.015 + 0.075 * borda, z];
    },
    { volta: true },
  );
}

/** filete dourado em volta do painel */
function filete(folga: number, raio: number, altura: number) {
  const tmp = (v: number): [number, number, number] => {
    const [x, z] = contornoPainel(v * Math.PI * 2, folga);
    return [x, topo(x, z) + altura, z];
  };
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const t = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const lado = new THREE.Vector3();
  return passosGrade(
    96,
    8,
    (u, v) => {
      p.set(...tmp(u % 1));
      q.set(...tmp((u + 0.004) % 1));
      t.subVectors(q, p).normalize();
      lado.crossVectors(t, up).normalize();
      const a = v * Math.PI * 2;
      const c = Math.cos(a) * raio;
      const s = Math.sin(a) * raio * 0.8;
      return [p.x + lado.x * c, p.y + s, p.z + lado.z * c];
    },
    { volta: true },
  );
}

/** placa dentada: contorno em XZ com dentes para -z, extrudada em y com quina quebrada */
function* placaDentada(larg: number, fundo: number, dentes: number, compDente: number, vao: number, esp: number, frente: number, chanfro: number): Passos<THREE.BufferGeometry> {
  const f = new THREE.Shape();
  const passo = larg / dentes;
  const x0 = -larg / 2;
  // Shape em (x, z) → depois gira para o plano
  f.moveTo(x0 + 0.12, frente + fundo);
  f.lineTo(x0, frente + fundo - 0.12);
  f.lineTo(x0, frente + 0.1);
  for (let i = 0; i < dentes; i++) {
    const a = x0 + i * passo;
    const l = passo * (1 - vao);
    f.lineTo(a + l * 0.16, frente + 0.02);
    f.lineTo(a + l * 0.34, frente);
    f.lineTo(a + l * 0.66, frente);
    f.lineTo(a + l * 0.84, frente + 0.02);
    f.lineTo(a + l, frente + 0.1);
    if (i < dentes - 1) {
      f.lineTo(a + l, frente + compDente - 0.03);
      f.lineTo(a + l + passo * vao * 0.5, frente + compDente);
      f.lineTo(a + passo, frente + compDente - 0.03);
      f.lineTo(a + passo, frente + 0.1);
    }
  }
  f.lineTo(x0 + larg, frente + fundo - 0.12);
  f.lineTo(x0 + larg - 0.12, frente + fundo);
  f.closePath();
  yield;
  const g = new THREE.ExtrudeGeometry(f, { depth: esp - chanfro * 2, bevelEnabled: true, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 1, curveSegments: 1 });
  // (x, y=z_da_peça, z=altura) → (x, altura, z)
  yield;
  g.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, esp - chanfro, 0, 1, 0, 0, 0, 0, 0, 1));
  yield;
  return g;
}

/** afina a frente da placa (cunha) e refaz a normal das faces */
function cunha(g: THREE.BufferGeometry, z0: number, z1: number, minimo: number, base = 0) {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const k = limita((p.getZ(i) - z0) / (z1 - z0), 0, 1);
    p.setY(i, base + (p.getY(i) - base) * (minimo + (1 - minimo) * k));
  }
  g.computeVertexNormals();
  // chapa retificada nunca é plana de espelho: um abaulado leve dá degradê no reflexo
  const n = g.getAttribute("normal");
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    if (n.getY(i) < 0.8) continue;
    v.set(n.getX(i) + p.getX(i) * 0.085, n.getY(i), n.getZ(i) + (p.getZ(i) - 0.7) * 0.16).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** bloco com cantos arredondados por superelipse, seção que muda com z */
function bloco(z0: number, z1: number, wl: (t: number) => number, y0: (t: number) => number, y1: (t: number) => number, n = 6, nu = 14, nv = 40) {
  return passosGrade(
    nu,
    nv,
    (u, v) => {
      const a = v * Math.PI * 2;
      const e = 2 / n;
      const t = limita((u - 0.12) / 0.76, 0, 1);
      const tampa = u < 0.12 ? Math.sin(((u / 0.12) * Math.PI) / 2) : u > 0.88 ? Math.sin((((1 - u) / 0.12) * Math.PI) / 2) : 1;
      const raio = 0.1;
      const z = u < 0.12 ? z0 + raio * (1 - Math.cos(((u / 0.12) * Math.PI) / 2)) : u > 0.88 ? z1 - raio * (1 - Math.cos((((1 - u) / 0.12) * Math.PI) / 2)) : z0 + raio + (z1 - z0 - raio * 2) * t;
      const m = tampa;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const cy = (y0(t) + y1(t)) / 2;
      const h = (y1(t) - y0(t)) / 2;
      return [wl(t) * Math.sign(c) * Math.abs(c) ** e * m, cy + h * Math.sign(s) * Math.abs(s) ** e * m, z];
    },
    { volta: true, inverte: true },
  );
}

/** escovado: riscos finos ao longo do corpo, em rugosidade e relevo */
function* texturaEscovada(): Passos<THREE.DataTexture> {
  const w = 256;
  const h = 256;
  const r = sorteio(11);
  const d = new Uint8Array(w * h * 4);
  // u = comprimento, v = volta. Risco ao longo de u: ruído que varia rápido em v e devagar em u
  const linhas = Array.from({ length: h }, () => [r(), r() * 6.28, 0.5 + r() * 2.5]);
  for (let y = 0; y < h; y++) {
    if (y % 8 === 0) yield;
    const a = linhas[y];
    const b = linhas[(y + 1) % h];
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const v = a[0] * 0.7 + b[0] * 0.3 + 0.22 * Math.sin((x / w) * 6.283 * Math.round(a[2]) + a[1]) + (r() - 0.5) * 0.16;
      const c = limita(v, 0, 1) * 255;
      d[k] = c;
      d[k + 1] = 150 + c * 0.41; // rugosidade
      d[k + 2] = 255;
      d[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, w, h);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.repeat.set(1, 6);
  t.needsUpdate = true;
  return t;
}

/** pente guia: moldura e dentes curvos, preto com fio de luz */
function* pentePlastico(altura: number): Passos<THREE.BufferGeometry> {
  const pecas: THREE.BufferGeometry[] = [];
  const dentes = 11;
  const larg = 4.7;
  for (let i = 0; i < dentes; i++) {
    const x = -larg / 2 + 0.14 + ((larg - 0.28) * i) / (dentes - 1);
    const f = new THREE.Shape();
    // perfil lateral do dente em (z, y): sola encosta no cabelo, ponta fina na frente
    f.moveTo(2.3, 0.1);
    f.lineTo(2.3, -altura + 0.12);
    f.quadraticCurveTo(2.25, -altura, 2.0, -altura);
    f.lineTo(0.3, -altura);
    f.quadraticCurveTo(-0.55, -altura + 0.02, -0.95, -altura + 0.24);
    f.quadraticCurveTo(-0.7, -altura + 0.3, -0.4, -altura + 0.36);
    f.quadraticCurveTo(-0.12, Math.min(-altura + 0.7, -0.05), 0.34, -0.02);
    f.lineTo(1.2, 0.1);
    f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1, curveSegments: 5 });
    g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x - 0.05, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    // a troca de eixos espelha: vira as faces de volta
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    const n = g.getAttribute("normal") as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k += 3) {
      for (const at of [p, n]) {
        const a = [at.getX(k + 1), at.getY(k + 1), at.getZ(k + 1)] as const;
        at.setXYZ(k + 1, at.getX(k + 2), at.getY(k + 2), at.getZ(k + 2));
        at.setXYZ(k + 2, a[0], a[1], a[2]);
      }
    }
    pecas.push(g);
    yield;
  }
  // moldura de trás e laterais
  pecas.push(yield* bloco(1.75, 2.75, () => 2.48, () => -altura + 0.02, () => 0.34, 9, 10, 32));
  yield;
  return junta(pecas);
}

interface MaquinaContexto {
  renderer: THREE.WebGLRenderer;
  nivel: "alto" | "baixo";
  env: THREE.Texture | null;
}

export const criaMaquina = (ctx: MaquinaContexto) => agora(passosMaquina(ctx));

/** A mesma máquina, peça por peça, para montar sem segurar a página. */
export function* passosMaquina(ctx: MaquinaContexto): Passos<MaquinaDourada> {
  const proprio = ctx.env ? null : yield* passosEstudio(ctx.renderer);
  const env = ctx.env ?? proprio?.textura ?? null;
  const escovado = yield* texturaEscovada();
  const grupo = new THREE.Group();
  const corpoG = new THREE.Group();
  corpoG.rotation.x = -INCLINA;
  corpoG.position.set(0, 0.16, 0.35);
  grupo.add(corpoG);

  const ouro = new THREE.MeshPhysicalMaterial({
    color: "#e2ab4a", metalness: 1, roughness: 0.32, roughnessMap: escovado, bumpMap: escovado, bumpScale: 0.09,
    anisotropy: ctx.nivel === "alto" ? 0.55 : 0, anisotropyRotation: 0, envMap: env, envMapIntensity: 1.0,
  });
  const ouroVivo = new THREE.MeshStandardMaterial({ color: "#f0bd5e", metalness: 1, roughness: 0.14, envMap: env, envMapIntensity: 1.1 });
  const preto = new THREE.MeshPhysicalMaterial({ color: "#08080a", metalness: 0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 0.9 });
  const fosco = new THREE.MeshStandardMaterial({ color: "#0d0d10", metalness: 0.1, roughness: 0.55, envMap: env, envMapIntensity: 0.9 });
  const cromo = new THREE.MeshStandardMaterial({ color: "#dfe3ea", metalness: 1, roughness: 0.24, envMap: env, envMapIntensity: 0.72 });
  const aco = new THREE.MeshStandardMaterial({ color: "#cfd4dc", metalness: 1, roughness: 0.3, roughnessMap: escovado, bumpMap: escovado, bumpScale: 0.12, envMap: env, envMapIntensity: 0.72 });
  const plastico = new THREE.MeshPhysicalMaterial({ color: "#121317", metalness: 0, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.2, envMap: env, envMapIntensity: 1.2 });
  const led = new THREE.MeshBasicMaterial({ color: "#eef4ff" });

  const p3 = new THREE.Vector3();
  const nTopo = (x: number, z: number) => {
    const e = 0.02;
    return p3.set(-(topo(x + e, z) - topo(x - e, z)) / (2 * e), 1, -(topo(x, z + e) - topo(x, z - e)) / (2 * e)).normalize();
  };
  const assenta = (o: THREE.Object3D, x: number, z: number, sobe = 0) => {
    const n = nTopo(x, z).clone();
    o.position.set(x, topo(x, z), z).addScaledVector(n, sobe);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    return o;
  };
  const soma = (g: THREE.BufferGeometry, m: THREE.Material, onde: THREE.Object3D = corpoG) => {
    const o = new THREE.Mesh(g, m);
    onde.add(o);
    return o;
  };

  soma(yield* corpo(), ouro);
  soma(yield* tampaTras(), fosco);
  soma(yield* friso(FIM + 0.06, 0.055, 0.945), ouroVivo);
  soma(yield* painel(), preto);
  soma(yield* filete(0.055, 0.075, -0.005), ouroVivo);

  // bico preto que segura a lâmina
  soma(yield* bloco(0.95, 2.5, (t) => 2.02 + 0.12 * t, () => 0.02, (t) => 0.92 + 0.98 * t, 5, 12, 40), fosco);
  // friso dourado entre bico e corpo
  soma(yield* friso(1.86, 0.06, 0.985), ouroVivo);

  // chave liga/desliga sobre trilho, no painel
  const trilho = soma(yield* bloco(-0.95, 0.95, () => 0.33, () => -0.05, () => 0.035, 8, 8, 24), fosco);
  assenta(trilho, 0, 9.05, 0.055);
  const chave = new THREE.Group();
  soma(yield* bloco(-0.42, 0.42, () => 0.27, () => 0, () => 0.2, 6, 8, 24), ouroVivo, chave);
  const ranhuras: THREE.BufferGeometry[] = [];
  for (let i = -2; i <= 2; i++) {
    const g = new THREE.BoxGeometry(0.42, 0.05, 0.045);
    g.translate(0, 0.205, i * 0.125);
    ranhuras.push(g);
  }
  soma(junta(ranhuras), fosco, chave);
  assenta(chave, 0, 8.72, 0.07);
  corpoG.add(chave);

  yield;
  // três pontos de carga, o único azul-branco do objeto
  const pontos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14);
    const o = assenta(new THREE.Object3D(), -0.28 + i * 0.28, 11.1, 0.062);
    o.updateMatrix();
    g.applyMatrix4(o.matrix);
    pontos.push(g);
  }
  soma(junta(pontos), led);

  yield;
  // ranhuras de pega no fim do painel
  const pega: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const z = 11.9 + i * 0.34;
    const g = new THREE.CapsuleGeometry(0.045, 1.35, 3, 8);
    g.rotateZ(Math.PI / 2);
    const o = assenta(new THREE.Object3D(), 0, z, 0.055);
    o.updateMatrix();
    g.applyMatrix4(o.matrix);
    pega.push(g);
  }
  soma(junta(pega), fosco);

  // dois parafusos na cabeça: aro escareado, cabeça abaulada e fenda reta
  for (const x of [-1.16, 1.16]) {
    yield;
    const par = new THREE.Group();
    soma(torneado([[0.3, -0.06], [0.3, 0.012], [0.275, 0.03], [0.235, 0.022], [0.225, -0.03]], 28), ouroVivo, par);
    soma(torneado([[0.225, -0.04], [0.215, 0.02], [0.17, 0.052], [0.09, 0.07], [0.0001, 0.075]], 28), cromo, par);
    const fenda = soma(new THREE.BoxGeometry(0.4, 0.05, 0.045), fosco, par);
    fenda.position.y = 0.054;
    fenda.rotation.y = x > 0 ? 0.5 : -0.9;
    assenta(par, x, 4.15, 0.02);
    corpoG.add(par);
  }

  // alavanca lateral do degradê
  const alav = new THREE.Group();
  const eixoA = soma(torneado([[0, 0.2], [0.2, 0.2], [0.26, 0.15], [0.28, 0.06], [0.28, -0.1]], 24), ouroVivo, alav);
  eixoA.rotation.z = Math.PI / 2;
  const braco = soma(yield* bloco(-0.16, 3.0, (t) => 0.055 + 0.01 * t, (t) => -0.15 + 0.03 * t, (t) => 0.15 - 0.03 * t, 5, 10, 20), ouroVivo, alav);
  braco.position.x = -0.13;
  braco.rotation.x = -0.12;
  const bola = soma(new THREE.SphereGeometry(0.2, 18, 12), preto, alav);
  bola.position.set(-0.16, 0.33, 2.9);
  alav.position.set(-2.42, 1.05, 3.1);
  corpoG.add(alav);

  yield;
  // saída do fio: manga de borracha com gomos
  const gomos: Array<[number, number]> = [[0.62, -0.2], [0.62, 0.02], [0.58, 0.1], [0.46, 0.14]];
  for (let i = 0; i < 7; i++) {
    const r = 0.44 - i * 0.026;
    const y = 0.16 + i * 0.27;
    gomos.push([r, y], [r, y + 0.16], [r - 0.07, y + 0.18], [r - 0.07, y + 0.25]);
  }
  gomos.push([0.2, 2.08], [0.17, 2.1]);
  const manga = soma(torneado(gomos, 24), fosco);
  manga.rotation.x = Math.PI / 2;
  manga.position.set(0, EIXO_Y(16), FIM + 0.78);
  const saida = new THREE.Object3D();
  saida.position.set(0, EIXO_Y(16), FIM + 0.78 + 2);
  corpoG.add(saida);

  yield;
  // lâminas: a de baixo parada, a de cima corre de lado
  // uma plaquinha antes, jogada fora: o navegador já chega "quente" na placa grande, que não dá para fatiar
  for (const n of [4, 9]) yield* placaDentada(1, 1, n, 0.42, 0.42, 0.26, 0, 0.018);
  const inferior = cunha(yield* placaDentada(4.66, 2.3, 26, 0.42, 0.42, 0.26, 0, 0.018), -0.05, 0.9, 0.3);
  soma(inferior, aco, grupo);
  yield;
  const superiorG = new THREE.Group();
  const superior = cunha(yield* placaDentada(4.05, 1.25, 23, 0.3, 0.4, 0.2, 0.2, 0.018), 0.15, 0.8, 0.45);
  superior.translate(0, 0.14, 0);
  yield;
  soma(superior, aco, superiorG);
  superiorG.position.y = 0.05;
  grupo.add(superiorG);
  // dois parafusos da lâmina
  for (const x of [-1.15, 1.15]) {
    const par = soma(torneado([[0, 0.12], [0.12, 0.12], [0.2, 0.06], [0.21, 0]], 18), cromo, grupo);
    par.position.set(x, 0.27, 1.75);
  }

  const pentes: Array<{ n: Pente; m: THREE.Mesh<THREE.BufferGeometry> }> = [];
  for (const n of [3, 2, 1] as const) {
    yield;
    const m = new THREE.Mesh(yield* pentePlastico({ 3: 1.12, 2: 0.72, 1: 0.36 }[n]), plastico);
    m.visible = false;
    grupo.add(m);
    pentes.push({ n, m });
  }

  const tri = triangulos(grupo) - pentes.reduce((s, p) => s + (p.m.geometry.index?.count ?? 0) / 3, 0) * 0.66;
  return {
    grupo,
    saida,
    triangulos: Math.round(tri),
    vibra(tempo, forca) {
      superiorG.position.x = Math.sin(tempo * 260) * 0.085 * forca;
      corpoG.position.x = Math.sin(tempo * 170) * 0.006 * forca;
    },
    pente(p, t) {
      for (const x of pentes) {
        x.m.visible = x.n === p && t > 0.02;
        if (x.m.visible) {
          const k = 1 - (1 - t) ** 3;
          x.m.position.set(0, -(1 - k) * 0.4, -(1 - k) * 2.6);
          x.m.scale.setScalar(0.6 + 0.4 * k);
        }
      }
    },
    luz(l) {
      led.color.setRGB(0.08 + 2.2 * l, 0.09 + 2.4 * l, 0.1 + 2.8 * l);
    },
    dispose() {
      libera(grupo);
      escovado.dispose();
      proprio?.dispose();
    },
  };
}
