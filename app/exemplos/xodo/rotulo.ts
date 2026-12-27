/** Arte impressa na lata da Xodó e o mapa de gotas de água gelada por cima dela. */
import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from "three";
import type { Fruta, Sabor } from "./dados";

/** altura do desenho dividida pela volta da lata (o contorno do corpo mede 4,54 para uma volta de 6,28) */
export const PROPORCAO = 0.7226;

export function tela(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

export function sorteio(semente: number) {
  let s = semente;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function frutaPlana(g: CanvasRenderingContext2D, tipo: Fruta, x: number, y: number, r: number, traco: string) {
  g.save();
  g.translate(x, y);
  g.scale(r / 100, r / 100);
  g.lineWidth = 7;
  g.lineJoin = "round";
  g.strokeStyle = traco;
  const forma = (cor: string, d: string, contorno = true) => {
    const p = new Path2D(d);
    g.fillStyle = cor;
    g.fill(p);
    if (contorno) g.stroke(p);
  };
  if (tipo === "caju") {
    g.translate(0, -22);
    g.scale(0.86, 0.86);
    forma("#3f9b3a", "M4-92C28-140 84-146 122-122C96-86 44-74 4-92z");
    forma("#3f9b3a", "M-4-92C-20-128-62-140-96-126C-78-94-40-80-4-92z");
    forma("#ffb01f", "M0-96C34-98 46-74 50-42C54-10 78 6 74 44C70 80 36 92 0 92C-36 92-70 80-74 44C-78 6-54-10-50-42C-46-74-34-98 0-96z");
    forma("#ff6b2b", "M-6-88C-32-88-40-68-43-40C-47-6-70 10-66 44C-63 70-44 80-22 84C-44 40-34-30-6-88z", false);
    forma("#8c8f5a", "M-34 92C-8 76 30 80 48 100C68 124 56 156 32 158C14 160 12 142-4 138C-26 132-54 138-56 116C-57 104-48 98-34 92z");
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
    const disco = (raio: number, cor: string) => {
      g.beginPath();
      g.arc(0, 0, raio, 0, 7);
      g.fillStyle = cor;
      g.fill();
    };
    disco(104, "#f59b12");
    g.stroke();
    disco(84, "#fff3c4");
    disco(70, "#ffb31a");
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

export function rotulo(s: Sabor, w: number, fonte: string) {
  const total = Math.round(w * PROPORCAO);
  const { c, g } = tela(w, total);
  const [base, faixa, claro] = s.rotulo;
  g.fillStyle = base;
  g.fillRect(0, 0, w, total);
  // faixa impressa no ombro da lata, por toda a volta
  const ombro = total * 0.123;
  g.fillStyle = faixa;
  g.fillRect(0, ombro * 0.62, w, total * 0.011);
  g.fillRect(0, total * 0.957, w, total * 0.011);
  const h = Math.round(w * 0.57);
  const meia = w / 2;
  for (let lado = 0; lado < 2; lado++) {
    g.save();
    g.translate(lado * meia, ombro);
    g.beginPath();
    g.rect(0, 0, meia, h);
    g.clip();
    const cx = meia / 2;
    g.fillStyle = faixa;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, h * 0.58);
      g.arc(cx, h * 0.58, h * 0.37, a, a + Math.PI / 16);
      g.fill();
    }
    g.beginPath();
    g.arc(cx, h * 0.58, h * 0.225, 0, 7);
    g.fillStyle = claro;
    g.fill();
    frutaPlana(g, s.id, cx, h * 0.58, h * 0.145, base);
    g.fillStyle = base;
    g.fillRect(0, h * 0.825, meia, h);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.save();
    g.translate(cx, h * 0.255);
    g.rotate(-0.1);
    g.font = `${h * 0.235}px ${fonte}`;
    g.lineJoin = "round";
    g.lineWidth = h * 0.055;
    g.strokeStyle = base;
    g.strokeText("Xodó", 0, 0);
    g.fillStyle = claro;
    g.fillText("Xodó", 0, 0);
    g.restore();
    g.fillStyle = claro;
    g.font = `700 ${h * 0.04}px system-ui, sans-serif`;
    g.fillText("REFRIGERANTE DE", cx, h * 0.882);
    g.font = `${h * 0.084}px ${fonte}`;
    g.fillText(s.nome, cx, h * 0.967);
    // lateral: volume e código, como numa lata de mercado
    g.save();
    g.translate(meia - h * 0.045, h * 0.5);
    g.rotate(-Math.PI / 2);
    g.font = `700 ${h * 0.034}px system-ui, sans-serif`;
    g.fillText("350 ml  ·  beba bem gelado", 0, 0);
    g.restore();
    if (lado) {
      g.fillStyle = claro;
      g.fillRect(h * 0.02, h * 0.62, h * 0.075, h * 0.17);
      g.fillStyle = "#17120c";
      const az = sorteio(91);
      for (let y = h * 0.632; y < h * 0.778; ) {
        const e = h * (0.0016 + az() * 0.0042);
        g.fillRect(h * 0.028, y, h * 0.059, e);
        y += e + h * (0.0018 + az() * 0.003);
      }
    }
    g.restore();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = RepeatWrapping;
  return t;
}

/**
 * Água na lata. Vermelho e verde: inclinação da gota; azul: onde há gota; alfa: névoa fina do gelado.
 * O material usa isto para entortar o rótulo dentro de cada gota, como água de verdade faz.
 */
export function gotas(w: number) {
  const h = Math.round(w * PROPORCAO);
  const d = new Uint8Array(w * h * 4);
  const az = sorteio(7);
  const e = w / 2048;
  for (let i = 0; i < w * h; i++) {
    d[i * 4] = d[i * 4 + 1] = 128;
    d[i * 4 + 3] = 190 + az() * 65;
  }
  const gota = (x: number, y: number, r: number, alonga: number, torta: number) => {
    const ry = r * alonga;
    for (let j = Math.max(0, Math.floor(y - ry - 1)); j <= Math.min(h - 1, y + ry + 1); j++)
      for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) {
        const v = (j - y) / ry;
        const u = (i - x) / (r * (1 + v * torta));
        const q = Math.sqrt(u * u + v * v);
        if (q > 1.06) continue;
        const k = (j * w + (((i % w) + w) % w)) * 4;
        const f = Math.min(1, q) ** 1.6 / Math.max(q, 0.001);
        d[k] = 128 + u * f * 120;
        d[k + 1] = 128 + v * f * 120;
        d[k + 2] = Math.min(255, Math.max(0, ((1.06 - q) / 0.16) * 255));
      }
  };
  // miúdas primeiro, depois os filetes que escorrem e limpam o caminho, por fim as grandes
  for (let i = 0; i < 5200; i++) gota(az() * w, az() * h, (1.1 + az() ** 3 * 2.6) * e, 1, 0);
  for (let i = 0; i < 420; i++) gota(az() * w, az() * h, (3.4 + az() ** 2 * 5) * e, 1.05 + az() * 0.2, 0);
  for (let i = 0; i < 26; i++) {
    let x = az() * w;
    const fim = (0.06 + az() * 0.55) * h;
    const ini = Math.min(h - 2, fim + (0.08 + az() * 0.3) * h);
    const r = (3.6 + az() * 3.4) * e;
    for (let y = Math.floor(ini); y > fim; y--) {
      x += Math.sin(y * 0.021 + i) * 0.16 * e;
      const l = r * (0.55 + 0.35 * (1 - (y - fim) / (ini - fim)));
      for (let q = Math.floor(x - l * 1.6); q <= x + l * 1.6; q++) {
        const k = (y * w + (((q % w) + w) % w)) * 4;
        d[k] = d[k + 1] = 128;
        d[k + 2] = 0;
        d[k + 3] = 0;
      }
      if (az() < 0.012 / e) gota(x, y, r * (0.3 + az() * 0.3), 1.3, 0);
    }
    gota(x, fim, r * 1.5, 1.45, -0.22);
  }
  for (let i = 0; i < 70; i++) gota(az() * w, az() * h, (8 + az() ** 2 * 9) * e, 1.08 + az() * 0.22, -0.1);
  const t = new DataTexture(d, w, h);
  t.wrapS = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
