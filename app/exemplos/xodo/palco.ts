/**
 * Lata em 3D da Xodó. O three.js só é baixado depois que a página já está pronta.
 * O rótulo é desenhado em canvas; a troca de sabor sobe pela lata como um copo enchendo.
 */
import {
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SplineCurve,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { SABORES, type Fruta, type Sabor } from "./dados";

export type Palco = {
  /** posição entre os sabores: 0 = caju, 1 = jabuticaba, 2 = maracujá */
  ir: (t: number) => void;
  ativo: (sim: boolean) => void;
  destruir: () => void;
};

/* ─── desenho do rótulo ─── */
function tela(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function frutaPlana(g: CanvasRenderingContext2D, tipo: Fruta, x: number, y: number, r: number, traco: string) {
  g.save();
  g.translate(x, y);
  g.scale(r / 100, r / 100);
  g.lineWidth = 7;
  g.lineJoin = "round";
  g.strokeStyle = traco;
  const forma = (cor: string, d: string) => {
    const p = new Path2D(d);
    g.fillStyle = cor;
    g.fill(p);
    g.stroke(p);
  };
  if (tipo === "caju") {
    forma("#3f9b3a", "M-6-92q-60-52-104-16q44 44 104 16z");
    forma("#ffb01f", "M-46-84q46-22 92 0q34 62 22 118q-10 46-68 46t-68-46q-12-56 22-118z");
    g.fillStyle = "#ff6b2b";
    g.fill(new Path2D("M-44-78q22-10 40-10q-36 60-22 152q-38-6-44-34q-10-52 26-108z"));
    forma("#8c8f5a", "M-34 78q30-14 58 4q30 24 6 52q-20 20-34 2q-8-14-24-14q-26-6-6-44z");
  } else if (tipo === "jabuticaba") {
    for (const [a, b, k] of [[-58, 26, 62], [60, 34, 58], [4, -46, 70]]) {
      g.beginPath();
      g.arc(a, b, k, 0, 7);
      g.fillStyle = "#1d0630";
      g.fill();
      g.stroke();
      g.beginPath();
      g.ellipse(a - k * 0.36, b - k * 0.4, k * 0.24, k * 0.13, -0.7, 0, 7);
      g.fillStyle = "#f3d9ff";
      g.fill();
    }
    forma("#5cc26a", "M10-112q30-56 96-40q-26 56-96 40z");
  } else {
    g.beginPath();
    g.arc(0, 0, 104, 0, 7);
    g.fillStyle = "#f59b12";
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 84, 0, 7);
    g.fillStyle = "#fff3c4";
    g.fill();
    g.beginPath();
    g.arc(0, 0, 70, 0, 7);
    g.fillStyle = "#ffb31a";
    g.fill();
    g.fillStyle = "#1c1206";
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4;
      const d = 10 + Math.sqrt(i / 19) * 52;
      g.beginPath();
      g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 9.5, 5.5, a, 0, 7);
      g.fill();
    }
  }
  g.restore();
}

function rotulo(s: Sabor, w: number, fonte: string) {
  const h = Math.round(w * 0.62);
  const { c, g } = tela(w, h);
  const [base, faixa, claro] = s.rotulo;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const meia = w / 2;
  for (let lado = 0; lado < 2; lado++) {
    g.save();
    g.translate(lado * meia, 0);
    g.beginPath();
    g.rect(0, 0, meia, h);
    g.clip();
    const cx = meia / 2;
    // raios atrás da fruta
    g.fillStyle = faixa;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, h * 0.6);
      g.arc(cx, h * 0.6, h * 0.36, a, a + Math.PI / 16);
      g.fill();
    }
    g.beginPath();
    g.arc(cx, h * 0.6, h * 0.215, 0, 7);
    g.fillStyle = claro;
    g.fill();
    frutaPlana(g, s.id, cx, h * 0.6, h * 0.14, base);
    // rodapé liso para o nome do sabor
    g.fillStyle = base;
    g.fillRect(0, h * 0.835, meia, h);
    // marca
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.save();
    g.translate(cx, h * 0.29);
    g.rotate(-0.1);
    g.font = `${h * 0.215}px ${fonte}`;
    g.lineJoin = "round";
    g.lineWidth = h * 0.05;
    g.strokeStyle = base;
    g.strokeText("Xodó", 0, 0);
    g.fillStyle = claro;
    g.fillText("Xodó", 0, 0);
    g.restore();
    g.fillStyle = claro;
    g.font = `700 ${h * 0.042}px system-ui, sans-serif`;
    g.fillText("REFRIGERANTE DE", cx, h * 0.885);
    g.font = `${h * 0.07}px ${fonte}`;
    g.fillText(s.nome, cx, h * 0.96);
    g.restore();
  }
  // costura entre as duas faces
  g.fillStyle = faixa;
  for (const x of [0, meia]) g.fillRect(x - w * 0.006, 0, w * 0.012, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = RepeatWrapping;
  return t;
}

function gotas(w: number) {
  const h = Math.round(w * 0.62);
  const { c, g } = tela(w, h);
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  let semente = 7;
  const az = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 620; i++) {
    const r = w * (0.0012 + az() ** 4 * 0.0075);
    const x = az() * w;
    const y = az() * h;
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, "#fff");
    d.addColorStop(0.72, "#aaa");
    d.addColorStop(1, "#0000");
    g.fillStyle = d;
    g.beginPath();
    g.ellipse(x, y, r, r * (1 + az() * 0.5), 0, 0, 7);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  return t;
}

/* ─── frutas ─── */
type Peca = [BufferGeometry, Material];

function pintar(geo: BufferGeometry, cor: (y: number) => Color) {
  const p = geo.attributes.position;
  const v: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const c = cor(p.getY(i));
    v.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new Float32BufferAttribute(v, 3));
  return geo;
}

function polpa(tipo: Fruta) {
  const { c, g } = tela(256, 256);
  const disco = (r: number, cor: string) => {
    g.beginPath();
    g.arc(128, 128, r, 0, 7);
    g.fillStyle = cor;
    g.fill();
  };
  if (tipo === "maracuja") {
    disco(128, "#f2a21a");
    disco(118, "#fff2c9");
    disco(100, "#ff9f0a");
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4;
      const d = 8 + Math.sqrt(i / 34) * 80;
      const x = 128 + Math.cos(a) * d;
      const y = 128 + Math.sin(a) * d;
      g.beginPath();
      g.ellipse(x, y, 15, 11, a, 0, 7);
      g.fillStyle = "#ffc23a";
      g.fill();
      g.beginPath();
      g.ellipse(x, y, 8, 5, a, 0, 7);
      g.fillStyle = "#22140a";
      g.fill();
    }
  } else {
    disco(128, "#4a0e52");
    disco(112, "#c987c0");
    disco(98, "#fbeff5");
    for (const [x, y] of [[108, 112], [150, 142]]) {
      g.beginPath();
      g.ellipse(x, y, 22, 15, 0.6, 0, 7);
      g.fillStyle = "#c9a07a";
      g.fill();
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function fazerFrutas() {
  const casca = (cor: string, r = 0.35) => new MeshPhysicalMaterial({ color: cor, roughness: r, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const folhaGeo = new SphereGeometry(0.5, 14, 10);
  const pf = folhaGeo.attributes.position;
  for (let i = 0; i < pf.count; i++) {
    const x = pf.getX(i) * 2;
    pf.setXYZ(i, x * 0.62, pf.getY(i) * 0.06 - x * x * 0.12, pf.getZ(i) * 0.62 * (1 - Math.abs(x) * 0.35));
  }
  folhaGeo.computeVertexNormals();
  const folhaMat = casca("#2f8f35", 0.5);

  // caju
  const perfil = [0, 0.3, 0.44, 0.52, 0.56, 0.55, 0.49, 0.4, 0.33, 0.24, 0].map((r, i) => new Vector2(r, i === 0 ? -0.72 : i === 10 ? 0.78 : -0.72 + (i / 10) * 1.48 - (i === 1 ? 0.06 : 0)));
  const amarelo = new Color("#ffb514");
  const vermelho = new Color("#ef2f14");
  const cajuGeo = pintar(new LatheGeometry(new SplineCurve(perfil).getPoints(44).map((q) => new Vector2(Math.max(0, q.x), q.y)), 44), (y) => amarelo.clone().lerp(vermelho, Math.min(1, Math.max(0, y * 0.75 + 0.45))));
  const cajuMat = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const castGeo = new SphereGeometry(0.34, 22, 16);
  const pc = castGeo.attributes.position;
  for (let i = 0; i < pc.count; i++) {
    const x = pc.getX(i) * 1.25;
    pc.setXYZ(i, x, pc.getY(i) * 0.8 - x * x * 0.9, pc.getZ(i) * 0.7);
  }
  castGeo.computeVertexNormals();
  const castMat = casca("#7d7a4c", 0.55);

  // jabuticaba e maracujá
  const bola = new SphereGeometry(0.5, 32, 22);
  const metade = new SphereGeometry(0.5, 32, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const disco = new CircleGeometry(0.5, 36).rotateX(-Math.PI / 2) as BufferGeometry;
  const roxo = casca("#1f0530", 0.18);
  const amar = casca("#f7b21b", 0.38);
  const coroa = new ConeGeometry(0.035, 0.1, 5);
  const coroaMat = casca("#5b3a2a", 0.8);
  const cortes = {
    jabuticaba: new MeshPhysicalMaterial({ map: polpa("jabuticaba"), roughness: 0.25, clearcoat: 0.8 }),
    maracuja: new MeshPhysicalMaterial({ map: polpa("maracuja"), roughness: 0.22, clearcoat: 0.9 }),
  };

  const juntar = (g: Group, [geo, mat]: Peca, x = 0, y = 0, z = 0) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  return (tipo: Fruta, cortada: boolean) => {
    const g = new Group();
    if (tipo === "caju") {
      juntar(g, [cajuGeo, cajuMat]);
      juntar(g, [castGeo, castMat], 0, -0.86, 0);
      const f = juntar(g, [folhaGeo, folhaMat], 0.5, 0.84, 0);
      f.rotation.z = 0.25;
    } else if (cortada) {
      juntar(g, [metade, tipo === "jabuticaba" ? roxo : amar]);
      juntar(g, [disco, cortes[tipo]]);
    } else {
      juntar(g, [bola, tipo === "jabuticaba" ? roxo : amar]);
      if (tipo === "jabuticaba")
        for (let i = 0; i < 5; i++) juntar(g, [coroa, coroaMat], Math.cos(i * 1.26) * 0.07, 0.51, Math.sin(i * 1.26) * 0.07);
      else {
        const f = juntar(g, [folhaGeo, folhaMat], 0.42, 0.5, 0);
        f.rotation.z = 0.2;
      }
    }
    return g;
  };
}

/** onde cada fruta fica: x, y, z, tamanho, cortada */
const LUGARES: [number, number, number, number, boolean][] = [
  [-2.55, 1.35, -0.6, 1, false],
  [2.5, 0.95, -0.2, 1.12, true],
  [-1.6, -2.15, 1.1, 0.9, true],
  [2.05, -1.6, 0.9, 0.9, false],
  [-4.5, 0.55, -2.4, 1, false],
  [4.4, 1.9, -2.6, 1, false],
  [4.5, 0.25, -2.2, 0.85, true],
];

/** devolve a vez ao navegador, para a página responder ao toque enquanto a cena é montada */
const pausa = () => new Promise<void>((r) => setTimeout(r, 0));

/** Monta a cena em pedaços curtos. Devolve null se a página foi fechada no meio. */
export async function criarPalco(
  caixa: HTMLElement,
  op: { leve: boolean; calmo: boolean; fonte: string; vivo: () => boolean; aoPronto: () => void },
): Promise<Palco | null> {
  const { leve, calmo } = op;
  const render = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: leve ? "low-power" : "high-performance" });
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, leve ? 1.5 : 1.75));
  render.toneMapping = NeutralToneMapping;
  render.toneMappingExposure = 0.92;
  const el = render.domElement;
  el.setAttribute("aria-hidden", "true");
  caixa.append(el);

  await pausa();
  const cena = new Scene();
  const pmrem = new PMREMGenerator(render);
  const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.03, 0.1, 100, { size: leve ? 128 : 256 }).texture;
  pmrem.dispose();
  await pausa();
  cena.environment = ambiente;
  cena.environmentIntensity = 0.7;
  const sol = new DirectionalLight("#ffffff", 1.5);
  sol.position.set(-3.5, 5, 6);
  cena.add(sol);
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);

  /* lata */
  const w = leve ? 1024 : 2048;
  const rotulos: CanvasTexture[] = [];
  for (const s of SABORES) {
    await pausa();
    const r = rotulo(s, w, op.fonte);
    rotulos.push(r);
    await pausa();
    render.initTexture(r);
  }
  await pausa();
  const relevo = gotas(w);
  await pausa();
  render.initTexture(relevo);
  const cores = SABORES.map((s) => new Color(s.rotulo[0]));
  const uni = { uA: { value: rotulos[0] }, uB: { value: rotulos[1] }, uT: { value: 0 }, uTempo: { value: 0 } };
  const corpoMat = new MeshPhysicalMaterial({
    map: rotulos[0],
    metalness: 0.32,
    roughness: 0.3,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    bumpMap: relevo,
    bumpScale: 1.6,
  });
  corpoMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.fragmentShader = `uniform sampler2D uA; uniform sampler2D uB; uniform float uT; uniform float uTempo;\n${sh.fragmentShader.replace(
      "#include <map_fragment>",
      `float onda = 0.022 * sin(vMapUv.x * 37.7 + uTempo * 3.0) + 0.012 * sin(vMapUv.x * 75.4 - uTempo * 4.0);
       float nivel = smoothstep(-0.004, 0.004, uT * 1.12 - 0.06 + onda - vMapUv.y);
       diffuseColor *= mix(texture2D(uA, vMapUv), texture2D(uB, vMapUv), nivel);`,
    )}`;
  };
  const lata = new Group();
  const ALT = 3.9;
  const corpo = new Mesh(new CylinderGeometry(1, 1, ALT, 72, 1, true), corpoMat);
  corpo.rotation.y = Math.PI / 2; // meio da primeira face virado para a câmera
  lata.add(corpo);
  const topoMat = new MeshPhysicalMaterial({ color: cores[0], metalness: 0.32, roughness: 0.3, clearcoat: 0.5 });
  const baseMat = topoMat.clone();
  const aluminio = new MeshStandardMaterial({ color: "#dfe3e8", metalness: 1, roughness: 0.24 });
  const v = (a: number[][]) => a.map(([x, y]) => new Vector2(x, y));
  const y0 = ALT / 2;
  lata.add(new Mesh(new LatheGeometry(v([[1, y0], [0.99, y0 + 0.08], [0.93, y0 + 0.2], [0.85, y0 + 0.31], [0.83, y0 + 0.35]]), 64), topoMat));
  lata.add(new Mesh(new LatheGeometry(v([[0.83, y0 + 0.35], [0.86, y0 + 0.37], [0.87, y0 + 0.41], [0.84, y0 + 0.44], [0.8, y0 + 0.43], [0.78, y0 + 0.36], [0.74, y0 + 0.33], [0.7, y0 + 0.36], [0, y0 + 0.36]]), 64), aluminio));
  lata.add(new Mesh(new LatheGeometry(v([[0.76, -y0 - 0.26], [0.84, -y0 - 0.22], [0.95, -y0 - 0.1], [1, -y0]]), 64), baseMat));
  lata.add(new Mesh(new LatheGeometry(v([[0, -y0 - 0.14], [0.62, -y0 - 0.2], [0.72, -y0 - 0.3], [0.77, -y0 - 0.26]]), 64), aluminio));
  const anel = new Mesh(new TorusGeometry(0.17, 0.045, 10, 28), aluminio);
  anel.rotation.x = Math.PI / 2;
  anel.position.set(0, y0 + 0.41, 0.24);
  const haste = new Mesh(new CylinderGeometry(0.13, 0.13, 0.05, 20), aluminio);
  haste.position.set(0, y0 + 0.4, 0);
  lata.add(anel, haste);
  cena.add(lata);

  /* frutas */
  await pausa();
  const fazer = fazerFrutas();
  const grupos = SABORES.map((s, k) => {
    const g = new Group();
    LUGARES.slice(0, leve ? 5 : 7).forEach(([x, y, z, tam, corte], i) => {
      const f = fazer(s.id, corte);
      f.position.set(x, y, z);
      f.scale.setScalar(tam * (s.id === "jabuticaba" ? 0.86 : s.id === "caju" ? 0.78 : 1));
      f.rotation.set(corte && s.id !== "caju" ? 1.05 : 0.25, i * 1.7 + k, (i % 2 ? -1 : 1) * 0.45);
      f.userData = { x, y, z, i, rx: f.rotation.x, rz: f.rotation.z };
      g.add(f);
    });
    cena.add(g);
    return g;
  });

  await pausa();
  if (!op.vivo()) {
    ambiente.dispose();
    relevo.dispose();
    rotulos.forEach((r) => r.dispose());
    render.dispose();
    el.remove();
    return null;
  }

  let t = 0;
  let quadro = 0;
  let ligado = true;
  let estreito = false;
  let giro = 0;
  let vel = 0;
  let pegando = false;
  let ux = 0;
  let mx = 0;
  let my = 0;
  let sx = 0;
  let sy = 0;
  let antes = performance.now();

  const medir = () => {
    const W = caixa.clientWidth;
    const H = caixa.clientHeight;
    if (!W || !H) return;
    render.setSize(W, H, false);
    camera.aspect = W / H;
    estreito = camera.aspect < 0.85;
    const curto = estreito && H < 640;
    camera.position.set(0, 0, curto ? 17 : estreito ? 14.4 : 11.6);
    camera.setViewOffset(W, H, 0, estreito ? H * (curto ? 0.11 : 0.085) : 0, W, H);
    camera.updateProjectionMatrix();
    pedir();
  };

  const desenhar = (agora: number) => {
    quadro = 0;
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    const seg = calmo ? 0 : agora / 1000;
    const a = Math.min(SABORES.length - 2, Math.floor(t));
    const f = t - a;
    uni.uA.value = rotulos[a];
    uni.uB.value = rotulos[a + 1];
    uni.uT.value = f;
    uni.uTempo.value = seg;
    baseMat.color.copy(cores[f > 0.05 ? a + 1 : a]);
    topoMat.color.copy(cores[f > 0.97 ? a + 1 : a]);
    if (!pegando) {
      giro += vel * dt;
      vel *= Math.exp(-2.6 * dt);
      const alvo = Math.round(giro / Math.PI) * Math.PI;
      if (Math.abs(vel) < 0.6) giro += (alvo - giro) * (1 - Math.exp(-3.5 * dt));
    }
    sx += (mx - sx) * (1 - Math.exp(-5 * dt));
    sy += (my - sy) * (1 - Math.exp(-5 * dt));
    const salto = Math.sin(Math.min(1, Math.max(0, f)) * Math.PI);
    lata.rotation.set(0.1 + sy * 0.12, giro + t * Math.PI * 2 + sx * 0.3 + Math.sin(seg * 0.7) * 0.12, -0.13 + salto * 0.16);
    lata.position.y = Math.sin(seg * 1.1) * 0.06 - 0.02;
    lata.scale.setScalar((estreito ? 0.9 : 0.93) * (1 + salto * 0.05));
    const fx = estreito ? 0.62 : Math.min(1.12, Math.max(0.82, camera.aspect * 0.66));
    grupos.forEach((g, k) => {
      const d = k - t;
      g.visible = Math.abs(d) < 0.98;
      if (!g.visible) return;
      for (const o of g.children) {
        const u = o.userData;
        const fase = u.i * 1.9 + k;
        o.position.set(u.x * fx + sx * (0.12 + u.z * 0.09), (estreito ? Math.max(-1.25, u.y) + 0.2 : u.y) - d * (7 + u.i * 0.8) + Math.sin(seg * 0.9 + fase) * 0.13, u.z);
        o.rotation.x = u.rx + Math.sin(seg * 0.5 + fase) * 0.16;
        o.rotation.y = fase + seg * 0.16 + d * 2;
        o.rotation.z = u.rz + Math.cos(seg * 0.6 + fase) * 0.1;
      }
    });
    render.render(cena, camera);
    if (ligado && (!calmo || Math.abs(vel) > 0.01)) pedir();
  };
  function pedir() {
    if (compilado && !quadro && ligado && !document.hidden) quadro = requestAnimationFrame(desenhar);
  }

  const descer = (e: PointerEvent) => {
    if (e.button !== 0) return;
    pegando = true;
    ux = e.clientX;
    vel = 0;
    caixa.setPointerCapture(e.pointerId);
  };
  const mover = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !calmo) {
      const r = caixa.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      my = ((e.clientY - r.top) / r.height) * 2 - 1;
    }
    if (!pegando) return;
    const dx = (e.clientX - ux) * 0.011;
    ux = e.clientX;
    giro += dx;
    vel = vel * 0.6 + dx * 60 * 0.4;
    pedir();
  };
  const soltar = () => {
    pegando = false;
    pedir();
  };
  caixa.addEventListener("pointerdown", descer);
  caixa.addEventListener("pointermove", mover);
  caixa.addEventListener("pointerup", soltar);
  caixa.addEventListener("pointercancel", soltar);
  document.addEventListener("visibilitychange", pedir);
  const obs = new ResizeObserver(medir);
  obs.observe(caixa);
  let compilado = false;
  medir();
  render.compileAsync(cena, camera).then(() => {
    compilado = true;
    pedir();
    requestAnimationFrame(() => requestAnimationFrame(op.aoPronto));
  });

  return {
    ir(n) {
      t = Math.min(SABORES.length - 1, Math.max(0, n));
      pedir();
    },
    ativo(sim) {
      ligado = sim;
      antes = performance.now();
      if (sim) pedir();
    },
    destruir() {
      ligado = false;
      cancelAnimationFrame(quadro);
      obs.disconnect();
      document.removeEventListener("visibilitychange", pedir);
      caixa.removeEventListener("pointerdown", descer);
      caixa.removeEventListener("pointermove", mover);
      caixa.removeEventListener("pointerup", soltar);
      caixa.removeEventListener("pointercancel", soltar);
      cena.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        const mat = m.material as MeshPhysicalMaterial;
        mat.map?.dispose();
        mat.bumpMap?.dispose();
        mat.dispose();
      });
      rotulos.forEach((r) => r.dispose());
      ambiente.dispose();
      render.dispose();
      el.remove();
    },
  };
}
