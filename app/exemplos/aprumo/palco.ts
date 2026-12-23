import { peca, type Item, type Look, type Lugar, type Pessoa } from "./dados";
import { caixaDe, foto, QUADRO, soltaDe, vaoDe } from "./fotos";

export type Hora = "manha" | "tarde" | "noite";
type Px = { x: number; y: number };
/** Centro do corpo, chão e altura do quadro da foto, em pixels da página. */
export type Medida = { cx: number; by: number; h: number };

export type Opcoes = {
  leve: boolean;
  pessoa: Pessoa;
  look: Look;
  medir: () => Medida;
  /** Altura da arara embaixo do palco no celular: a pessoa não passa por cima dela. */
  rodape: () => number;
};

/** Do corpo para fora. O calçado vem antes da calça, que cai por cima do cano. */
export const CAMADAS: Lugar[] = ["pes", "baixo", "cima", "inteiro", "casaco"];
const COLS = 13;
const LINS = 19;
const NOS = COLS * LINS;

type Textura = { t: WebGLTexture; mapa: Uint8Array; ml: number; ma: number };
type Fotos = [Textura, Textura | null, Textura | null];
type Fase = "mao" | "indo" | "vestida" | "voltando";
type Pano = {
  id: string;
  lugar: Lugar;
  cor: string;
  tex: Textura;
  apaga: Textura | null;
  /** a peça no ar, sem mão nem cabelo de quem veste */
  solta: Textura | null;
  antes: Textura | null;
  troca: number;
  /** caixa da peça dentro da foto */
  c: readonly [number, number, number, number];
  /** nós em pixels da foto */
  p: Float32Array;
  v: Float32Array;
  luz: Float32Array;
  fase: Fase;
  t: number;
  espera: number;
  escala: number;
  casa: Px | null;
  buf: WebGLBuffer;
  vao: WebGLVertexArrayObject;
};

const VERT = `#version 300 es
in vec2 aP; in vec2 aU; in float aL;
uniform vec4 uT; uniform vec2 uTela; uniform vec3 uVida; uniform vec4 uFig; uniform float uSolto; uniform float uBarra;
out vec2 vU; out float vL; out float vX;
void main(){
  vec2 p = aP;
  // a pessoa respira e muda o peso de lado: tudo o que está vestido acompanha
  float h = clamp((uFig.y - p.y) / uFig.z, 0., 1.1);
  float tronco = smoothstep(.5,.72,h) * (1. - smoothstep(.8,.9,h));
  vec2 d = vec2(uVida.x * h * h * 3.4, 0.);
  d.x += (p.x - uFig.x) * tronco * uVida.y * .0052;
  d.y -= smoothstep(.5,.8,h) * uVida.y * 1.5;
  d.x += uBarra * aU.y * aU.y * uVida.z;
  p += d * (1. - uSolto);
  vec2 q = uT.xy + p * uT.z;
  vX = q.x;
  gl_Position = vec4(q.x / uTela.x * 2. - 1., 1. - q.y / uTela.y * 2., 0., 1.);
  vU = aU; vL = aL;
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vU; in float vL; in float vX;
uniform sampler2D uA; uniform sampler2D uB; uniform float uTroca; uniform vec3 uCor; uniform float uAlfa; uniform float uSombra; uniform vec2 uCorte;
out vec4 o;
void main(){
  float k = uAlfa;
  if (uCorte.y != 0.) k *= smoothstep(-26., 26., (vX - uCorte.x) * uCorte.y);
  if (uSombra > 0.) { o = vec4(0., 0., 0., textureLod(uA, vU, 4.3).a * uSombra * k); return; }
  vec4 c = texture(uA, vU);
  if (uTroca < 1.) {
    float f = smoothstep(0., .22, uTroca * 1.22 - vU.y);
    c = mix(texture(uB, vU), c, f);
  }
  o = vec4(c.rgb * uCor * vL, c.a) * k;
}`;

const LUZES: Record<Hora, [number, number, number]> = { manha: [1, 1, 1], tarde: [1.02, 0.93, 0.8], noite: [0.88, 0.79, 0.7] };
const suave = (x: number) => {
  const f = Math.min(1, Math.max(0, x));
  return f * f * (3 - 2 * f);
};

export function criarPalco(cx: HTMLElement, op: Opcoes) {
  const tela = document.createElement("canvas");
  const contexto = tela.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!contexto) return null;
  const gl = contexto;

  // ---------- programa
  const parte = (tipo: number, fonte: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, parte(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, parte(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, "aP");
  gl.bindAttribLocation(prog, 1, "aU");
  gl.bindAttribLocation(prog, 2, "aL");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const u = Object.fromEntries(["uT", "uTela", "uVida", "uFig", "uSolto", "uBarra", "uA", "uB", "uTroca", "uCor", "uAlfa", "uSombra", "uCorte"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1i(u.uA, 0);
  gl.uniform1i(u.uB, 1);
  gl.enable(gl.BLEND);

  // ---------- malha comum
  const uv = new Float32Array(NOS * 2);
  for (let i = 0; i < NOS; i++) uv.set([(i % COLS) / (COLS - 1), Math.floor(i / COLS) / (LINS - 1)], i * 2);
  const idx: number[] = [];
  for (let y = 0; y < LINS - 1; y++)
    for (let x = 0; x < COLS - 1; x++) {
      const a = y * COLS + x;
      idx.push(a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS);
    }
  const bufUv = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, bufUv);
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  const bufIdx = gl.createBuffer()!;
  const malha = () => {
    const vao = gl.createVertexArray()!;
    const buf = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, NOS * 12, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 12, 8);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufUv);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
    gl.bindVertexArray(null);
    return { vao, buf };
  };
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const pacote = new Float32Array(NOS * 3);
  const enviar = (buf: WebGLBuffer, p: Float32Array, luz: Float32Array | null) => {
    for (let i = 0; i < NOS; i++) {
      pacote[i * 3] = p[i * 2];
      pacote[i * 3 + 1] = p[i * 2 + 1];
      pacote[i * 3 + 2] = luz ? luz[i] : 1;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pacote);
  };
  const repouso = (c: readonly number[]) => {
    const p = new Float32Array(NOS * 2);
    for (let i = 0; i < NOS; i++) {
      p[i * 2] = c[0] + uv[i * 2] * c[2];
      p[i * 2 + 1] = c[1] + uv[i * 2 + 1] * c[3];
    }
    return p;
  };

  // ---------- fotos
  const guardadas = new Map<string, Promise<Textura>>();
  let morto = false;
  const amostra = document.createElement("canvas");
  const textura = (url: string) => {
    let p = guardadas.get(url);
    if (!p) {
      p = (async () => {
        const r = await fetch(url);
        if (!r.ok) throw new Error(url);
        const img = await createImageBitmap(await r.blob(), { premultiplyAlpha: "premultiply" });
        if (morto) throw new Error("fim");
        const t = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        // um mapa pequeno do contorno, para saber em que peça o dedo tocou
        const ml = Math.max(1, Math.round(img.width / 8));
        const ma = Math.max(1, Math.round(img.height / 8));
        amostra.width = ml;
        amostra.height = ma;
        const g = amostra.getContext("2d", { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, ml, ma);
        const d = g.getImageData(0, 0, ml, ma).data;
        const mapa = new Uint8Array(ml * ma);
        for (let i = 0; i < mapa.length; i++) mapa[i] = d[i * 4 + 3];
        img.close();
        return { t, mapa, ml, ma };
      })();
      p.catch(() => guardadas.delete(url));
      guardadas.set(url, p);
    }
    return p;
  };

  /** A foto da peça, o contorno do que ela esconde e a peça solta. */
  const roupa = (q: Pessoa, i: Item): Promise<Fotos> => Promise.all([textura(foto(q, i)), textura(vaoDe(q, i.id)), noAr(q, i)]);
  const vestida = (q: Pessoa, i: Item): Promise<Fotos> => Promise.all([textura(foto(q, i)), textura(vaoDe(q, i.id)), null]);
  const noAr = (q: Pessoa, i: Item) => (peca(i.id).lugar === "pes" ? null : textura(soltaDe(q, i)).catch(() => null));

  // ---------- pessoa e peças
  type Gente = { id: Pessoa; base: Textura; panos: Map<Lugar, Pano> };
  const corpo = malha();
  enviar(corpo.buf, repouso([0, 0, QUADRO.w, QUADRO.h]), null);
  let gente: Gente | null = null;
  let saindo: Gente | null = null;
  let virada = 1;
  let quem = op.pessoa;
  /** peças no ar: na mão, ou voltando para a arara */
  const soltas = new Set<Pano>();
  let naMao: Pano | null = null;
  let mira = { x: 0, y: 0 };
  let largura = 1;
  let altura = 1;
  let dpr = 1;
  let rodape = 0;
  let m = op.medir();
  const k = () => m.h / QUADRO.h;
  const origem = () => ({ x: m.cx - QUADRO.cx * k(), y: m.by - QUADRO.chao * k() });
  const daTela = (p: Px) => {
    const o = origem();
    return { x: (p.x - o.x) / k(), y: (p.y - o.y) / k() };
  };

  const novoPano = (id: string, cor: string, [tex, apaga, solta]: Fotos, q: Pessoa): Pano => {
    const c = caixaDe(q, id);
    return { id, lugar: peca(id).lugar, cor, tex, apaga, solta, antes: null, troca: 1, c, p: repouso(c), v: new Float32Array(NOS * 2), luz: new Float32Array(NOS).fill(1), fase: "vestida", t: 9, espera: 0, escala: 1, casa: null, ...malha() };
  };
  const pronto = (p: Pano) => enviar(p.buf, p.p, p.luz);
  const jogarFora = (p: Pano) => {
    gl.deleteBuffer(p.buf);
    gl.deleteVertexArray(p.vao);
    soltas.delete(p);
  };
  /** Ponto por onde a peça é segurada: o alto dela, no meio. */
  const pega = (p: Pano) => ({ x: p.c[0] + p.c[2] / 2, y: p.c[1] + p.c[3] * (p.lugar === "pes" ? 0.4 : 0.05) });
  const miniatura = (p: Pano) => {
    // na arara a peça tem cerca de um terço do tamanho do corpo
    const alvo = Math.min(76 / (p.c[2] * k()), 80 / (p.c[3] * k()), 0.8);
    return alvo;
  };
  const colocarEm = (p: Pano, em: Px, e: number) => {
    const g = pega(p);
    for (let i = 0; i < NOS; i++) {
      p.p[i * 2] = em.x + (p.c[0] + uv[i * 2] * p.c[2] - g.x) * e;
      p.p[i * 2 + 1] = em.y + (p.c[1] + uv[i * 2 + 1] * p.c[3] - g.y) * e;
    }
    p.v.fill(0);
    p.escala = e;
  };

  // ---------- o pano
  const cedeDe: Record<Lugar, number> = { pes: 0.15, baixo: 0.8, cima: 0.8, inteiro: 1, casaco: 0.75 };
  let velMira = { x: 0, y: 0 };
  let giro = 0;
  let vGiro = 0;
  const animarPano = (p: Pano, dt: number) => {
    p.t += dt;
    const g = pega(p);
    const cede = cedeDe[p.lugar];
    const vindo = p.fase === "indo";
    if (p.fase === "vestida") return;
    if (p.fase === "indo" && p.t < 0) return;
    const alvoE = p.fase === "voltando" ? miniatura(p) : 1;
    p.escala += (alvoE - p.escala) * Math.min(1, dt * (p.fase === "voltando" ? 7 : 9));
    const cs = Math.cos(giro);
    const sn = Math.sin(giro);
    const casa = p.casa ?? { x: g.x, y: g.y + 900 };
    for (let i = 0; i < NOS; i++) {
      const ux = uv[i * 2];
      const uy = uv[i * 2 + 1];
      const rx = p.c[0] + ux * p.c[2];
      const ry = p.c[1] + uy * p.c[3];
      let ax: number;
      let ay: number;
      let rigidez: number;
      let freio: number;
      if (vindo) {
        // o alto chega primeiro e a barra vem atrás, abrindo e assentando
        const f = suave((p.t - uy * 0.16) / 0.34);
        const abre = (1 - f) * 0.07 + Math.sin(Math.min(1, p.t / 0.8) * Math.PI) * 0.035 * uy * cede;
        ax = rx + (rx - g.x) * abre;
        ay = ry;
        rigidez = 120 + 260 * f;
        freio = 15 + 5 * f - cede * uy * 7;
      } else if (p.fase === "mao") {
        const dx = (rx - g.x) * p.escala;
        const dy = (ry - g.y) * p.escala;
        const q = giro * uy * cede;
        ax = mira.x + dx * cs - dy * sn - q * dy * 0.5;
        ay = mira.y + dx * sn + dy * cs;
        const solto = uy * cede;
        rigidez = 900 - 790 * Math.min(1, solto * 1.25);
        freio = 46 - 38 * Math.min(1, solto * 1.15);
      } else {
        ax = casa.x + (rx - g.x) * p.escala;
        ay = casa.y + (ry - g.y) * p.escala;
        rigidez = 210 - 120 * uy * cede;
        freio = 24 - 8 * uy * cede;
      }
      const j = i * 2;
      p.v[j] += (ax - p.p[j]) * rigidez * dt;
      p.v[j + 1] += (ay - p.p[j + 1]) * rigidez * dt;
      const f = Math.exp(-freio * dt);
      p.v[j] *= f;
      p.v[j + 1] *= f;
    }
    // vizinhos puxam vizinhos: o movimento corre pelo pano como onda
    for (let volta = 0; volta < 2; volta++)
      for (let y = 0; y < LINS; y++)
        for (let x = 0; x < COLS; x++) {
          const i = y * COLS + x;
          let sx = 0;
          let sy = 0;
          let n = 0;
          for (const o of [x > 0 ? i - 1 : -1, x < COLS - 1 ? i + 1 : -1, y > 0 ? i - COLS : -1, y < LINS - 1 ? i + COLS : -1])
            if (o >= 0) {
              sx += p.v[o * 2];
              sy += p.v[o * 2 + 1];
              n++;
            }
          p.v[i * 2] += (sx / n - p.v[i * 2]) * 0.22;
          p.v[i * 2 + 1] += (sy / n - p.v[i * 2 + 1]) * 0.22;
        }
    for (let i = 0; i < NOS * 2; i++) p.p[i] += p.v[i] * dt;
    // dobra que se fecha escurece, a que se abre pega luz
    const largo = (p.c[2] / (COLS - 1)) * p.escala;
    for (let i = 0; i < NOS; i++) {
      const x = i % COLS;
      const a = i - (x ? 1 : 0);
      const b = i + (x < COLS - 1 ? 1 : 0);
      const estica = (p.p[b * 2] - p.p[a * 2]) / ((b - a) * largo) - 1;
      const cai = (p.p[b * 2 + 1] - p.p[a * 2 + 1]) / ((b - a) * largo);
      p.luz[i] = Math.min(1.14, Math.max(0.74, 1 + estica * 0.9 - cai * 0.16));
    }
    if (p.fase === "indo" && p.t > 0.75) {
      let sobra = 0;
      for (let i = 0; i < NOS; i++) sobra = Math.max(sobra, Math.abs(p.v[i * 2]) + Math.abs(p.v[i * 2 + 1]));
      if (p.t > 1.6 || sobra < 5) {
        p.fase = "vestida";
        p.p.set(repouso(p.c));
        p.luz.fill(1);
      }
    }
    if (p.fase === "voltando") {
      const d = Math.hypot(p.p[0] - (casa.x + (p.c[0] - g.x) * p.escala), p.p[1] - (casa.y + (p.c[1] - g.y) * p.escala));
      if ((p.t > 0.3 && d < 5 && p.escala < alvoE * 1.2) || p.t > 0.9) return jogarFora(p);
    }
    pronto(p);
  };

  // ---------- desenho
  let hora: Hora = "manha";
  const cor = [1, 1, 1];
  let relogio = 0;
  let tranco = 0;
  let vTranco = 0;
  let balanco = 0;
  const desenharPano = (p: Pano, alfa: number, sombra: boolean) => {
    gl.bindVertexArray(p.vao);
    gl.uniform1f(u.uSolto, p.fase === "vestida" ? 0 : p.fase === "indo" ? 1 - suave(p.t / 0.7) : 1);
    gl.uniform1f(u.uBarra, p.fase === "vestida" || p.fase === "indo" ? cedeDe[p.lugar] : 0);
    gl.activeTexture(gl.TEXTURE0);
    if (sombra && p.apaga && p !== naMao) {
      // o que a roupa esconde some por baixo dela
      gl.uniform1f(u.uAlfa, p.fase === "indo" ? suave((p.t - 0.24) / 0.22) : 1);
      gl.bindTexture(gl.TEXTURE_2D, p.apaga.t);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.uniform1f(u.uAlfa, alfa);
    const vestindo = p.fase === "vestida" || (p.fase === "indo" && sombra);
    gl.bindTexture(gl.TEXTURE_2D, (vestindo ? p.tex : (p.solta ?? p.tex)).t);
    if (sombra) {
      // sombra só cai onde já existe corpo ou roupa
      gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.uniform1f(u.uSombra, 0.34);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(u.uSombra, 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.uniform1f(u.uTroca, p.antes ? p.troca : 1);
    if (p.antes) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, p.antes.t);
    }
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    gl.uniform1f(u.uTroca, 1);
  };
  const desenharGente = (q: Gente) => {
    const f = QUADRO[q.id];
    gl.uniform4f(u.uFig, QUADRO.cx, QUADRO.chao, QUADRO.chao - f.topo, 0);
    gl.bindVertexArray(corpo.vao);
    gl.uniform1f(u.uSolto, 0);
    gl.uniform1f(u.uBarra, 0);
    gl.uniform1f(u.uAlfa, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, q.base.t);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    for (const l of CAMADAS) {
      const p = q.panos.get(l);
      if (p && !(p.fase === "indo" && p.t < 0.24)) desenharPano(p, 1, true);
    }
    // quem está chegando passa por cima e só depois entra na camada certa
    for (const p of q.panos.values()) if (p.fase === "indo" && p.t >= 0 && p.t < 0.46) desenharPano(p, p.t < 0.24 ? 1 : 1 - (p.t - 0.24) / 0.22, false);
  };
  const desenhar = () => {
    gl.viewport(0, 0, tela.width, tela.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!gente) return;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const o = origem();
    gl.uniform4f(u.uT, o.x, o.y, k(), 0);
    gl.uniform2f(u.uTela, largura, altura);
    gl.uniform3f(u.uVida, Math.sin(relogio * 0.62) * 0.8 + Math.sin(relogio * 0.23) * 0.5, Math.sin(relogio * 1.55) + tranco, balanco);
    gl.uniform3f(u.uCor, cor[0], cor[1], cor[2]);
    gl.uniform1f(u.uSombra, 0);
    gl.scissor(0, Math.round(rodape * dpr), tela.width, tela.height);
    gl.enable(gl.SCISSOR_TEST);
    const meia = QUADRO.w * 0.42 * k();
    const corte = m.cx - meia + 2 * meia * suave(virada);
    if (virada < 1 && saindo) {
      gl.uniform2f(u.uCorte, corte, 1);
      desenharGente(saindo);
      gl.uniform2f(u.uCorte, corte, -1);
      desenharGente(gente);
      gl.uniform2f(u.uCorte, 0, 0);
    } else {
      gl.uniform2f(u.uCorte, 0, 0);
      desenharGente(gente);
    }
    gl.disable(gl.SCISSOR_TEST);
    for (const p of soltas) desenharPano(p, 1, p === naMao);
  };

  // ---------- relógio
  let quadro = 0;
  let antes = 0;
  let ligado = false;
  const laco = (t: number) => {
    quadro = requestAnimationFrame(laco);
    const total = Math.min(0.05, Math.max(0.001, (t - antes) / 1000));
    antes = t;
    m = op.medir();
    const alvo = LUZES[hora];
    for (let i = 0; i < 3; i++) cor[i] += (alvo[i] - cor[i]) * Math.min(1, total * 5);
    if (virada < 1) {
      virada = Math.min(1, virada + total / 0.75);
      if (virada === 1 && saindo) {
        saindo.panos.forEach(jogarFora);
        saindo = null;
      }
    }
    const passos = Math.ceil(total / 0.009);
    const dt = total / passos;
    for (let i = 0; i < passos; i++) {
      relogio += dt;
      vGiro += (-giro * 52 - velMira.x * 0.0085 * 6) * dt;
      vGiro *= Math.exp(-3.4 * dt);
      giro = Math.max(-0.75, Math.min(0.75, giro + vGiro * dt));
      velMira.x *= Math.exp(-9 * dt);
      vTranco += -tranco * 90 * dt;
      vTranco *= Math.exp(-7 * dt);
      tranco += vTranco * dt;
      for (const p of soltas) animarPano(p, dt);
      gente?.panos.forEach((p) => animarPano(p, dt));
    }
    balanco = Math.sin(relogio * 0.9) * 0.9 + tranco * 2.2;
    const muda = (p: Pano) => {
      if (!p.antes) return;
      p.troca += total / 0.5;
      if (p.troca >= 1) p.antes = null;
    };
    gente?.panos.forEach(muda);
    desenhar();
  };
  const ligar = (sim: boolean) => {
    if (sim === ligado) return;
    ligado = sim;
    cancelAnimationFrame(quadro);
    if (!sim) return;
    antes = performance.now();
    quadro = requestAnimationFrame(laco);
  };

  const ajustar = () => {
    largura = cx.clientWidth || 1;
    altura = cx.clientHeight || 1;
    rodape = op.rodape();
    const teto = op.leve ? 2.4e6 : 3.6e6;
    dpr = Math.min(window.devicePixelRatio || 1, op.leve ? 2.5 : 2, Math.sqrt(teto / (largura * altura)));
    tela.width = Math.round(largura * dpr);
    tela.height = Math.round(altura * dpr);
    m = op.medir();
    if (ligado) desenhar();
  };
  const olho = new ResizeObserver(ajustar);
  olho.observe(cx);

  const montarGente = async (q: Pessoa, look: Look): Promise<Gente> => {
    const itens = Object.values(look) as Item[];
    const [base, ts] = await Promise.all([textura(foto(q)), Promise.all(itens.map((i) => vestida(q, i).catch(() => null)))]);
    const g: Gente = { id: q, base, panos: new Map() };
    itens.forEach((i, n) => {
      const tex = ts[n];
      if (!tex) return; // foto que não chegou: a pessoa fica sem essa peça, o provador segue
      const p = novoPano(i.id, i.cor, tex, q);
      pronto(p);
      g.panos.set(p.lugar, p);
      // só serve quando a peça for tirada: não segura a entrada da pessoa
      void noAr(q, i)?.then((t) => {
        if (p.cor === i.cor) p.solta = t;
      });
    });
    return g;
  };
  const embora = (p: Pano, casa: Px | null) => {
    p.fase = "voltando";
    p.t = 0;
    p.casa = casa ? daTela(casa) : null;
    soltas.add(p);
  };

  let vez = 0;
  let desejo = op.look;
  const palco = {
    tela,
    async abrir() {
      gente = await montarGente(quem, op.look);
      if (morto) return;
      cx.append(tela);
      ajustar();
      desenhar();
    },
    /** Leva a roupa da pessoa até o look pedido: o que sai volta para a arara e o que entra vem de lá. */
    async arrumar(look: Look, casaDe: (id: string) => Px | null) {
      desejo = look;
      const n = ++vez;
      const g = gente;
      if (!g) return;
      let ordem = 0;
      const novos: Promise<void>[] = [];
      for (const l of CAMADAS) {
        const tem = g.panos.get(l);
        const quer = look[l];
        if (tem && tem.id !== quer?.id) {
          g.panos.delete(l);
          embora(tem, casaDe(tem.id));
        }
        if (!quer) continue;
        if (tem && tem.id === quer.id) {
          if (tem.cor !== quer.cor)
            novos.push(
              roupa(g.id, quer).then(([tex, , solta]) => {
                if (n !== vez) return;
                tem.antes = tem.tex;
                tem.tex = tex;
                tem.solta = solta;
                tem.cor = quer.cor;
                tem.troca = 0;
              }),
            );
          continue;
        }
        const mao = naMao?.id === quer.id && naMao.cor === quer.cor ? naMao : null;
        if (mao) {
          naMao = null;
          soltas.delete(mao);
          mao.fase = "indo";
          mao.t = 0;
          g.panos.set(l, mao);
          vTranco += 4;
          continue;
        }
        const atraso = ordem++ * 0.11;
        novos.push(
          roupa(g.id, quer).then((tex) => {
            if (n !== vez || gente !== g || g.panos.has(l)) return;
            const p = novoPano(quer.id, quer.cor, tex, g.id);
            const casa = casaDe(quer.id);
            if (casa) colocarEm(p, daTela(casa), miniatura(p));
            p.fase = "indo";
            p.t = -atraso;
            pronto(p);
            g.panos.set(l, p);
            vTranco += 2.5;
          }),
        );
      }
      await Promise.allSettled(novos);
    },
    quem: () => quem,
    async pessoa(q: Pessoa, look: Look, casaDe: (id: string) => Px | null) {
      desejo = look;
      if (q === quem) return;
      quem = q;
      vez++;
      const nova = await montarGente(q, look);
      if (quem !== q || morto) return;
      saindo?.panos.forEach(jogarFora);
      saindo = gente;
      gente = nova;
      virada = 0;
      // mexeram no look enquanto as fotos chegavam
      if (desejo !== look) await palco.arrumar(desejo, casaDe);
    },
    /** Tira a peça da arara. Devolve uma função que prende a peça na mão, se ainda fizer sentido. */
    async pegar(id: string, c: string, p: Px) {
      const tex = await roupa(quem, { id, cor: c });
      return () => {
        if (morto) return false;
        if (naMao) embora(naMao, null);
        const pano = novoPano(id, c, tex, quem);
        mira = daTela(p);
        velMira = { x: 0, y: 0 };
        giro = 0;
        vGiro = 0;
        colocarEm(pano, mira, miniatura(pano));
        pano.fase = "mao";
        pronto(pano);
        naMao = pano;
        soltas.add(pano);
        return true;
      };
    },
    mover(p: Px) {
      const n = daTela(p);
      velMira.x += (n.x - mira.x) * 1.6;
      mira = n;
    },
    devolver(casa: Px | null) {
      if (!naMao) return;
      embora(naMao, casa);
      naMao = null;
    },
    /** Peça que está debaixo do dedo. */
    qual(p: Px) {
      const f = daTela(p);
      for (const l of [...CAMADAS].reverse()) {
        const x = gente?.panos.get(l);
        if (!x) continue;
        const a = (f.x - x.c[0]) / x.c[2];
        const b = (f.y - x.c[1]) / x.c[3];
        if (a < 0 || b < 0 || a >= 1 || b >= 1) continue;
        if (x.tex.mapa[Math.floor(b * x.tex.ma) * x.tex.ml + Math.floor(a * x.tex.ml)] > 110) return x.id;
      }
      return null;
    },
    luz(h: Hora) {
      hora = h;
    },
    adiantar(itens: Item[]) {
      itens.forEach((i) => void roupa(quem, i).catch(() => {}));
    },
    ativo: ligar,
    destruir() {
      morto = true;
      ligar(false);
      olho.disconnect();
      tela.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
  return palco;
}
export type Palco = NonNullable<ReturnType<typeof criarPalco>>;
