/** Frutas da Xodó modeladas em código: casca, polpa, semente, folha e galho com textura própria. */
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  RepeatWrapping,
  SphereGeometry,
  SplineCurve,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import type { Fruta } from "./dados";
import { sorteio, tela } from "./rotulo";

/* ─── ruído suave ─── */
const mistura = (a: number, b: number, f: number) => a + (b - a) * f;
const passo = (a: number, b: number, x: number) => {
  const f = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
const ponto = (x: number, y: number, z: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
function ruido(x: number, y: number, z = 0) {
  const X = Math.floor(x);
  const Y = Math.floor(y);
  const Z = Math.floor(z);
  const s = (f: number) => f * f * (3 - 2 * f);
  const a = s(x - X);
  const b = s(y - Y);
  const c = s(z - Z);
  const face = (k: number) => mistura(mistura(ponto(X, Y, k), ponto(X + 1, Y, k), a), mistura(ponto(X, Y + 1, k), ponto(X + 1, Y + 1, k), a), b);
  return mistura(face(Z), face(Z + 1), c);
}

/** pinta uma imagem ponto a ponto; `cor` escreve em `s` o vermelho, verde e azul de 0 a 255 */
function pintura(w: number, h: number, cor: (u: number, v: number, s: number[]) => void, depois?: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const { c, g } = tela(w, h);
  const im = g.createImageData(w, h);
  const s = [0, 0, 0];
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k += 4) {
      cor(x / w, 1 - y / h, s);
      im.data[k] = s[0];
      im.data[k + 1] = s[1];
      im.data[k + 2] = s[2];
      im.data[k + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  depois?.(g);
  const t = new CanvasTexture(c);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const rgb = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const entre = (s: number[], a: number[], b: number[], f: number) => {
  for (let i = 0; i < 3; i++) s[i] = mistura(a[i], b[i], f);
};

function deformar(geo: BufferGeometry, f: (p: Vector3) => void) {
  const a = geo.attributes.position;
  const p = new Vector3();
  for (let i = 0; i < a.count; i++) {
    f(p.fromBufferAttribute(a, i));
    a.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}
/** a emenda da volta repete os pontos: iguala as normais dos dois lados para não aparecer um risco */
function fecharEmenda(geo: BufferGeometry, colunas: number, linhas: number) {
  const n = geo.attributes.normal;
  for (let j = 0; j < linhas; j++) {
    const a = j;
    const b = colunas * linhas + j;
    const m = new Vector3().fromBufferAttribute(n, a).add(new Vector3().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, m.x, m.y, m.z);
    n.setXYZ(b, m.x, m.y, m.z);
  }
  return geo;
}

function folhaGeo(comp: number, larg: number, caida: number, onda: number) {
  const L = 22;
  const C = 10;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= L; i++) {
    const u = i / L;
    const w = larg * Math.sin(Math.PI * u ** 0.86) ** 0.72 * (1 - 0.15 * u);
    for (let j = 0; j <= C; j++) {
      const v = (j / C) * 2 - 1;
      pos.push(u * comp, -caida * u * u + Math.abs(v) * w * 0.34 + Math.sin(u * 15 + v * 2) * onda * Math.abs(v), v * w);
      uv.push(u, j / C);
      if (i < L && j < C) {
        const a = i * (C + 1) + j;
        idx.push(a, a + 1, a + C + 1, a + 1, a + C + 2, a + C + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function castanhaGeo(voltas: number, aneis: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const raio = 0.2;
  for (let i = 0; i <= aneis; i++) {
    const u = i / aneis;
    const a = mistura(-1.75, 1.5, u);
    const r = 0.21 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) ** 0.86 * mistura(1.22, 0.86, u);
    const cx = Math.cos(a);
    const cy = Math.sin(a);
    for (let j = 0; j <= voltas; j++) {
      const b = (j / voltas) * Math.PI * 2;
      const fora = Math.cos(b) * r;
      pos.push(cx * (raio + fora), cy * (raio + fora) * 1.12, Math.sin(b) * r * 0.86);
      uv.push(j / voltas, u);
      if (i < aneis && j < voltas) {
        const k = i * (voltas + 1) + j;
        idx.push(k, k + voltas + 1, k + 1, k + 1, k + voltas + 1, k + voltas + 2);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export type Modelo = "inteira" | "cortada" | "galho";

export async function criarFrutas(leve: boolean, pausa: () => Promise<void>) {
  const N = leve ? 256 : 512;
  const seg = leve ? 36 : 56;
  const lixo: { dispose: () => void }[] = [];
  const guardar = <T extends { dispose: () => void }>(x: T) => (lixo.push(x), x);
  const casca = (op: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => guardar(new MeshPhysicalMaterial(op));

  /* folha */
  const nervura = (u: number, v: number) => {
    const d = Math.abs(v - 0.5) * 2;
    const meio = 1 - passo(0.0, 0.06 * (1.1 - u), d);
    const lado = Math.abs((((u - d * 0.2) * 11) % 1) - 0.5) * 2;
    return Math.max(meio, passo(0.86, 1, lado) * 0.6 * (1 - d * 0.55));
  };
  const verde = [rgb("#1f6b23"), rgb("#4f9a2c"), rgb("#b9cf6a"), rgb("#7c8a2a")];
  const folhaMapa = guardar(
    pintura(N, N / 2, (u, v, s) => {
      entre(s, verde[0], verde[1], ruido(u * 7, v * 5) * 0.75);
      const n = nervura(u, v);
      const seco = passo(0.72, 0.95, ruido(u * 9 + 20, v * 6) * 0.7 + Math.abs(v - 0.5) * 0.7);
      for (let i = 0; i < 3; i++) s[i] = mistura(mistura(s[i], verde[3][i], seco * 0.6), verde[2][i], n * 0.75);
    }),
  );
  const folhaRelevo = guardar(
    pintura(N, N / 2, (u, v, s) => {
      s[0] = s[1] = s[2] = 90 + nervura(u, v) * 110 + ruido(u * 40, v * 24) * 30;
    }, undefined, false),
  );
  const folhaMat = casca({ map: folhaMapa, bumpMap: folhaRelevo, bumpScale: 1.4, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side: DoubleSide });
  const folhaLarga = guardar(folhaGeo(1.0, 0.27, 0.34, 0.02));
  const folhaFina = guardar(folhaGeo(0.85, 0.15, 0.28, 0.012));
  const lenho = guardar(new MeshStandardMaterial({ color: "#6d5231", roughness: 0.75 }));
  const cabo = (a: [number, number, number][], r: number) => guardar(new TubeGeometry(new CatmullRomCurve3(a.map((q) => new Vector3(...q))), 10, r, 8));
  await pausa();

  /* caju */
  const cajuPerfil = new SplineCurve([[0, -0.6], [0.16, -0.615], [0.36, -0.57], [0.5, -0.4], [0.53, -0.18], [0.47, 0.1], [0.385, 0.38], [0.33, 0.6], [0.24, 0.74], [0.1, 0.765], [0, 0.72]].map(([x, y]) => new Vector2(x, y)));
  const linhas = leve ? 34 : 52;
  const cajuGeo = guardar(
    fecharEmenda(
      deformar(new LatheGeometry(cajuPerfil.getPoints(linhas - 1).map((q) => new Vector2(Math.max(0, q.x), q.y)), seg), (p) => {
        const a = Math.atan2(p.x, p.z);
        const k = 1 + 0.035 * Math.sin(a * 3 + 0.6) + 0.02 * Math.sin(a * 5 + p.y * 2) + (ruido(p.x * 5 + 9, p.y * 4, p.z * 5 + 9) - 0.5) * 0.05;
        p.x = p.x * k + p.y * p.y * 0.05;
        p.z *= k;
      }),
      seg,
      linhas,
    ),
  );
  const [cAm, cLa, cVe, cEs] = [rgb("#ffc02a"), rgb("#ff7a14"), rgb("#e02a10"), rgb("#a80f0c")];
  const cajuMapa = guardar(
    pintura(N, N, (u, v, s) => {
      const volta = Math.sin(u * Math.PI * 2);
      const risca = ruido(u * 46, v * 3.2) * 0.6 + ruido(u * 110, v * 6) * 0.4;
      const m = v * 0.95 + volta * 0.14 + (ruido((volta + 1) * 2.2, v * 3) - 0.5) * 0.34 + (risca - 0.5) * 0.3;
      if (m < 0.4) entre(s, cAm, cLa, passo(0.02, 0.4, m));
      else if (m < 0.74) entre(s, cLa, cVe, passo(0.4, 0.74, m));
      else entre(s, cVe, cEs, passo(0.74, 1.1, m));
    }, (g) => {
      const az = sorteio(12);
      for (let i = 0; i < N * 1.6; i++) {
        g.fillStyle = `rgba(255,226,150,${0.1 + az() * 0.28})`;
        g.beginPath();
        g.ellipse(az() * N, az() * N, 0.5 + az() * 0.7, 0.8 + az() * 1.3, 0, 0, 7);
        g.fill();
      }
    }),
  );
  const cera = guardar(
    pintura(N / 2, N / 2, (u, v, s) => {
      s[0] = s[1] = s[2] = 120 + ruido(u * 60, v * 9) * 70 + ruido(u * 90, v * 80) * 50;
    }, undefined, false),
  );
  const cajuMat = casca({ map: cajuMapa, roughness: 0.36, roughnessMap: null, bumpMap: cera, bumpScale: 0.9, clearcoat: 0.5, clearcoatRoughness: 0.22, sheen: 0.35, sheenColor: new Color("#ff8a3a"), sheenRoughness: 0.5 });
  const castGeo = guardar(castanhaGeo(leve ? 22 : 32, leve ? 24 : 36));
  const [k1, k2, k3] = [rgb("#8b8a68"), rgb("#6a6143"), rgb("#4b3b28")];
  const castMapa = guardar(
    pintura(N / 2, N / 2, (u, v, s) => {
      entre(s, k1, k2, passo(0.25, 0.8, ruido(u * 6, v * 7) * 0.7 + ruido(u * 26, v * 28) * 0.3));
      const mancha = passo(0.66, 0.86, ruido(u * 17 + 4, v * 19));
      for (let i = 0; i < 3; i++) s[i] = mistura(s[i], k3[i], mancha * 0.7);
    }),
  );
  const castMat = casca({ map: castMapa, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.35, bumpMap: cera, bumpScale: 0.7 });
  const cajuCabo = cabo([[0, 0.7, 0], [0.02, 0.86, 0.01], [0.1, 1.04, 0.02]], 0.03);
  await pausa();

  /* jabuticaba */
  const bagaGeo = guardar(
    deformar(new SphereGeometry(0.5, leve ? 32 : 48, leve ? 22 : 32), (p) => {
      p.multiplyScalar(1 + (ruido(p.x * 3 + 5, p.y * 3 + 5, p.z * 3 + 5) - 0.5) * 0.045);
      p.y *= 0.96;
    }),
  );
  const [j1, j2, j3] = [rgb("#12030f"), rgb("#3a0a2c"), rgb("#6b1230")];
  const bagaMapa = guardar(
    pintura(N, N / 2, (u, v, s) => {
      const q = Math.sin(u * Math.PI * 2);
      entre(s, j1, j2, passo(0.35, 0.8, ruido((q + 1) * 3, v * 5) * 0.8 + ruido((q + 1) * 19, v * 22) * 0.25));
      const rubro = passo(0.8, 1, v + ruido((q + 1) * 4, v * 7) * 0.12);
      for (let i = 0; i < 3; i++) s[i] = mistura(s[i], j3[i], rubro * 0.8);
    }, (g) => {
      const az = sorteio(77);
      for (let i = 0; i < N; i++) {
        g.fillStyle = `rgba(200,150,170,${0.06 + az() * 0.2})`;
        g.fillRect(az() * N, az() * N * 0.5, 0.8 + az(), 0.8 + az());
      }
    }),
  );
  const bagaBrilho = guardar(
    pintura(N / 2, N / 4, (u, v, s) => {
      const q = Math.sin(u * Math.PI * 2);
      s[0] = s[1] = s[2] = 70 + passo(0.4, 0.75, ruido((q + 1) * 5, v * 8)) * 120 + ruido((q + 1) * 40, v * 50) * 40;
    }, undefined, false),
  );
  const bagaMat = casca({ map: bagaMapa, roughness: 0.62, roughnessMap: bagaBrilho, clearcoat: 0.75, clearcoatRoughness: 0.1, sheen: 0.25, sheenColor: new Color("#8d6bb0"), sheenRoughness: 0.6 });
  // coroa seca da flor
  const coroaGeo = guardar(
    new LatheGeometry(new SplineCurve([[0.012, 0.47], [0.05, 0.478], [0.075, 0.5], [0.068, 0.525], [0.085, 0.545], [0.06, 0.53], [0.045, 0.497], [0, 0.487]].map(([x, y]) => new Vector2(x, y))).getPoints(16), 14),
  );
  deformar(coroaGeo, (p) => {
    if (p.y > 0.5) p.y += Math.sin(Math.atan2(p.x, p.z) * 5) * 0.014;
  });
  const coroaMat = guardar(new MeshStandardMaterial({ color: "#7b5a3c", roughness: 0.85, side: DoubleSide }));
  const [p1, p2] = [rgb("#f7eef0"), rgb("#d9b9cc")];
  const polpaMapa = guardar(
    pintura(N, N, (u, v, s) => {
      const x = u - 0.5;
      const y = v - 0.5;
      const d = Math.hypot(x, y) * 2;
      const a = Math.atan2(y, x);
      entre(s, p1, p2, passo(0.55, 1, d) * 0.9 + (ruido(a * 14 + 60, d * 3) - 0.5) * 0.35);
      for (const [sx, sy, sa] of [[-0.09, 0.05, 0.6], [0.12, -0.06, -0.5]]) {
        const qx = (x - sx) * Math.cos(sa) + (y - sy) * Math.sin(sa);
        const qy = -(x - sx) * Math.sin(sa) + (y - sy) * Math.cos(sa);
        const e = Math.hypot(qx / 0.105, qy / 0.07);
        const f = 1 - passo(0.8, 1.15, e);
        s[0] = mistura(s[0], 176, f * 0.85);
        s[1] = mistura(s[1], 128, f * 0.85);
        s[2] = mistura(s[2], 96, f * 0.85);
      }
    }),
  );
  polpaMapa.wrapS = RepeatWrapping;
  const topo = (raio: number, alto: number) => {
    const g = new SphereGeometry(raio, seg, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const a = g.attributes.position;
    const uv: number[] = [];
    for (let i = 0; i < a.count; i++) {
      uv.push(a.getX(i) / raio / 2 + 0.5, a.getZ(i) / raio / 2 + 0.5);
      a.setY(i, (a.getY(i) / raio) * alto);
    }
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return guardar(g);
  };
  const jPolpa = topo(0.462, 0.07);
  const jPolpaMat = casca({ map: polpaMapa, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04 });
  const jCasca = guardar(new LatheGeometry(new SplineCurve([[0, -0.48], [0.2, -0.45], [0.38, -0.32], [0.485, -0.1], [0.5, 0], [0.492, 0.022], [0.475, 0.022], [0.462, 0]].map(([x, y]) => new Vector2(x, y))).getPoints(38), seg));
  const casco = guardar(new MeshStandardMaterial({ color: "#8f8270", roughness: 0.82, bumpScale: 2.4 }));
  const [g1, g2, g3] = [rgb("#a8927a"), rgb("#6f5641"), rgb("#c9b79a")];
  const cascoMapa = guardar(
    pintura(N, N, (u, v, s) => {
      entre(s, g1, g2, passo(0.3, 0.75, ruido(u * 10, v * 9) * 0.65 + ruido(u * 34, v * 28) * 0.35));
      const placa = passo(0.62, 0.7, ruido(u * 6 + 3, v * 5 + 8));
      for (let i = 0; i < 3; i++) s[i] = mistura(s[i], g3[i], placa * 0.75);
    }),
  );
  const cascoRelevo = guardar(
    pintura(N / 2, N / 2, (u, v, s) => {
      s[0] = s[1] = s[2] = 90 + passo(0.62, 0.7, ruido(u * 6 + 3, v * 5 + 8)) * 70 + ruido(u * 34, v * 40) * 80;
    }, undefined, false),
  );
  casco.color.set("#ffffff");
  casco.map = cascoMapa;
  casco.bumpMap = cascoRelevo;
  const eixo = new CatmullRomCurve3([[-1.75, -0.16, 0], [-0.9, 0.05, 0.08], [0, -0.03, 0], [0.9, 0.1, -0.08], [1.8, 0.02, 0]].map(([x, y, z]) => new Vector3(x, y, z)));
  const galhoGeo = guardar(
    deformar(new TubeGeometry(eixo, 64, 0.24, 26), (p) => {
      const u = Math.min(1, Math.max(0, (p.x + 1.75) / 3.55));
      const centro = eixo.getPoint(u);
      const k = mistura(1.15, 0.72, u) * (1 + (ruido(p.x * 4 + 30, p.y * 6 + 30, p.z * 6 + 30) - 0.5) * 0.4);
      p.y = centro.y + (p.y - centro.y) * k;
      p.z = centro.z + (p.z - centro.z) * k;
    }),
  );
  await pausa();

  /* maracujá */
  const maraGeo = guardar(
    deformar(new SphereGeometry(0.55, leve ? 36 : 56, leve ? 26 : 40), (p) => {
      p.multiplyScalar(1 + (ruido(p.x * 4 + 11, p.y * 4 + 11, p.z * 4 + 11) - 0.5) * 0.05 + (ruido(p.x * 13 + 11, p.y * 13 + 11, p.z * 13 + 11) - 0.5) * 0.016);
      p.y *= 1.1;
    }),
  );
  const [m1, m2, m3] = [rgb("#ffc61f"), rgb("#f09a0c"), rgb("#a9b52c")];
  const maraMapa = guardar(
    pintura(N, N, (u, v, s) => {
      const q = Math.sin(u * Math.PI * 2) + 1;
      entre(s, m1, m2, passo(0.3, 0.85, ruido(q * 3, v * 5) * 0.75 + ruido(q * 24, v * 22) * 0.25));
      const cru = passo(0.62, 1, v + (ruido(q * 5, v * 6) - 0.5) * 0.4);
      for (let i = 0; i < 3; i++) s[i] = mistura(s[i], m3[i], cru * 0.6);
    }, (g) => {
      const az = sorteio(5);
      for (let i = 0; i < N * 2.4; i++) {
        g.fillStyle = az() < 0.35 ? `rgba(120,70,10,${0.1 + az() * 0.3})` : `rgba(255,240,190,${0.15 + az() * 0.35})`;
        g.beginPath();
        g.arc(az() * N, az() * N, 0.4 + az() * 0.9, 0, 7);
        g.fill();
      }
    }),
  );
  const maraMat = casca({ map: maraMapa, bumpMap: cera, bumpScale: 0.8, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.25 });
  const meiaCasca = new LatheGeometry(new SplineCurve([[0, -0.6], [0.24, -0.555], [0.43, -0.4], [0.535, -0.16], [0.55, 0], [0.546, 0.012]].map(([x, y]) => new Vector2(x, y))).getPoints(34), seg);
  guardar(meiaCasca);
  // borda branca e a concha por dentro
  const miolo = guardar(new LatheGeometry(new SplineCurve([[0.547, 0.01], [0.53, 0.026], [0.49, 0.02], [0.462, -0.01], [0.44, -0.12], [0.34, -0.28], [0.16, -0.38], [0, -0.4]].map(([x, y]) => new Vector2(x, y))).getPoints(36), seg));
  const mioloMat = casca({ color: "#fff0c9", roughness: 0.55, sheen: 0.3, sheenColor: new Color("#ffd98a") });
  const caldo = topo(0.452, 0.03);
  const caldoMat = casca({ color: "#f08a00", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const sacoGeo = guardar(deformar(new SphereGeometry(0.1, leve ? 12 : 18, leve ? 9 : 13), (p) => { p.x *= 1.3 - p.x * 1.6; p.y *= 0.86; }));
  const sacoMat = casca({ color: "#ffb31a", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.4, emissive: new Color("#d96a00"), emissiveIntensity: 0.16 });
  const sementeGeo = guardar(deformar(new SphereGeometry(0.052, 12, 9), (p) => { p.x *= 1.35; p.y *= 0.62; }));
  const sementeMat = casca({ color: "#1b0f07", roughness: 0.3, clearcoat: 0.6 });
  const sacos: Matrix4[] = [];
  const caro: Matrix4[] = [];
  {
    const az = sorteio(19);
    const cima = new Vector3(0, 1, 0);
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996;
      const d = Math.sqrt((i + 0.4) / 40) * 0.375;
      const p = new Vector3(Math.cos(a) * d, 0.035 + az() * 0.035 - d * 0.05, Math.sin(a) * d);
      const q = new Quaternion().setFromAxisAngle(cima, -a + (az() - 0.5) * 1.1);
      const e = 0.62 + az() * 0.28;
      sacos.push(new Matrix4().compose(p, q, new Vector3(e, e, e)));
      caro.push(new Matrix4().compose(p.clone().add(new Vector3(0, 0.012, 0)), q, new Vector3(e, e, e)));
    }
  }
  await pausa();

  const por = (g: Group, geo: BufferGeometry, mat: Material, sombra = true) => {
    const m = new Mesh(geo, mat);
    m.castShadow = sombra;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const instancias: InstancedMesh[] = [];
  const varios = (g: Group, geo: BufferGeometry, mat: Material, onde: Matrix4[], sombra: boolean) => {
    const m = new InstancedMesh(geo, mat, onde.length);
    onde.forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = sombra;
    m.receiveShadow = true;
    instancias.push(m);
    g.add(m);
    return m;
  };

  const fazer = (tipo: Fruta, modelo: Modelo, i: number) => {
    const g = new Group();
    if (tipo === "caju") {
      const corpo = por(g, cajuGeo, cajuMat);
      corpo.rotation.y = i * 2.1;
      const c = por(g, castGeo, castMat);
      c.position.set(-0.05, -0.79, 0);
      c.rotation.set(0, i * 1.3, 0);
      c.scale.setScalar(1.02);
      const p = por(g, cajuCabo, lenho);
      p.position.x = 0.028;
      const f = por(g, folhaLarga, folhaMat);
      f.position.set(0.1, 0.9, 0.01);
      f.rotation.set(0.25, 0.3 + i, 0.42);
      if (i % 2 === 0) {
        const f2 = por(g, folhaLarga, folhaMat);
        f2.position.set(0.11, 0.98, 0.02);
        f2.rotation.set(-0.3, 2.7 + i, 0.55);
        f2.scale.setScalar(0.74);
      }
    } else if (tipo === "jabuticaba") {
      if (modelo === "cortada") {
        por(g, jCasca, bagaMat);
        por(g, jPolpa, jPolpaMat, false);
      } else if (modelo === "galho") {
        por(g, galhoGeo, casco);
        const az = sorteio(40 + i);
        const m: Matrix4[] = [];
        const total = leve ? 9 : 13;
        for (let b = 0; b < total; b++) {
          const u = 0.1 + (b / total) * 0.8;
          const c = eixo.getPoint(u);
          const a = b * 2.05 + az() * 0.7;
          const e = 0.62 + az() * 0.3;
          const dir = new Vector3(0, Math.cos(a), Math.sin(a) * 0.9 + 0.35).normalize();
          m.push(new Matrix4().compose(c.clone().addScaledVector(dir, 0.2 + e * 0.46), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir), new Vector3(e, e, e)));
        }
        varios(g, bagaGeo, bagaMat, m, true);
        varios(g, coroaGeo, coroaMat, m, false);
        for (const [x, y, r] of [[-1.5, 0.12, 2.3], [1.4, 0.16, 0.6], [1.65, 0.1, -0.4]]) {
          const f = por(g, folhaFina, folhaMat);
          f.position.set(x, y, 0.1);
          f.rotation.set(0.4, r, 0.4);
        }
      } else {
        por(g, bagaGeo, bagaMat);
        por(g, coroaGeo, coroaMat, false);
      }
    } else if (modelo === "cortada") {
      por(g, meiaCasca, maraMat);
      por(g, miolo, mioloMat, false);
      por(g, caldo, caldoMat, false);
      varios(g, sementeGeo, sementeMat, caro, false);
      varios(g, sacoGeo, sacoMat, sacos, false);
    } else {
      por(g, maraGeo, maraMat);
      const p = por(g, cajuCabo, lenho);
      p.position.y = -0.14;
      const f = por(g, folhaLarga, folhaMat);
      f.position.set(0.08, 0.8, 0.02);
      f.rotation.set(0.2, 0.5 + i, 0.3);
      f.scale.setScalar(0.85);
    }
    return g;
  };
  return {
    fazer,
    descartar() {
      lixo.forEach((x) => x.dispose());
      instancias.forEach((m) => m.dispose());
    },
  };
}
