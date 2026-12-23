import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { abrir, normais, type Arquivo } from "./formato";
import { corDe, peca, type Item, type Look, type Lugar } from "./dados";
import { pele, prepararEstampa, tecido, tintas, vivos, type Tecido } from "./materiais";
import { esquecer, sorteio } from "./tecido";

export type Hora = "manha" | "tarde" | "noite";
export type Pessoa = "dora" | "ravi";
type Px = { x: number; y: number };
/** Centro do corpo, chão e pixels por metro, medidos na página. */
export type Quadro = { cx: number; by: number; s: number };

export type Opcoes = {
  leve: boolean;
  calmo: boolean;
  pessoa: Pessoa;
  look: Look;
  medir: () => Quadro;
  vivo: () => boolean;
  aoPronto: () => void;
  espelho?: boolean;
};

export const RAIZ = "/modelos/aprumo/3d";
const DIST = 5.2;
const OLHO = 1.15;
export const ESPELHO = { x: 0.92, y: 1.0, z: -1.15, l: 0.74, a: 1.9, giro: -0.36 };
const CAMADA: Record<Lugar, number> = { pes: 0, baixo: 0.012, inteiro: 0.014, cima: 0.019, casaco: 0.04, cabeca: 0.026, rosto: 0.012, mao: 0.02 };
/** Sem manga, a cava encosta na axila: a peça precisa de mais folga para a pele não furar o pano. */
const camadaDe = (v: { id: string; lugar: Lugar }) => (v.id === "regata" ? 0.028 : v.id === "vestido" ? 0.024 : CAMADA[v.lugar]);

type Vestida = {
  id: string;
  cor: string;
  lugar: Lugar;
  arq: Arquivo;
  malha: THREE.Mesh<THREE.BufferGeometry, Tecido>;
  pega: THREE.Vector3;
  fase: "mao" | "indo" | "vestida" | "voltando";
  t: number;
  de: { p: THREE.Vector3; q: THREE.Quaternion; e: number };
  ate: THREE.Vector3;
  m1: THREE.Vector3;
  v1: THREE.Vector3;
  m2: THREE.Vector3;
  v2: THREE.Vector3;
  solta: boolean;
  pousou: number;
  alvo: ReturnType<typeof tintas> | null;
  casa: THREE.Group;
};

const passo = (a: number, b: number, x: number) => {
  const f = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
const bit = (m: Uint8Array | null, i: number) => (m ? (m[i >> 3] >> (i & 7)) & 1 : 0);

export async function criarPalco(cx: HTMLElement, op: Opcoes) {
  const { leve, calmo } = op;
  const tela = document.createElement("canvas");
  const r = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "high-performance" });
  r.setClearColor(0x000000, 0);
  r.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  let dpr = Math.min(window.devicePixelRatio || 1, leve ? 2 : 1.75);
  r.setPixelRatio(dpr);
  const cena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 14);
  cam.position.set(0, OLHO, DIST);
  cam.updateMatrixWorld();

  // ambiente: painéis de luz de uma sala clara
  const sala = new THREE.Scene();
  sala.background = new THREE.Color(0.6, 0.585, 0.56);
  const placa = (x: number, y: number, z: number, l: number, a: number, f: number, cor = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sala.add(m);
  };
  placa(-3.2, 1.6, 2.2, 1.9, 3.2, 7, 0xfff6e8);
  placa(3.6, 0.8, 1.2, 1.2, 3, 2.6, 0xeaf0ff);
  placa(0, 4, 0, 4, 4, 2.2);
  placa(0, -3, 0, 8, 8, 0.34, 0xc9b48a);
  placa(1.2, 1, -4, 3, 3, 1.5, 0xfff0d0);
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(sala, 0.03);
  cena.environment = env.texture;
  pm.dispose();

  const sol = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sol.position.set(-2.1, 3.7, 3.1);
  sol.target.position.set(0, 0.85, 0);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -1.15, right: 1.15, top: 1.25, bottom: -1.25, near: 1, far: 9 });
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.012;
  sol.shadow.radius = 5;
  const contra = new THREE.DirectionalLight(0xffffff, 0.7);
  contra.position.set(2.6, 2.4, -2.4);
  cena.add(sol, sol.target, contra);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.ShadowMaterial({ color: 0x2a0d12, opacity: 0.3 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  cena.add(chao);
  // sombra de contato dos pés
  const ct = document.createElement("canvas");
  ct.width = ct.height = 128;
  const cg = ct.getContext("2d")!;
  const gr = cg.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, "rgba(40,12,16,.62)");
  gr.addColorStop(0.5, "rgba(40,12,16,.26)");
  gr.addColorStop(1, "rgba(40,12,16,0)");
  cg.fillStyle = gr;
  cg.fillRect(0, 0, 128, 128);
  const contato = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.62), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ct), transparent: true, depthWrite: false, toneMapped: false }));
  contato.rotation.x = -Math.PI / 2;
  contato.position.set(0, 0.002, 0.03);

  const vivo = vivos();
  const raiz = new THREE.Group();
  const corpo = new THREE.Group();
  const cabeca = new THREE.Group();
  cabeca.rotation.order = "YXZ";
  const mao = new THREE.Group();
  raiz.add(corpo);
  corpo.add(cabeca, mao);
  cena.add(raiz, contato);

  // ---------- pessoa
  type Corpo = {
    id: Pessoa;
    arq: Arquivo;
    itens: THREE.Object3D[];
    pele: { g: THREE.BufferGeometry; f: Uint32Array; mat: ReturnType<typeof pele> };
    base: { g: THREE.BufferGeometry; f: Uint32Array; mat: ReturnType<typeof pele> };
    olhos: THREE.Group[];
    palpebras: THREE.Mesh[];
    cabelo: THREE.InstancedMesh;
    mats: Float32Array;
  };
  let gente: Corpo | null = null;
  const malha = (p: Float32Array, f: Uint32Array, m: THREE.Material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(normais(p, f), 3));
    g.setIndex(new THREE.BufferAttribute(f, 1));
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    return o;
  };
  const indices = (a: Arquivo, k: string) => new Uint32Array(a.ler(k)!.buffer);

  const fioDeCabelo = (id: Pessoa) => {
    const p: number[] = [];
    const f: number[] = [];
    if (id === "dora") {
      const n = leve ? 16 : 22;
      const l = 3;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = t * Math.PI * 2 * 2.6;
        const raio = 0.0072 * (0.3 + 0.7 * passo(0, 0.35, t)) * (1 - 0.35 * passo(0.7, 1, t));
        const esp = 0.0034 * (1 - passo(0.75, 1, t) * 0.75);
        for (let j = 0; j < l; j++) {
          const b = (j / l) * Math.PI * 2;
          p.push(Math.cos(a) * (raio + Math.cos(b) * esp), t * 0.034 + Math.sin(b) * esp, Math.sin(a) * (raio + Math.cos(b) * esp));
          if (i < n) {
            const j2 = (j + 1) % l;
            const q = i * l;
            f.push(q + j, q + l + j, q + j2, q + j2, q + l + j, q + l + j2);
          }
        }
      }
    } else {
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const larg = 0.0066 * Math.pow(Math.sin(Math.PI * (0.18 + 0.8 * t)), 0.8);
        for (const [x, z] of [[-1, 0], [0, 1], [1, 0]]) p.push(x * larg + Math.sin(t * 3) * 0.0012, t * 0.04, z * larg * 0.55 - t * t * 0.007);
        if (i < n) {
          const q = i * 3;
          for (const j of [0, 1]) f.push(q + j, q + j + 1, q + 3 + j, q + j + 1, q + 4 + j, q + 3 + j);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(f);
    g.computeVertexNormals();
    return g;
  };

  const irisDe = (cor: string) => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#e9e0d6";
    g.fillRect(0, 0, 256, 256);
    const R = 66;
    const h = g.createRadialGradient(128, 128, 16, 128, 128, R);
    const k = new THREE.Color(cor);
    h.addColorStop(0, `#${k.clone().multiplyScalar(1.9).getHexString()}`);
    h.addColorStop(0.72, `#${k.getHexString()}`);
    h.addColorStop(1, `#${k.clone().multiplyScalar(0.22).getHexString()}`);
    g.fillStyle = h;
    g.beginPath();
    g.arc(128, 128, R, 0, 7);
    g.fill();
    g.globalAlpha = 0.28;
    g.strokeStyle = "#e8c79a";
    for (let i = 0; i < 60; i++) {
      const a = i * 0.105;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30);
      g.lineTo(128 + Math.cos(a) * (46 + (i % 5) * 3), 128 + Math.sin(a) * (46 + (i % 5) * 3));
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = "#0c0807";
    g.beginPath();
    g.arc(128, 128, 27, 0, 7);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.9)";
    g.beginPath();
    g.arc(108, 104, 9, 0, 7);
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  function montarGente(id: Pessoa, arq: Arquivo) {
    if (gente) desmontarGente();
    const cab = arq.cab;
    const itens: THREE.Object3D[] = [];
    const F = indices(arq, "F");
    const mp = pele(vivo);
    const mb = pele(vivo, true);
    const corPele = new THREE.Color(cab.pele!);
    mb.u.uPele.value.copy(corPele);
    const V = arq.pontos("V").p;
    const p = malha(V, F, mp);
    p.geometry.setAttribute("aC", new THREE.BufferAttribute(arq.ler("C")!, 4, true));
    const A = arq.ler("A")!;
    const ap = new Uint8Array(V.length / 3 * 2);
    for (let i = 0; i < ap.length / 2; i++) {
      ap[i * 2] = A[i * 4];
      ap[i * 2 + 1] = A[i * 4 + 1];
    }
    p.geometry.setAttribute("aP", new THREE.BufferAttribute(ap, 2, true));
    const Fb = indices(arq, "Fb");
    const vb = arq.pontos("Vb");
    const b = malha(vb.p, Fb, mb);
    const cb = new Uint8Array(vb.w.length * 4);
    vb.w.forEach((w, i) => (cb[i * 4 + 3] = w));
    b.geometry.setAttribute("aC", new THREE.BufferAttribute(cb, 4, true));
    b.geometry.setAttribute("aP", new THREE.BufferAttribute(new Uint8Array(vb.w.length * 2), 2, true));
    const J = cab.juntas!;
    mb.u.uCorte.value = J["upperleg01.L"][1] + 0.1;
    corpo.add(p, b);
    itens.push(p, b);

    const pes = J["neck01"] ?? [0, 1.45, 0];
    const cabo = J["head"] ?? [0, 1.55, 0];
    vivo.uPivo.value.set(0, cabo[1], cabo[2]);
    vivo.uCab.value.set(0, 0, pes[1] - 0.005, cabo[1] + 0.03);
    vivo.uTorax.value = (J["spine01"]?.[1] ?? 1.25) - 0.06;
    cabeca.position.copy(vivo.uPivo.value);
    const dentro = new THREE.Group();
    dentro.position.copy(vivo.uPivo.value).negate();
    dentro.name = "dentro";
    cabeca.clear();
    cabeca.add(dentro);
    const cap = new THREE.Color(cab.cabelo!);
    const mc = new THREE.MeshStandardMaterial({ color: cap, roughness: id === "dora" ? 0.5 : 0.46, side: THREE.DoubleSide });
    const touca = malha(arq.pontos("Vc").p, indices(arq, "Fc"), new THREE.MeshStandardMaterial({ color: cap.clone().multiplyScalar(0.8), roughness: 0.9, side: THREE.DoubleSide }));
    const q = new Int16Array(arq.ler("inst")!.buffer);
    const n = q.length / 12;
    const cabelo = new THREE.InstancedMesh(fioDeCabelo(id), mc, n);
    cabelo.frustumCulled = false;
    const mt = new THREE.Matrix4();
    const sr = sorteio(3);
    const tom = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const g = (k: number) => q[i * 12 + k];
      const e = cab.q[3] / 16383;
      mt.compose(
        new THREE.Vector3(cab.q[0] + g(0) * e, cab.q[1] + g(1) * e, cab.q[2] + g(2) * e),
        new THREE.Quaternion(g(4), g(5), g(6), g(7)).normalize(),
        new THREE.Vector3(g(8) / 8192, g(9) / 8192, g(10) / 8192),
      );
      cabelo.setMatrixAt(i, mt);
      cabelo.setColorAt(i, tom.setScalar(0.72 + sr() * 0.62));
    }
    const mats = (cabelo.instanceMatrix.array as Float32Array).slice();
    // sobrancelha: três fileiras de pontos; as de fora somem aos poucos
    const vs = arq.pontos("Vs").p;
    const cs = new Float32Array((vs.length / 3) * 4);
    const larguraS = id === "dora" ? 1.75 : 2;
    for (let i = 0; i < vs.length / 3; i++) {
      const j = i % 66;
      const col = j % 22;
      const meio = i - j + 22 + col;
      const fora = Math.floor(j / 22) !== 1;
      if (fora) for (let k = 0; k < 3; k++) vs[i * 3 + k] = vs[meio * 3 + k] + (vs[i * 3 + k] - vs[meio * 3 + k]) * larguraS;
      cs.set([1, 1, 1, fora ? 0 : 0.95 * passo(-1, 3, col) * passo(22, 15, col)], i * 4);
    }
    const sob = malha(vs, indices(arq, "Fs"), new THREE.MeshStandardMaterial({ color: new THREE.Color().fromArray(cab.sobr!.map((v) => v * v)), roughness: 0.9, transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide }));
    sob.geometry.setAttribute("color", new THREE.BufferAttribute(cs, 4));
    dentro.add(touca, cabelo, sob);
    itens.push(touca, cabelo, sob);
    touca.castShadow = true;
    cabelo.castShadow = !leve;
    for (const o of [p, b, touca]) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
    cabelo.receiveShadow = true;

    const olhos: THREE.Group[] = [];
    const palpebras: THREE.Mesh[] = [];
    const mapaOlho = irisDe(cab.iris!);
    const frente = new THREE.Vector3().fromArray(cab.frente!);
    const reto = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), frente);
    for (const o of cab.olhos!) {
      const base = new THREE.Group();
      base.position.fromArray(o.c);
      base.quaternion.copy(reto);
      const g = new THREE.SphereGeometry(o.r, 24, 18);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i) / o.r;
        const x = pos.getX(i) / o.r;
        const y = pos.getY(i) / o.r;
        const a = Math.acos(Math.min(1, Math.max(-1, z)));
        const l = Math.hypot(x, y) || 1;
        const d = Math.min(0.5, a * 0.51);
        uv.setXY(i, 0.5 + (x / l) * d, 0.5 + (y / l) * d);
      }
      const bola = new THREE.Group();
      const e = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: mapaOlho, roughness: 0.18, envMapIntensity: 0.7 }));
      bola.add(e);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(o.r * 1.035, 24, 10, 0, Math.PI, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: corPele.clone().multiplyScalar(0.86), roughness: 0.6, side: THREE.DoubleSide }));
      const cilio = new THREE.Mesh(new THREE.TorusGeometry(o.r * 1.045, o.r * 0.045, 5, 28, Math.PI), new THREE.MeshStandardMaterial({ color: "#120a08", roughness: 0.8 }));
      cilio.rotation.x = Math.PI / 2;
      lid.add(cilio);
      base.add(bola, lid);
      dentro.add(base);
      olhos.push(bola);
      palpebras.push(lid);
      itens.push(e, lid);
    }
    gente = { id, arq, itens, pele: { g: p.geometry, f: F, mat: mp }, base: { g: b.geometry, f: Fb, mat: mb }, olhos, palpebras, cabelo, mats };
  }
  function desmontarGente() {
    if (!gente) return;
    for (const o of gente.itens) {
      o.removeFromParent();
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.MeshStandardMaterial).map?.dispose();
        (o.material as THREE.Material).dispose();
      }
    }
    gente = null;
  }

  // ---------- peças
  const vestidas = new Map<Lugar, Vestida>();
  const saindo = new Set<Vestida>();
  let levada: Vestida | null = null;
  let desejo: Look = op.look;
  const px = leve ? 768 : 1024;

  const buscar = (id: string, q: Pessoa) => abrir(`${RAIZ}/${q}/${id}.bin`);
  function costurar(id: string, cor: string, arq: Arquivo): Vestida {
    const p = peca(id);
    const cab = arq.cab;
    const P = arq.pontos("P").p;
    const E = arq.ler("E")!;
    const L = new Uint16Array(arq.ler("L")!.buffer);
    const F = indices(arq, "F");
    const n = L.length / 4;
    const m = new Uint16Array(n);
    for (let i = 0; i < n; i++) m[i] = L[i * 4];
    const N = normais(P, F, m);
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const am = new Uint8Array(n * 4);
    const u = cab.u!;
    for (let i = 0; i < n; i++) {
      const g = m[i];
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = P[g * 3 + k];
        nor[i * 3 + k] = N[g * 3 + k];
      }
      uv[i * 2] = u[0] + (L[i * 4 + 1] / 65535) * Math.max(u[2] - u[0], 1e-3);
      uv[i * 2 + 1] = u[1] + (L[i * 4 + 2] / 65535) * Math.max(u[3] - u[1], 1e-3);
      am[i * 4] = E[g * 4];
      am[i * 4 + 1] = E[g * 4 + 1];
      am[i * 4 + 2] = L[i * 4 + 3] & 1 ? 255 : 0;
      am[i * 4 + 3] = L[i * 4 + 3] >> 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("aU", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("aM", new THREE.BufferAttribute(am, 4, true));
    g.setIndex(new THREE.BufferAttribute(F, 1));
    g.computeBoundingBox();
    const cx3 = g.boundingBox!;
    const mat = tecido(p, cab, vivo, p.lugar === "pes" || p.lugar === "cabeca" ? 512 : px, leve);
    const c = corDe(p, cor);
    const t = tintas(p, c);
    for (const k of Object.keys(t) as (keyof typeof t)[]) mat.u[k].value.copy(t[k]);
    prepararEstampa(mat, c, leve);
    const alt = cx3.max.y - cx3.min.y;
    mat.u.uTopo.value.set(cx3.max.y - (p.lugar === "baixo" ? 0.05 : 0.12), 1 / Math.max(alt, 0.25));
    mat.u.uBarra.value = p.lugar === "baixo" ? 0.03 : 0;
    mat.u.uCorpo.value = p.lugar === "cabeca" || p.lugar === "rosto" || p.lugar === "mao" ? 0 : 1;
    const o = new THREE.Mesh(g, mat);
    o.frustumCulled = false;
    o.castShadow = p.lugar !== "rosto";
    o.receiveShadow = true;
    const mole = !["pes", "cabeca", "rosto"].includes(p.lugar);
    const pega = cx3.getCenter(new THREE.Vector3());
    if (mole) pega.y = cx3.max.y - alt * (p.lugar === "mao" ? 0.05 : 0.16);
    return {
      id, cor: c.id, lugar: p.lugar, arq, malha: o, pega, fase: "mao", t: 0,
      de: { p: new THREE.Vector3(), q: new THREE.Quaternion(), e: 1 }, ate: new THREE.Vector3(),
      m1: new THREE.Vector3(), v1: new THREE.Vector3(), m2: new THREE.Vector3(), v2: new THREE.Vector3(), solta: true, pousou: -9, alvo: null,
      casa: p.lugar === "cabeca" || p.lugar === "rosto" ? cabeca : p.lugar === "mao" ? mao : corpo,
    };
  }
  const jogarFora = (v: Vestida) => {
    v.malha.removeFromParent();
    v.malha.geometry.dispose();
    v.malha.material.u.tDet.value?.dispose();
    v.malha.material.dispose();
  };
  /** Posição da malha dentro do grupo quando está vestida. */
  const repouso = (v: Vestida, o: THREE.Vector3) => {
    if (v.casa === cabeca) o.copy(vivo.uPivo.value).negate();
    else if (v.casa === mao) o.copy(mao.position).negate();
    else o.set(0, 0, 0);
    return o;
  };

  function mascarar() {
    if (!gente) return;
    const firmes = [...vestidas.values()].filter((v) => v.fase === "vestida" || (v.fase === "indo" && v.t > 0.86));
    for (const [k, alvo] of [["mp", gente.pele], ["mb", gente.base]] as const) {
      const ms = firmes.map((v) => v.arq.ler(k)).filter((m): m is Uint8Array => !!m);
      const f = alvo.f;
      if (!ms.length) {
        alvo.g.setIndex(new THREE.BufferAttribute(f, 1));
        continue;
      }
      const novo = new Uint32Array(f.length);
      const some = (i: number) => ms.some((m) => bit(m, i));
      let n = 0;
      for (let i = 0; i < f.length; i += 3) {
        if (some(f[i]) && some(f[i + 1]) && some(f[i + 2])) continue;
        novo[n++] = f[i];
        novo[n++] = f[i + 1];
        novo[n++] = f[i + 2];
      }
      alvo.g.setIndex(new THREE.BufferAttribute(novo.slice(0, n), 1));
    }
    gente.base.mat.u.uNua.value = firmes.some((v) => v.lugar === "cima" || v.lugar === "inteiro") ? 1 : 0;
    // manga comprida por baixo de casaco de manga comprida: a de baixo fica recolhida
    const longo = firmes.some((v) => v.id === "sobretudo" || v.id === "jaqueta");
    const J = gente.arq.cab.juntas!;
    // por baixo da roupa, a base encolhe um dedo para não furar o pano de perfil
    gente.base.mat.u.uPeito.value = J["upperarm01.L"][1];
    for (const v of vestidas.values()) {
      if (v.lugar !== "cima" && v.lugar !== "inteiro") continue;
      const [o, a, b] = [J["upperarm01.L"], J["lowerarm01.L"], J["wrist.L"]];
      v.malha.material.u.uOmbro.value.set(Math.abs(o[0]), o[1], o[2]);
      v.malha.material.u.uCotovelo.value.set(Math.abs(a[0]), a[1], a[2], longo && firmes.includes(v) ? 1 : 0);
      v.malha.material.u.uPunho.value.set(Math.abs(b[0]), b[1], b[2]);
    }
    // o chapéu esconde o cabelo que ficaria atravessando a copa
    const ch = firmes.find((v) => v.lugar === "cabeca");
    const arr = gente.cabelo.instanceMatrix.array as Float32Array;
    arr.set(gente.mats);
    if (ch) {
      const [a, b, c] = ch.arq.cab.plano!;
      const o = ch.arq.cab.o!;
      for (let i = 0; i < arr.length; i += 16) {
        const h = (arr[i + 12] - o[0]) * a + (arr[i + 13] - o[1]) * b + (arr[i + 14] - o[2]) * c;
        if (h > -0.012) for (let k = 0; k < 11; k++) arr[i + k] = 0;
      }
    }
    gente.cabelo.instanceMatrix.needsUpdate = true;
    sujo = true;
  }

  // ---------- luz
  const LUZ: Record<Hora, { sol: string; f: number; contra: string; cf: number; env: number; tom: string; exp: number; p: [number, number, number] }> = {
    manha: { sol: "#fff8ee", f: 2.15, contra: "#eef3ff", cf: 0.8, env: 0.7, tom: "#ffffff", exp: 1.0, p: [-2.1, 3.7, 3.1] },
    tarde: { sol: "#ffb56b", f: 3.1, contra: "#ff9d5c", cf: 1.5, env: 0.5, tom: "#ffd9b0", exp: 1.0, p: [-3.3, 1.9, 2.5] },
    noite: { sol: "#ffd9a6", f: 2.1, contra: "#8fa4ff", cf: 1.7, env: 0.3, tom: "#cdb9d8", exp: 0.96, p: [-0.5, 4.4, 2.2] },
  };
  const luzAlvo = { sol: new THREE.Color(), contra: new THREE.Color(), tom: new THREE.Color(), f: 0, cf: 0, env: 0, exp: 1, p: new THREE.Vector3() };
  const luz = (h: Hora, ja = false) => {
    const l = LUZ[h];
    luzAlvo.sol.set(l.sol);
    luzAlvo.contra.set(l.contra);
    luzAlvo.tom.set(l.tom);
    Object.assign(luzAlvo, { f: l.f, cf: l.cf, env: l.env, exp: l.exp });
    luzAlvo.p.fromArray(l.p);
    if (ja || calmo) acender(1);
    sujo = true;
  };
  const acender = (k: number) => {
    sol.color.lerp(luzAlvo.sol, k);
    contra.color.lerp(luzAlvo.contra, k);
    vivo.uLuz.value.lerp(luzAlvo.tom, k);
    sol.intensity += (luzAlvo.f - sol.intensity) * k;
    contra.intensity += (luzAlvo.cf - contra.intensity) * k;
    cena.environmentIntensity += (luzAlvo.env - cena.environmentIntensity) * k;
    r.toneMappingExposure += (luzAlvo.exp - r.toneMappingExposure) * k;
    sol.position.lerp(luzAlvo.p, k);
  };

  // ---------- espelho: só a pessoa; o quarto refletido já está na imagem de fundo
  let vidro: Reflector | null = null;
  if (op.espelho !== false) {
    const base = (Reflector as unknown as { ReflectorShader: { uniforms: object; vertexShader: string } }).ReflectorShader;
    vidro = new Reflector(new THREE.PlaneGeometry(ESPELHO.l, ESPELHO.a), {
      multisample: 4,
      clipBias: 0.001,
      shader: {
        name: "ApEspelho",
        uniforms: base.uniforms,
        vertexShader: base.vertexShader,
        fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vUv; void main(){ vec4 c=texture2DProj(tDiffuse,vUv); gl_FragColor=vec4(c.rgb/max(c.a,.004)*.9,c.a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      },
    } as ConstructorParameters<typeof Reflector>[1]);
    (vidro.material as THREE.ShaderMaterial).transparent = true;
    vidro.renderOrder = -1; // antes do chão: a sombra que passa por trás do vidro não aparece nele
    vidro.position.set(ESPELHO.x, ESPELHO.y, ESPELHO.z);
    vidro.rotation.y = ESPELHO.giro;
    cena.add(vidro);
  }

  // ---------- sinal de onde a peça entra
  const sinal = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uF: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color("#fff6d6") } },
      vertexShader: `varying vec3 vN,vV; varying float vY; void main(){ vec3 p=position+normal*.012; vY=position.y; vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*.985,1.); gl_Position.z=q.z/q.w*gl_Position.w; }`,
      fragmentShader: `uniform float uF,uT; uniform vec3 uC; varying vec3 vN,vV; varying float vY; void main(){ float b=1.-abs(dot(normalize(vN),normalize(vV))); float l=.5+.5*sin(vY*26.-uT*5.); gl_FragColor=vec4(uC,uF*(.16+.62*pow(b,1.8)+.16*l)); }`,
    }),
  );
  sinal.visible = false;
  sinal.frustumCulled = false;
  sinal.layers.set(1); // o espelho só enxerga a camada 0
  cam.layers.enable(1);
  vidro?.getReflectionCamera(cam).layers.set(0);

  // ---------- medidas e enquadramento
  let L = 1;
  let A = 1;
  let quadro: Quadro = { cx: 0, by: 0, s: 1 };
  let sujo = true;
  function medir() {
    L = Math.max(1, cx.clientWidth);
    A = Math.max(1, cx.clientHeight);
    quadro = op.medir();
    r.setSize(L, A, false);
    // o reflexo usa a mesma câmera da tela: a imagem dele segue a proporção do palco, com um teto de pixels
    const px = Math.min(dpr, Math.sqrt((leve ? 0.8e6 : 1.9e6) / (L * A)));
    vidro?.getRenderTarget().setSize(Math.round(L * px), Math.round(A * px));
    const n = cam.near / DIST;
    const { cx: x, by, s } = quadro;
    cam.projectionMatrix.makePerspective((-x / s) * n, ((L - x) / s) * n, (by / s - OLHO) * n, ((by - A) / s - OLHO) * n, cam.near, cam.far, cam.coordinateSystem);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    sujo = true;
  }
  const mundo = (p: Px, z: number, o: THREE.Vector3) => {
    const k = (DIST - z) / DIST;
    return o.set(((p.x - quadro.cx) / quadro.s) * k, OLHO + ((quadro.by - p.y) / quadro.s - OLHO) * k, z);
  };

  // ---------- vida
  let giro = 0;
  let giroAlvo = 0;
  let giroV = 0;
  let atraso = 0;
  let atrasoV = 0;
  let puxando = false;
  const dedo: Px = { x: 0, y: 0 };
  let dedoVivo = -9;
  let relogio = 0;
  let piscada = 2.4;
  const palpebra = -0.42;
  let olharX = 0, olharY = 0, vagoX = 0, vagoY = 0, vagoT = 0;
  let altura = 0;
  let reage = -9;
  let pend = 0, pendV = 0, pendL = 0, pendLV = 0;
  const T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), T3 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
  const mola = (x: THREE.Vector3, v: THREE.Vector3, alvo: THREE.Vector3, k: number, c: number, dt: number) => {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      v.addScaledVector(T3.copy(alvo).sub(x), k * h).multiplyScalar(Math.exp(-c * h));
      x.addScaledVector(v, h);
    }
  };

  function soltarDaMao(v: Vestida) {
    const o = v.malha;
    o.updateWorldMatrix(true, false);
    v.casa.updateWorldMatrix(true, false);
    v.casa.attach(o);
    v.de.p.copy(o.position);
    v.de.q.copy(o.quaternion);
    v.de.e = o.scale.x;
    v.fase = "indo";
    v.t = 0;
  }

  function animarPeca(v: Vestida, dt: number) {
    const o = v.malha;
    const u = v.malha.material.u;
    if (v.fase === "mao") {
      v.t = Math.min(1, v.t + dt / 0.22);
      mundo(dedo, 0.55, T1);
      const e = 0.35 + 0.57 * passo(0, 1, v.t);
      Q1.setFromAxisAngle(T2.set(0, 0, 1), THREE.MathUtils.clamp(-(T1.x - v.m1.x) * 0.55, -0.35, 0.35));
      o.quaternion.slerp(Q1, 1 - Math.exp(-dt * 14));
      o.scale.setScalar(e);
      T2.copy(v.pega).multiplyScalar(e).applyQuaternion(o.quaternion);
      const alvo = T1.sub(T2);
      if (v.solta) o.position.copy(alvo);
      else o.position.lerp(alvo, 1 - Math.exp(-dt * 38));
      u.uCamada.value = 0.3;
    } else if (v.fase === "indo") {
      v.t = Math.min(1, v.t + dt / (calmo ? 0.01 : 0.44));
      const t = v.t;
      const k = 1 - Math.pow(1 - t, 3);
      repouso(v, T1);
      o.position.lerpVectors(v.de.p, T1, k);
      o.position.z += Math.sin(Math.PI * t) * 0.10 * (1 - t);
      o.quaternion.slerpQuaternions(v.de.q, Q2.identity(), k);
      o.scale.setScalar(v.de.e + (1 - v.de.e) * k + Math.sin(Math.PI * t) * 0.035);
      u.uCamada.value = camadaDe(v) + 0.26 * (1 - passo(0.35, 0.95, t));
      if (t > 0.86 && v.pousou < 0) {
        v.pousou = relogio;
        mascarar();
      }
      if (t >= 1) {
        v.fase = "vestida";
        o.position.copy(T1);
        o.quaternion.identity();
        o.scale.setScalar(1);
        reage = relogio;
        mascarar();
      }
    } else if (v.fase === "voltando") {
      v.t = Math.min(1, v.t + dt / (calmo ? 0.01 : 0.42));
      const k = v.t * v.t * (3 - 2 * v.t);
      const e = v.de.e + (0.3 - v.de.e) * k;
      o.scale.setScalar(e);
      o.quaternion.slerpQuaternions(v.de.q, Q2.identity(), k);
      T2.copy(v.pega).multiplyScalar(e);
      T1.copy(v.ate).sub(T2);
      o.position.lerpVectors(v.de.p, T1, k);
      o.position.y += Math.sin(Math.PI * v.t) * 0.12;
      u.uCamada.value = 0.3;
      if (v.t >= 1) {
        saindo.delete(v);
        jogarFora(v);
      }
    } else u.uCamada.value = camadaDe(v);

    // tecido atrasado em relação à mão: dois pesos, um perto da gola e outro na barra
    if (v.fase !== "vestida" || relogio - v.pousou < 1.6) {
      T1.copy(v.pega);
      o.updateWorldMatrix(true, false);
      o.localToWorld(T1);
      if (v.solta) {
        v.m1.copy(T1);
        v.m2.copy(T1);
        v.solta = false;
      }
      const duro = v.fase === "vestida" ? 3 : 1;
      mola(v.m1, v.v1, T1, 190 * duro, 13, dt);
      mola(v.m2, v.v2, v.m1, 90 * duro, 6.5, dt);
      const rigido = ["pes", "cabeca", "rosto"].includes(v.lugar) ? 0.12 : 1;
      const quanto = v.fase === "vestida" ? Math.exp(-(relogio - v.pousou) * 4) : 1;
      o.getWorldQuaternion(Q1).invert();
      const es = rigido * quanto * Math.min(1, 1 / o.scale.x);
      const lim = (w: THREE.Vector3, m: number) => {
        const l = w.length();
        if (l > m) w.multiplyScalar(m / l);
        return w;
      };
      u.uB1.value.copy(lim(T2.copy(v.m1).sub(T1).multiplyScalar(es * 0.75), 0.4).applyQuaternion(Q1));
      u.uB2.value.copy(lim(T2.copy(v.m2).sub(v.m1).multiplyScalar(es * 1.15), 0.55).applyQuaternion(Q1));
    } else {
      u.uB1.value.set(0, 0, 0);
      u.uB2.value.set(0, 0, 0);
    }
    const tp = v.pousou > 0 ? relogio - v.pousou : 9;
    const mole = ["pes", "cabeca", "rosto"].includes(v.lugar) ? 0 : 1;
    u.uOnda.value.set(relogio, calmo || tp > 2 ? 0 : mole * 0.03 * Math.exp(-5.2 * tp) * Math.cos(9.5 * tp), calmo || tp > 2 ? 0 : mole * 0.05 * Math.exp(-4.4 * tp) * Math.sin(12 * tp), 0);
    if (v.alvo) {
      let resta = 0;
      for (const k of Object.keys(v.alvo) as (keyof typeof v.alvo)[]) {
        const c = u[k].value;
        c.lerp(v.alvo[k], calmo ? 1 : 1 - Math.exp(-dt * 11));
        resta = Math.max(resta, Math.abs(c.r - v.alvo[k].r) + Math.abs(c.g - v.alvo[k].g) + Math.abs(c.b - v.alvo[k].b));
      }
      if (resta < 0.004) v.alvo = null;
    }
  }

  function animar(dt: number) {
    relogio += dt;
    // giro da pessoa
    const g0 = giro;
    if (calmo) giro = giroAlvo;
    else {
      giroV += (giroAlvo - giro) * (puxando ? 420 : 46) * dt;
      giroV *= Math.exp(-(puxando ? 34 : 9.5) * dt);
      giro += giroV * dt;
    }
    raiz.rotation.y = giro;
    const w = (giro - g0) / Math.max(dt, 1e-3);
    if (!calmo) {
      const n = Math.max(1, Math.ceil(dt / 0.008));
      for (let i = 0; i < n; i++) {
        atrasoV += (giro - atraso) * 130 * (dt / n);
        atrasoV *= Math.exp(-8 * (dt / n));
        atraso += atrasoV * (dt / n);
      }
      vivo.uGiro.value.set(THREE.MathUtils.clamp((atraso - giro) * 0.55, -0.42, 0.42), THREE.MathUtils.clamp(w * 0.35, -1.6, 1.6));
      vivo.uResp.value = 0.0042 * Math.sin(relogio * 1.35) + 0.0042;
      const re = relogio - reage;
      vivo.uPende.value = Math.sin(relogio * 0.52) * 0.007 + (re < 1.6 ? Math.sin(re * 5) * Math.exp(-re * 2.6) * 0.014 : 0);
    }
    // altura da sola
    const sola = vestidas.get("pes");
    const alt = sola && sola.fase === "vestida" ? (sola.arq.cab.alt ?? 0) : 0;
    altura += (alt - altura) * (calmo ? 1 : 1 - Math.exp(-dt * 16));
    raiz.position.y = altura;

    // olhar e cabeça
    let tx = 0, ty = 0;
    if (gente) {
      const olho = gente.arq.cab.olhos![0].c;
      const seguindo = levada || relogio - dedoVivo < 2.2;
      if (seguindo) {
        mundo(dedo, 1.5, T1);
        tx = Math.atan2(T1.x, 1.5) - normaliza(giro);
        ty = Math.atan2(T1.y - olho[1], 1.9);
      } else if (relogio - reage < 1.3) {
        ty = -0.42;
      } else {
        if (relogio > vagoT) {
          vagoT = relogio + 1.6 + Math.random() * 2.8;
          vagoX = (Math.random() - 0.5) * 0.5;
          vagoY = (Math.random() - 0.45) * 0.22;
        }
        tx = vagoX - (Math.abs(normaliza(giro)) < 1.2 ? normaliza(giro) * 0.6 : 0);
        ty = vagoY;
      }
      if (calmo) tx = ty = 0;
      if (Math.abs(tx) > 1.7) tx = 0;
      tx = THREE.MathUtils.clamp(tx, -0.75, 0.75);
      ty = THREE.MathUtils.clamp(ty, -0.5, 0.35);
      const k = 1 - Math.exp(-dt * 5);
      olharX += (tx - olharX) * k;
      olharY += (ty - olharY) * k;
      const cy = olharX * 0.52;
      const cp = -olharY * 0.42;
      vivo.uCab.value.x = cy;
      vivo.uCab.value.y = cp;
      cabeca.rotation.set(cp, cy, 0);
      const alturaCab = Math.pow(Math.min(1.3, vivo.uPivo.value.y / 1.5), 1.5);
      cabeca.position.set(vivo.uPende.value * alturaCab, vivo.uPivo.value.y + vivo.uResp.value * 0.4, vivo.uPivo.value.z);
      for (const b of gente.olhos) b.rotation.set(THREE.MathUtils.clamp(-(ty - olharY * 0.42) * 0.8, -0.28, 0.3), THREE.MathUtils.clamp((tx - cy) * 0.9, -0.42, 0.42), 0);
      piscada -= dt;
      const f = calmo ? 0 : piscada < 0.16 ? Math.sin((1 - Math.max(0, piscada) / 0.16) * Math.PI) : 0;
      if (piscada < 0) piscada = 1.8 + Math.random() * 3.4;
      for (const l of gente.palpebras) {
        l.rotation.x = palpebra - olharY * 0.35 + f * (1.05 - palpebra);
      }
    }

    // bolsa: pêndulo
    if (!calmo) {
      const n = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        pendV += (-pend * 42 - pendV * 1.7 - w * 0.0 + Math.abs(w) * 1.6) * h;
        pend += pendV * h;
        pendLV += (-pendL * 42 - pendLV * 1.9 + (atraso - giro) * 26) * h;
        pendL += pendLV * h;
      }
      mao.rotation.set(THREE.MathUtils.clamp(pendL, -0.5, 0.5), 0, THREE.MathUtils.clamp(-pend * 0.6, -0.6, 0.2));
    }
    for (const v of vestidas.values()) animarPeca(v, dt);
    for (const v of saindo) animarPeca(v, dt);
    if (levada) animarPeca(levada, dt);
    const us = (sinal.material as THREE.ShaderMaterial).uniforms;
    const querem = levada ? (sobreCorpo ? 1 : 0.5) : 0;
    us.uF.value += (querem - us.uF.value) * (1 - Math.exp(-dt * 12));
    us.uT.value = calmo ? 0 : relogio;
    sinal.visible = us.uF.value > 0.02 && !!sinal.geometry.index;
    if (!calmo) acender(1 - Math.exp(-dt * 3.2));
    if (cortina < 1) cortina = Math.min(1, cortina + dt / 0.6);
  }
  let cortina = 1;
  let sobreCorpo = false;
  const normaliza = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------- laço
  let ligado = true;
  let quadroId = 0;
  let antes = 0;
  let lentos = 0;
  let contados = 0;
  function laco(t: number) {
    quadroId = requestAnimationFrame(laco);
    const dt = Math.min(0.05, Math.max(0.001, (t - antes) / 1000));
    const vao = t - antes;
    antes = t;
    animar(dt);
    if (!calmo || sujo || levada || saindo.size || [...vestidas.values()].some((v) => v.fase !== "vestida" || v.alvo)) {
      r.render(cena, cam);
      sujo = false;
    }
    // aparelho lento: baixa a nitidez antes de perder fluidez
    if (vao < 200) {
      contados++;
      if (vao > 24) lentos++;
      if (contados >= 90) {
        if (lentos > 40 && dpr > 1) {
          dpr = Math.max(1, dpr - 0.35);
          r.setPixelRatio(dpr);
          medir();
        }
        contados = lentos = 0;
      }
    }
  }
  const ligar = () => {
    const quer = ligado && !document.hidden;
    if (quer && !quadroId) {
      antes = performance.now();
      quadroId = requestAnimationFrame(laco);
    } else if (!quer && quadroId) {
      cancelAnimationFrame(quadroId);
      quadroId = 0;
    }
  };

  // ---------- look
  function mandarVolta(v: Vestida, para: Px | null) {
    const o = v.malha;
    o.updateWorldMatrix(true, false);
    cena.attach(o);
    v.de.p.copy(o.position);
    v.de.q.copy(o.quaternion);
    v.de.e = o.scale.x;
    mundo(para ?? { x: quadro.cx - quadro.s * 1.1, y: quadro.by - quadro.s * 1.1 }, 0.5, v.ate);
    v.fase = "voltando";
    v.t = 0;
    v.pousou = -9;
    saindo.add(v);
  }
  async function arrumar(look: Look, casaDe: (id: string) => Px | null) {
    desejo = look;
    const q = quem;
    for (const [lugar, v] of [...vestidas]) {
      if (look[lugar]?.id !== v.id) {
        vestidas.delete(lugar);
        mandarVolta(v, casaDe(v.id));
        mascarar();
      }
    }
    await Promise.all(
      (Object.entries(look) as [Lugar, Item][]).map(async ([lugar, item], i) => {
        const ja = vestidas.get(lugar);
        if (ja) return pintar(ja, item.cor);
        let v: Vestida;
        if (levada && levada.id === item.id) {
          v = levada;
          levada = null;
        } else {
          const arq = await buscar(item.id, q);
          if (!i || !calmo) await new Promise((ok) => setTimeout(ok, i * 40));
          if (!op.vivo() || quem !== q || desejo[lugar]?.id !== item.id || vestidas.has(lugar)) return;
          v = costurar(item.id, desejo[lugar]!.cor, arq);
          mundo(casaDe(item.id) ?? { x: quadro.cx, y: quadro.by - quadro.s * 2 }, 0.55, T1);
          v.malha.scale.setScalar(0.4);
          v.malha.position.copy(T1).sub(T2.copy(v.pega).multiplyScalar(0.4));
          cena.add(v.malha);
        }
        if (v.lugar === "mao") mao.position.fromArray(v.arq.cab.mao!);
        soltarDaMao(v);
        v.pousou = -9;
        vestidas.set(lugar, v);
        if (calmo) for (let k = 0; k < 3; k++) animarPeca(v, 0.02);
        sujo = true;
      }),
    );
  }
  function pintar(v: Vestida, cor: string) {
    if (v.cor === cor) return;
    v.cor = cor;
    const p = peca(v.id);
    const c = corDe(p, cor);
    prepararEstampa(v.malha.material, c, leve);
    v.alvo = tintas(p, c);
    sujo = true;
  }

  let quem = op.pessoa;
  async function vestirInicial(q: Pessoa) {
    const itens = Object.entries(desejo) as [Lugar, Item][];
    const [arqG, ...arqs] = await Promise.all([buscar("corpo", q), ...itens.map(([, it]) => buscar(it.id, q))]);
    if (!op.vivo() || quem !== q) return false;
    for (const v of vestidas.values()) jogarFora(v);
    vestidas.clear();
    montarGente(q, arqG);
    itens.forEach(([lugar, it], i) => {
      if (desejo[lugar]?.id !== it.id) return;
      const v = costurar(it.id, desejo[lugar]!.cor, arqs[i]);
      if (v.lugar === "mao") mao.position.fromArray(v.arq.cab.mao!);
      v.casa.add(v.malha);
      repouso(v, v.malha.position);
      v.fase = "vestida";
      v.solta = false;
      vestidas.set(lugar, v);
    });
    mascarar();
    return true;
  }

  medir();
  luz("manha", true);
  if (!(await vestirInicial(quem))) {
    r.dispose();
    return null;
  }
  altura = vestidas.get("pes")?.arq.cab.alt ?? 0;
  corpo.add(sinal);
  // o espelho desenha fora da tela e pede outra versão dos mesmos materiais: prepara as duas sem travar a página
  if (vidro) {
    r.setRenderTarget(vidro.getRenderTarget());
    const reflexo = r.compileAsync(cena, cam);
    r.setRenderTarget(null);
    await reflexo;
  }
  await r.compileAsync(cena, cam);
  if (!op.vivo()) {
    r.dispose();
    return null;
  }
  animar(0.016);
  r.render(cena, cam);
  cx.appendChild(tela);
  op.aoPronto();

  const ro = new ResizeObserver(() => {
    medir();
    r.render(cena, cam);
  });
  ro.observe(cx);
  document.addEventListener("visibilitychange", ligar);
  ligar();

  let proxPessoa = 0;
  return {
    arrumar,
    luz,
    /** Troca de pessoa no meio de uma volta rápida. */
    async pessoa(q: Pessoa) {
      if (q === quem) return;
      quem = q;
      const eu = ++proxPessoa;
      const itens = Object.values(desejo) as Item[];
      await Promise.all([buscar("corpo", q), ...itens.map((i) => buscar(i.id, q))]);
      if (!op.vivo() || eu !== proxPessoa) return;
      if (!calmo) {
        giroAlvo = Math.round(giro / (Math.PI * 2)) * Math.PI * 2 + Math.PI * 2;
        await new Promise((ok) => setTimeout(ok, 190));
      }
      if (!op.vivo() || eu !== proxPessoa) return;
      await vestirInicial(q);
      reage = relogio;
      sujo = true;
    },
    /** Tira a peça da arara e prende no ponteiro. */
    async pegar(id: string, cor: string, p: Px) {
      dedo.x = p.x;
      dedo.y = p.y;
      const q = quem;
      const arq = await buscar(id, q);
      return () => {
        if (quem !== q || levada) return false;
        const v = costurar(id, cor, arq);
        cena.add(v.malha);
        v.fase = "mao";
        v.malha.scale.setScalar(0.35);
        levada = v;
        sinal.geometry = v.malha.geometry;
        const alvo = v.casa === cabeca ? cabeca : v.casa === mao ? mao : corpo;
        if (v.lugar === "mao") mao.position.fromArray(v.arq.cab.mao!);
        alvo.add(sinal);
        repouso(v, sinal.position);
        animarPeca(v, 0.001);
        return true;
      };
    },
    mover(p: Px, sobre: boolean) {
      dedo.x = p.x;
      dedo.y = p.y;
      dedoVivo = relogio;
      sobreCorpo = sobre;
    },
    /** Solta fora do corpo: a peça volta para a arara. */
    devolver(para: Px | null) {
      if (!levada) return;
      const v = levada;
      levada = null;
      mandarVolta(v, para);
    },
    olhar(p: Px) {
      if (levada) return;
      dedo.x = p.x;
      dedo.y = p.y;
      dedoVivo = relogio;
    },
    girar(d: number) {
      puxando = true;
      giroAlvo += d;
      sujo = true;
    },
    soltarGiro(v = 0) {
      puxando = false;
      giroAlvo += v;
    },
    virar(para: "frente" | "costas" | "volta") {
      const volta = Math.PI * 2;
      const b = Math.round(giroAlvo / volta) * volta;
      if (para === "volta") giroAlvo = b + volta;
      else giroAlvo = para === "costas" ? b + Math.PI : b;
      sujo = true;
    },
    /** Verdadeiro quando a pessoa está de costas. */
    deCostas: () => Math.cos(giroAlvo) < 0,
    /** Qual peça está sob o ponto. */
    qual(p: Px): string | null {
      const ray = new THREE.Raycaster();
      const nx = (p.x / L) * 2 - 1;
      const ny = 1 - (p.y / A) * 2;
      ray.ray.origin.setFromMatrixPosition(cam.matrixWorld);
      ray.ray.direction.set(nx, ny, 0.5).applyMatrix4(cam.projectionMatrixInverse).sub(new THREE.Vector3()).normalize();
      const ms = [...vestidas.values()].filter((v) => v.fase === "vestida");
      const achou = ray.intersectObjects(ms.map((v) => v.malha), false)[0];
      return achou ? (ms.find((v) => v.malha === achou.object)?.id ?? null) : null;
    },
    adiantar: (ids: string[]) => ids.forEach((id) => void buscar(id, quem).catch(() => {})),
    medir,
    ativo(v: boolean) {
      ligado = v;
      ligar();
    },
    /** Usado para gerar as miniaturas e a imagem de abertura. */
    foto: { cena, cam, r, vestidas, raiz, corpo, chao, contato, vidro: () => vidro, gente: () => gente, passo: (dt: number) => animar(dt), desenhar: () => r.render(cena, cam), parar: () => { ligado = false; ligar(); } },
    destruir() {
      ligado = false;
      cancelAnimationFrame(quadroId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", ligar);
      for (const v of [...vestidas.values(), ...saindo]) jogarFora(v);
      if (levada) jogarFora(levada);
      desmontarGente();
      esquecer();
      env.dispose();
      vidro?.dispose();
      sol.shadow.map?.dispose();
      r.dispose();
      tela.remove();
    },
  };
}
export type Palco = NonNullable<Awaited<ReturnType<typeof criarPalco>>>;
