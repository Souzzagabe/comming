import * as THREE from "three";
import type { Cabecalho } from "./formato";
import type { Estampa, Trama } from "./dados";

const tela = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/** Sorteio repetível, para o desenho sair igual em toda visita. */
export const sorteio = (s: number) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};

type Pontos = [number, number][];

/**
 * Costuras, pespontos, bolsos e pences desenhados a partir do molde.
 * Metade esquerda da imagem é a frente, metade direita é as costas.
 * Vermelho = altura, verde = linha, azul = linha só de um lado (ou elástico, nos calçados).
 */
export const calca = (id: string) => id === "jeans" || id === "pantalona" || id === "bermuda";

export function detalhe(cab: Cabecalho, id: string, px: number) {
  const u = cab.u ?? [0, 0, 1, 1];
  const xm = Math.max(Math.abs(u[0]), Math.abs(u[2]), 0.01) + 0.004;
  const y0 = u[1] - 0.004;
  const y1 = u[3] + 0.004;
  const c = tela(px * 2, px);
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(128,0,0)";
  g.fillRect(0, 0, px * 2, px);
  const ex = px / xm;
  const ey = px / (y1 - y0);
  g.lineJoin = "round";
  const lado = (l: number, f: () => void) => {
    g.save();
    g.beginPath();
    g.rect(l * px, 0, px, px);
    g.clip();
    g.setTransform(ex, 0, 0, -ey, l * px, y1 * ey);
    f();
    g.restore();
  };
  const risco = (p: Pontos, fecha = false) => {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (fecha) g.closePath();
  };
  const sulco = (p: Pontos, larg = 0.006, forca = 1, fecha = false) => {
    g.setLineDash([]);
    g.globalCompositeOperation = "lighter";
    risco(p, fecha);
    g.strokeStyle = `rgb(${Math.round(14 * forca)},0,0)`;
    for (const k of [3.4, 2.4]) {
      g.lineWidth = larg * k;
      g.stroke();
    }
    g.globalCompositeOperation = "multiply";
    for (const [k, v] of [[1.3, 0.8], [0.7, 0.72], [0.35, 0.7]]) {
      g.lineWidth = larg * k;
      g.strokeStyle = `rgb(${Math.round(255 * (1 - (1 - v) * forca))},255,255)`;
      g.stroke();
    }
  };
  const degrau = (p: Pontos, larg: number, forca = 1) => {
    g.setLineDash([]);
    g.globalCompositeOperation = "lighter";
    risco(p);
    g.strokeStyle = `rgb(${Math.round(9 * forca)},0,0)`;
    for (const k of [2, 1.94, 1.86]) {
      g.lineWidth = larg * k;
      g.stroke();
    }
  };
  const fino = Math.max(0.0011, 1.15 / Math.min(ex, ey));
  /** Pesponto a uma distância da linha. */
  const ponto = (p: Pontos, dist: number, canal: "g" | "b" = "g", fecha = false) => {
    const cor = canal === "g" ? "rgb(0,255,0)" : "rgb(0,0,255)";
    g.globalCompositeOperation = "lighter";
    g.setLineDash([0.0034, 0.0013]);
    risco(p, fecha);
    g.strokeStyle = cor;
    g.lineWidth = dist * 2 + fino;
    g.stroke();
    if (dist > fino) {
      g.setLineDash([]);
      g.globalCompositeOperation = "multiply";
      g.strokeStyle = canal === "g" ? "rgb(255,0,255)" : "rgb(255,255,0)";
      g.lineWidth = dist * 2 - fino;
      g.stroke();
    }
  };
  const relevo = (p: Pontos, forca = 1) => {
    g.globalCompositeOperation = "lighter";
    risco(p, true);
    g.fillStyle = `rgb(${Math.round(26 * forca)},0,0)`;
    g.fill();
    g.setLineDash([]);
    g.globalCompositeOperation = "multiply";
    g.lineWidth = 0.004;
    g.strokeStyle = "rgb(205,255,255)";
    g.stroke();
  };
  const curva = (p0: number[], p1: number[], p2: number[], n = 16): Pontos =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [0, 1].map((k) => p0[k] * (1 - t) ** 2 + 2 * p1[k] * t * (1 - t) + p2[k] * t * t) as [number, number];
    });

  const jeans = id === "jeans" || id === "jaqueta";
  const linhas = (cab.linhas ?? []).map(([l, t, q]) => {
    const p: Pontos = [];
    for (let i = 0; i < q.length; i += 2) p.push([q[i], q[i + 1]]);
    return { l, t, p };
  });
  const calcado = id === "tenis" || id === "bota";
  // na calça, o gancho e a entreperna ficam por dentro das pernas: só a lateral é desenhada
  const visiveis = calca(id) ? linhas.filter(({ t, p }) => t !== "c" || p[0][0] > 0.12) : linhas;
  for (const { l, t, p } of visiveis)
    lado(l, () => {
      if (t === "painel") {
        g.globalCompositeOperation = "lighter";
        risco(p, true);
        g.fillStyle = "rgb(0,0,255)";
        g.fill();
        g.globalCompositeOperation = "multiply";
        g.save();
        g.clip();
        g.setLineDash([]);
        g.lineWidth = 0.0012;
        g.strokeStyle = "rgb(190,255,255)";
        for (let x = 0; x < 0.3; x += 0.0028) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, 0.3);
          g.stroke();
        }
        g.restore();
      } else if (calcado) {
        sulco(p, 0.0028, 1);
        ponto(p, 0.0032);
      } else if (t === "c") {
        sulco(p, jeans ? 0.0058 : id === "trico" ? 0.008 : 0.0046, id === "trico" ? 0.7 : 1);
        if (jeans) {
          ponto(p, 0.0105);
          ponto(p, 0.004);
        }
      } else if (t === "barra") {
        const d = id === "trico" ? 0.055 : id === "bermuda" ? 0.04 : id === "sobretudo" ? 0.045 : 0.021;
        if (id === "camiseta" || id === "regata") {
          ponto(p, 0.021);
          ponto(p, 0.016);
        } else if (id !== "trico" && id !== "sobretudo" && id !== "saia") ponto(p, d);
        degrau(p, d, id === "trico" ? 1.6 : 1);
      } else if (t === "punho") {
        const d = id === "trico" ? 0.06 : id === "camisa" ? 0.055 : id === "jaqueta" ? 0.045 : id === "quimono" ? 0.03 : 0.021;
        degrau(p, d, 1.3);
        if (id === "camisa" || jeans) {
          ponto(p, d);
          ponto(p, 0.005);
        } else if (id === "camiseta") ponto(p, d);
      } else if ((t === "gola" || t === "cava") && (id === "camiseta" || id === "regata" || id === "vestido")) {
        const d = id === "camiseta" ? 0.019 : 0.009;
        degrau(p, d, 2.2);
        ponto(p, d + 0.0035);
      } else if (t === "aba" || t === "abalado") {
        if (id !== "trico" && id !== "quimono") ponto(p, id === "sobretudo" ? 0.007 : 0.0055);
        degrau(p, 0.0055, 0.8);
      } else if (t === "frente" && id !== "quimono") ponto(p, id === "sobretudo" ? 0.008 : 0.006);
    });

  const zw = cab.zw ?? 0;
  const gz = cab.gz ?? 0;
  const N = cab.N ?? [0.07, 1.48];
  const H = cab.H ?? [0.25, 0.85];
  const duplo = (p: Pontos) => {
    ponto(p, 0.0065);
    ponto(p, 0.0008);
  };
  if (id === "jeans" || id === "bermuda" || id === "pantalona" || id === "saia") {
    const alto = id === "saia" ? 0.028 : 0.04;
    for (const l of [0, 1])
      lado(l, () => {
        const cos: Pontos = [[0, zw - alto], [0.4, zw - alto]];
        sulco(cos, 0.005);
        if (id === "jeans" || id === "bermuda") {
          ponto(cos, 0.004);
          ponto([[0, zw], [0.4, zw]], 0.005);
        }
      });
    if (id !== "saia") {
      lado(0, () => {
        sulco([[0, zw - alto], [0, gz + 0.02]], 0.006);
        // braguilha: linha só do lado de quem veste
        const fj = Math.min(0.175, zw - gz - 0.05);
        const j: Pontos = [[0.036, zw - alto], [0.036, zw - fj + 0.055], ...curva([0.036, zw - fj + 0.055], [0.034, zw - fj + 0.01], [0, zw - fj])];
        ponto(j, 0.0008, "b");
        if (id === "jeans") ponto(j, 0.007, "b");
        const bolso: Pontos = id === "jeans" ? curva([0.098, zw - alto], [0.108, zw - 0.105], [0.21, zw - 0.112]) : [[0.105, zw - alto], [0.165, zw - 0.2]];
        sulco(bolso, 0.006, 1.2);
        if (id === "jeans") duplo(bolso);
        else ponto(bolso, 0.006);
        if (id === "pantalona") {
          for (const x of [0.066, 0.092]) sulco([[x, zw - alto], [x + 0.004, zw - 0.15]], 0.006, 1.1);
        }
      });
      lado(1, () => {
        sulco([[0, zw - alto], [0, gz + 0.02]], 0.006);
        if (id === "jeans") {
          const pala: Pontos = [[0, zw - 0.092], [0.3, zw - 0.05]];
          sulco(pala, 0.006);
          duplo(pala);
          ponto([[0, zw - alto], [0, gz]], 0.006);
          const b: Pontos = [[0.038, zw - 0.128], [0.168, zw - 0.112], [0.166, zw - 0.225], [0.104, zw - 0.262], [0.044, zw - 0.236]];
          relevo(b, 1.3);
          const c1 = [0.103, zw - 0.185];
          const dentro = (k: number): Pontos => b.map(([x, y]) => [c1[0] + (x - c1[0]) * k, c1[1] + (y - c1[1]) * k]);
          risco(dentro(0.95), true);
          ponto(dentro(0.95), 0.0006, "g", true);
          ponto(dentro(0.86), 0.0006, "g", true);
          ponto([...curva([0.05, zw - 0.175], [0.08, zw - 0.2], [0.104, zw - 0.176]), ...curva([0.104, zw - 0.176], [0.13, zw - 0.196], [0.16, zw - 0.164])], 0.0006);
        } else {
          for (const y of [0.098]) {
            sulco([[0.05, zw - y], [0.16, zw - y + 0.006]], 0.005, 1.2);
            ponto([[0.05, zw - y], [0.16, zw - y + 0.006]], 0.006);
          }
        }
      });
      if (id !== "pantalona")
        for (const [l, x] of [[0, 0.08], [1, 0.004], [1, 0.12]] as const) lado(l, () => relevo([[x - 0.006, zw + 0.002], [x + 0.006, zw + 0.002], [x + 0.006, zw - 0.048], [x - 0.006, zw - 0.048]], 1.8));
    }
  }
  if (id === "jaqueta") {
    const y = N[1] - 0.165;
    lado(0, () => {
      const pala: Pontos = [[0, y + 0.012], [0.5, y + 0.012]];
      sulco(pala, 0.006);
      duplo(pala);
      const aba: Pontos = [[0.062, y + 0.008], [0.178, y + 0.008], [0.178, y - 0.03], [0.12, y - 0.052], [0.062, y - 0.03]];
      relevo(aba, 1.5);
      ponto(aba, 0.0045, "g", true);
      for (const [a, b] of [[0.072, 0.088], [0.168, 0.132]]) {
        const v: Pontos = [[a, y - 0.034], [b, H[1] + 0.05]];
        sulco(v, 0.005, 0.8);
        ponto(v, 0.004);
      }
      sulco([[0, H[1] + 0.046], [0.4, H[1] + 0.046]], 0.006);
      ponto([[0, H[1] + 0.046], [0.4, H[1] + 0.046]], 0.005);
      ponto([[0.032, 0], [0.032, 2]], 0.0008);
    });
    lado(1, () => {
      const pala: Pontos = [[0, y - 0.004], [0.5, y + 0.03]];
      sulco(pala, 0.006);
      duplo(pala);
      const v: Pontos = [[0.115, y + 0.004], [0.06, H[1] + 0.05]];
      sulco(v, 0.005, 0.8);
      duplo(v);
      sulco([[0, H[1] + 0.046], [0.4, H[1] + 0.046]], 0.006);
      ponto([[0, H[1] + 0.046], [0.4, H[1] + 0.046]], 0.005);
    });
  }
  if (id === "camisa" || id === "chemise") {
    lado(0, () => {
      ponto([[0.018, 0], [0.018, N[1] - 0.05]], 0.0006);
      sulco([[0.021, 0], [0.021, N[1] - 0.04]], 0.003, 0.7);
      const y = N[1] - 0.2;
      const b: Pontos = [[0.062, y], [0.158, y], [0.158, y - 0.092], [0.11, y - 0.115], [0.062, y - 0.092]];
      if (id === "camisa") {
        ponto(b, 0.0006, "b", true);
        ponto([[0.062, y - 0.018], [0.158, y - 0.018]], 0.0006, "b");
      } else {
        relevo(b, 1);
        ponto(b, 0.004, "g", true);
        const aba: Pontos = [[0.058, y + 0.012], [0.162, y + 0.012], [0.162, y - 0.024], [0.058, y - 0.024]];
        relevo(aba, 1);
        ponto(aba, 0.004, "g", true);
      }
    });
    lado(1, () => {
      const pala: Pontos = [[0, N[1] - 0.105], [0.5, N[1] - 0.105]];
      sulco(pala, 0.005);
      ponto(pala, 0.004);
      sulco([[0.014, N[1] - 0.105], [0.016, N[1] - 0.32]], 0.004, 0.9);
    });
  }
  if (id === "sobretudo") {
    lado(0, () => {
      const y = N[1] - 0.6;
      const b: Pontos = [[0.135, y + 0.012], [0.165, y + 0.02], [0.2, y - 0.128], [0.17, y - 0.136]];
      relevo(b, 1.7);
      ponto(b, 0.004, "g", true);
    });
    lado(1, () => sulco([[0, N[1]], [0, 0]], 0.007));
  }
  if (id === "quimono") lado(1, () => sulco([[0, N[1]], [0, 0]], 0.005));
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return { mapa: t, area: new THREE.Vector4(1 / xm, y0, 1 / (y1 - y0), px) };
}

export type Fio = { mapa: THREE.Texture; passo: number; altura: number; tom: number; aspero: number; felpa: number };
const tramas = new Map<string, THREE.Texture>();

function pixels(n: number, f: (x: number, y: number) => [number, number]) {
  const c = tela(n, n);
  const g = c.getContext("2d")!;
  const im = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [a, b] = f(x / n, y / n);
      const i = (y * n + x) * 4;
      im.data[i] = Math.max(0, Math.min(255, a * 255));
      im.data[i + 1] = Math.max(0, Math.min(255, b * 255));
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Fio do tecido: vermelho é a altura, verde é a variação de cor. */
export function trama(t: Trama): Fio {
  const base: Record<Trama, Omit<Fio, "mapa">> = {
    malha: { passo: 0.05, altura: 0.00022, tom: 0.05, aspero: 0.86, felpa: 0.22 },
    sarja: { passo: 0.06, altura: 0.0003, tom: 0.22, aspero: 0.84, felpa: 0.1 },
    canelado: { passo: 0.05, altura: 0.0013, tom: 0.12, aspero: 0.9, felpa: 0.3 },
    linho: { passo: 0.09, altura: 0.0003, tom: 0.16, aspero: 0.88, felpa: 0.16 },
    la: { passo: 0.08, altura: 0.0005, tom: 0.14, aspero: 0.95, felpa: 0.5 },
    couro: { passo: 0.05, altura: 0.0002, tom: 0.05, aspero: 0.42, felpa: 0.04 },
    palha: { passo: 0.045, altura: 0.0007, tom: 0.24, aspero: 0.8, felpa: 0.1 },
    liso: { passo: 0.06, altura: 0.00008, tom: 0.02, aspero: 0.68, felpa: 0.2 },
  };
  let mapa = tramas.get(t);
  if (!mapa) {
    const N = 256;
    const r = sorteio(11);
    const ru = Float32Array.from({ length: N * N }, r);
    const at = (x: number, y: number) => ru[((y + N) % N) * N + ((x + N) % N)];
    const longo = (x: number, y: number, dx: number, dy: number, n: number) => {
      let s = 0;
      for (let k = 0; k < n; k++) s += at(x + dx * k, y + dy * k);
      return s / n;
    };
    const s2 = (v: number) => 0.5 + 0.5 * Math.sin(v * Math.PI * 2);
    mapa = pixels(N, (u, v) => {
      const x = Math.round(u * N);
      const y = Math.round(v * N);
      if (t === "malha") {
        const c = s2(u * 32);
        const d = s2(v * 40 + (c > 0.5 ? 0.25 : -0.25));
        return [c * 0.6 + d * 0.4, 0.5 + (longo(x, y, 0, 1, 6) - 0.5)];
      }
      if (t === "sarja") {
        const d = s2(u * 32 + v * 32);
        const f = longo(x, y, 0, 1, 14);
        return [d * 0.75 + at(x, y) * 0.25, 0.5 + (d - 0.6) * 0.45 + (f - 0.5) * 1.6];
      }
      if (t === "canelado") {
        const a = Math.abs(Math.sin(u * Math.PI * 10));
        const k = s2(v * 16 + (Math.sin(u * Math.PI * 20) > 0 ? 0.18 : -0.18));
        return [Math.pow(a, 0.7) * 0.82 + k * 0.18, 0.35 + 0.35 * Math.pow(a, 0.8) + (at(x, y) - 0.5) * 0.12];
      }
      if (t === "linho") {
        const a = longo(x, y, 1, 0, 22);
        const b = longo(x + 91, y + 37, 0, 1, 22);
        return [0.5 + (a - 0.5) * 1.7 + (b - 0.5) * 1.7, 0.5 + (a - 0.5) * 1.3 + (b - 0.5) * 1.3];
      }
      if (t === "la") {
        const a = longo(x, y, 1, 1, 7) + longo(x + 50, y, 1, -1, 7);
        return [0.5 + (a - 1) * 1.6, 0.5 + (a - 1) * 1.2 + (at(x, y) - 0.5) * 0.25];
      }
      if (t === "palha") {
        const l = s2(v * 16);
        const p = s2(u * 24 + Math.floor(v * 16) * 0.5);
        return [l * 0.7 + p * 0.3 * l, 0.3 + 0.5 * l + (longo(x, y, 1, 0, 9) - 0.5)];
      }
      const a = longo(x, y, 1, 0, 5) + longo(x, y, 0, 1, 5);
      return [0.5 + (a - 1) * 0.8, 0.5 + (a - 1) * 0.6];
    });
    tramas.set(t, mapa);
  }
  return { mapa, ...base[t] };
}

const estampas = new Map<string, { mapa: THREE.Texture; passo: number }>();

/** Estampas próprias. Cada canal é uma tinta. */
export function estampa(e: Estampa, leve: boolean) {
  let r = estampas.get(e);
  if (r) return r;
  const n = leve ? 512 : 1024;
  const c = tela(n, n);
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, n, n);
  g.scale(n, n);
  const T = ["#f00", "#0f0", "#00f"];
  /** desenha repetido nas bordas, para emendar */
  const emenda = (x: number, y: number, raio: number, f: () => void) => {
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1]) {
        const a = x + dx;
        const b = y + dy;
        if (a < -raio || a > 1 + raio || b < -raio || b > 1 + raio) continue;
        g.save();
        g.translate(a, b);
        f();
        g.restore();
      }
  };
  const s = sorteio(e === "flor" ? 5 : 23);
  let passo = 0.3;
  const espalha = (total: number, dist: number) => {
    const p: [number, number][] = [];
    for (let i = 0; i < 4000 && p.length < total; i++) {
      const a: [number, number] = [s(), s()];
      if (p.every((b) => Math.hypot(Math.min(Math.abs(a[0] - b[0]), 1 - Math.abs(a[0] - b[0])), Math.min(Math.abs(a[1] - b[1]), 1 - Math.abs(a[1] - b[1]))) > dist)) p.push(a);
    }
    return p;
  };
  const folha = (comp: number, larg: number, cor: string) => {
    g.fillStyle = cor;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(larg, -comp * 0.25, larg * 0.9, -comp * 0.7, 0, -comp);
    g.bezierCurveTo(-larg * 0.9, -comp * 0.7, -larg, -comp * 0.25, 0, 0);
    g.fill();
  };
  if (e === "listra") {
    passo = 0.096;
    g.fillStyle = T[0];
    for (let i = 0; i < 4; i++) g.fillRect(0, i / 4 + 0.05, 1, 0.09);
  } else if (e === "risca") {
    passo = 0.06;
    g.fillStyle = T[0];
    for (let i = 0; i < 4; i++) g.fillRect(i / 4 + 0.08, 0, 0.055, 1);
  } else if (e === "poa") {
    passo = 0.09;
    g.fillStyle = T[0];
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.25], [0, 0.75], [0.5, 0.75], [1, 0.75]]) {
      g.beginPath();
      g.arc(x, y, 0.085, 0, 7);
      g.fill();
    }
  } else if (e === "xadrez") {
    passo = 0.12;
    g.globalCompositeOperation = "lighter";
    for (const v of [0, 1]) {
      g.save();
      if (v) {
        g.translate(1, 0);
        g.rotate(Math.PI / 2);
      }
      g.fillStyle = "rgb(120,0,0)";
      g.fillRect(0.1, 0, 0.26, 1);
      g.fillStyle = "rgb(0,120,0)";
      g.fillRect(0.56, 0, 0.07, 1);
      g.fillRect(0.72, 0, 0.16, 1);
      g.restore();
    }
    g.globalCompositeOperation = "source-over";
  } else if (e === "flor") {
    passo = 0.3;
    const flores = espalha(15, 0.21);
    for (const [x, y] of espalha(70, 0.085)) {
      if (flores.some((f) => Math.hypot(f[0] - x, f[1] - y) < 0.1)) continue;
      const a = s() * 7;
      const k = 0.035 + s() * 0.025;
      emenda(x, y, 0.1, () => {
        g.rotate(a);
        folha(k, k * 0.32, T[2]);
        g.rotate(0.9);
        folha(k * 0.8, k * 0.28, T[2]);
      });
    }
    flores.forEach(([x, y], i) => {
      const a = s() * 7;
      const raio = 0.062 + s() * 0.03;
      const cor = i % 3 === 0 ? T[1] : T[0];
      const petalas = 5 + Math.floor(s() * 2);
      const jeito = Array.from({ length: petalas }, () => 0.85 + s() * 0.3);
      emenda(x, y, 0.16, () => {
        g.rotate(a);
        for (let k = 0; k < 3; k++) {
          g.save();
          g.rotate(k * 2.2 + 0.4);
          g.translate(0, -raio * 0.55);
          folha(raio * 0.95, raio * 0.28, T[2]);
          g.restore();
        }
        for (let k = 0; k < petalas; k++) {
          g.save();
          g.rotate((k / petalas) * Math.PI * 2);
          g.fillStyle = cor;
          g.beginPath();
          g.moveTo(0, 0);
          const q = raio * jeito[k];
          g.bezierCurveTo(q * 0.62, -q * 0.3, q * 0.5, -q * 1.05, 0.004, -q * 0.94);
          g.bezierCurveTo(-q * 0.5, -q * 1.05, -q * 0.62, -q * 0.3, 0, 0);
          g.fill();
          g.strokeStyle = "#000";
          g.lineWidth = 0.0035;
          g.beginPath();
          g.moveTo(0, -q * 0.3);
          g.lineTo(0, -q * 0.62);
          g.stroke();
          g.restore();
        }
        g.fillStyle = cor === T[0] ? T[1] : T[0];
        g.beginPath();
        g.arc(0, 0, raio * 0.2, 0, 7);
        g.fill();
      });
    });
  } else {
    passo = 0.42;
    for (const [x, y] of espalha(26, 0.155)) {
      const a = s() * 7;
      const tipo = s();
      const comp = 0.13 + s() * 0.07;
      emenda(x, y, 0.24, () => {
        g.rotate(a);
        g.translate(0, comp / 2);
        if (tipo < 0.5) {
          // ramo de folhas finas
          g.strokeStyle = T[0];
          g.lineWidth = 0.004;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -comp);
          g.stroke();
          for (let k = 0; k < 7; k++)
            for (const l of [-1, 1]) {
              g.save();
              g.translate(0, (-comp * k) / 7);
              g.rotate(l * (0.95 - k * 0.07));
              folha(comp * (0.5 - k * 0.045), comp * 0.075, T[0]);
              g.restore();
            }
        } else if (tipo < 0.8) {
          folha(comp, comp * 0.36, T[1]);
          g.strokeStyle = "#000";
          g.lineWidth = 0.0035;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -comp * 0.9);
          for (let k = 1; k < 6; k++)
            for (const l of [-1, 1]) {
              g.moveTo(0, (-comp * k) / 6.5);
              g.lineTo(l * comp * 0.25, (-comp * (k + 0.9)) / 6.5);
            }
          g.stroke();
        } else {
          g.fillStyle = T[2];
          for (let k = 0; k < 6; k++) {
            g.beginPath();
            g.arc((k % 2 ? 1 : -1) * comp * 0.1, (-comp * k) / 7, 0.0095 + (k % 3) * 0.002, 0, 7);
            g.fill();
          }
        }
      });
    }
  }
  const mapa = new THREE.CanvasTexture(c);
  mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
  mapa.anisotropy = 8;
  r = { mapa, passo };
  estampas.set(e, r);
  return r;
}

export function esquecer() {
  tramas.forEach((t) => t.dispose());
  estampas.forEach((t) => t.mapa.dispose());
  tramas.clear();
  estampas.clear();
}
