import { abertura, corpoDe, dobrar, fenda, punho, type Dobra, type Folga } from "./corpo";
import { peca, type Item, type Look, type Lugar, type Pessoa } from "./dados";
import { caixaDe, foto, QUADRO, RAIZ, soltaDe, vaoDe } from "./fotos";
import { folgaDe, moldeDe, type Medidas } from "./tamanho";

export type Hora = "manha" | "tarde" | "noite";
type Px = { x: number; y: number };
/** Centro do corpo, chão e altura do quadro da foto, em pixels da página. */
export type Medida = { cx: number; by: number; h: number };

export type Opcoes = {
  leve: boolean;
  /** movimento reduzido: nada balança nem voa, o desenho só muda quando a pessoa muda algo */
  parado: boolean;
  pessoa: Pessoa;
  look: Look;
  medidas: Medidas;
  medir: () => Medida;
  /** Altura da arara embaixo do palco no celular: a pessoa não passa por cima dela. */
  rodape: () => number;
  /** O aparelho tirou a placa de vídeo da página (acontece quando falta memória). */
  perdeu: () => void;
};

/** Do corpo para fora. O calçado vem antes da calça, que cai por cima do cano. */
export const CAMADAS: Lugar[] = ["pes", "baixo", "cima", "inteiro", "casaco"];
const COLS = 13;
const LINS = 19;
const NOS = COLS * LINS;
/** Malhas finas do corpo e da roupa já vestida: são elas que acompanham altura, peso e tamanho. */
const FINA = [45, 61] as const;
const CORPO = [73, 101] as const;

type Textura = { t: WebGLTexture; mapa: Uint8Array; ml: number; ma: number; nos?: Nos };
type Fotos = [Textura, Textura | null, Textura | null];
type Fase = "mao" | "indo" | "vestida" | "voltando";
type Malha = { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number; idx: WebGLBuffer; uv: Float32Array };
/**
 * Os nós que têm foto por perto: o resto da malha é vazio e não precisa de conta.
 * `poucos` é um a cada dois em cada direção, com os vizinhos que faltam em `meios`: [nó, vizinho, vizinho].
 */
type Nos = { todos: Uint16Array; poucos: Uint16Array; meios: Uint16Array };
type Fixa = Malha & { p: Float32Array; nos: Nos };
type Pano = {
  id: string;
  lugar: Lugar;
  cor: string;
  tam?: string;
  /** sobra ou falta de tecido que está na tela, a caminho da que o tamanho pede */
  folga: Folga;
  /** para que corpo e tamanho a folga já chegou */
  certo: { m: Medidas; tam?: string } | null;
  /** a peça vestida neste corpo, na malha fina */
  fixa: Fixa;
  /** a mesma peça sem apertar: apaga do corpo a beirada que a peça apertada deixa de cobrir */
  larga: Fixa | null;
  /** o contorno do que ela esconde, preso ao corpo e não ao tecido */
  sombra: Fixa;
  /** calça e bermuda param na linha da mão, que fica na frente delas */
  recorte: Float32Array | null;
  /** os nós do pano parado no corpo de agora, em pixels da foto */
  casca: Float32Array;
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
  mole: Malha;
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
uniform sampler2D uC; uniform vec4 uPregaEm; uniform vec2 uPrega; uniform vec2 uFenda; uniform vec2 uRecua; uniform vec4 uApaga; uniform vec2 uMiolo;
out vec4 o;
void main(){
  float k = uAlfa;
  if (uCorte.y != 0.) k *= smoothstep(-26., 26., (vX - uCorte.x) * uCorte.y);
  float luz = vL;
  if (uFenda.x != 0.) {
    // corpo: vL é a distância até a linha entre o quadril e a mão
    luz = 1.;
    k *= clamp(.5 + (vL * uFenda.x + (uFenda.x < 0. ? 1.2 : 0.) - (vU.y > uRecua.y ? uRecua.x : 0.)) / max(fwidth(vL), 1e-4), 0., 1.) * smoothstep(uFenda.y - .012, uFenda.y, vU.y);
  }
  if (uSombra > 0.) { o = vec4(0., 0., 0., textureLod(uA, vU, 4.3).a * uSombra * k); return; }
  vec4 c = texture(uA, vU);
  if (uApaga.x > 0.) {
    // para dar lugar à peça apertada sai tudo que ela esconderia, com uma beirada a mais, menos junto da barra e da manga, que sobem
    bool largo = vU.y > uApaga.z && vU.y < uApaga.w;
    vec2 acima = vU + vec2(0., uApaga.x);
    float a = largo ? min(1., textureLod(uA, vU, 2.).a * 2.4) : c.a;
    if (vU.y > uApaga.y) a = min(a, largo ? min(1., textureLod(uA, acima, 2.).a * 2.4) : texture(uA, acima).a);
    // a gola não aperta
    if (uApaga.y == 0.) k *= smoothstep(uApaga.z, uApaga.z + .03, vU.y);
    // o casaco aberto mostra a peça de dentro no meio
    if (uMiolo.y > 0.) k *= smoothstep(uMiolo.y, uMiolo.y * 1.15, abs(vU.x - uMiolo.x)) * (1. - smoothstep(uApaga.w - .04, uApaga.w, vU.y));
    o = vec4(0., 0., 0., smoothstep(.4, .9, a) * k);
    return;
  }
  if (uTroca < 1.) {
    float f = smoothstep(0., .22, uTroca * 1.22 - vU.y);
    c = mix(texture(uB, vU), c, f);
  }
  if (uPrega.y > 0.) {
    // luz e sombra das dobras, tiradas de uma foto de peça apertada ou larga
    vec2 q = clamp(uPregaEm.xy + vU * uPregaEm.zw, .002, .998);
    float g = texture(uC, vec2((q.x + uPrega.x) / 3., q.y)).r * 2.;
    // pano sobrando faz mais sombra do que brilho: brilho forte vira cetim
    if (uPrega.x > .5 && uPrega.x < 1.5) g = min(g, 1. + (g - 1.) * .4);
    c.rgb *= mix(1., g, uPrega.y * (uPrega.x > 1.5 ? 1. : 1. - smoothstep(.49, .565, q.y)));
  }
  o = vec4(min(c.rgb, vec3(c.a)) * uCor * luz, c.a) * k;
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
  let morto = false;
  tela.addEventListener("webglcontextlost", () => !morto && op.perdeu());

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
  const u = Object.fromEntries(["uT", "uTela", "uVida", "uFig", "uSolto", "uBarra", "uA", "uB", "uTroca", "uCor", "uAlfa", "uSombra", "uCorte", "uC", "uPregaEm", "uPrega", "uFenda", "uRecua", "uApaga", "uMiolo"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1i(u.uA, 0);
  gl.uniform1i(u.uB, 1);
  gl.uniform1i(u.uC, 2);
  gl.enable(gl.BLEND);

  // ---------- malhas
  const grade = (cols: number, lins: number) => {
    const n = cols * lins;
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) uv.set([(i % cols) / (cols - 1), Math.floor(i / cols) / (lins - 1)], i * 2);
    const lista: number[] = [];
    for (let y = 0; y < lins - 1; y++)
      for (let x = 0; x < cols - 1; x++) {
        const a = y * cols + x;
        lista.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
      }
    const bufUv = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufUv);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const idx = gl.createBuffer()!;
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(lista), gl.STATIC_DRAW);
    const pacote = new Float32Array(n * 3);
    // os nós sem foto ficam parados: um quadrinho entre eles e a pessoa esticaria a foto, então nem é riscado
    const recortes = new WeakMap<Nos, { idx: WebGLBuffer; n: number }>();
    const soCom = (nos: Nos) => {
      let r = recortes.get(nos);
      if (!r) {
        const tem = new Uint8Array(n);
        for (const i of nos.todos) tem[i] = 1;
        const cheios: number[] = [];
        for (let i = 0; i < lista.length; i += 6) if (tem[lista[i]] && tem[lista[i + 1]] && tem[lista[i + 2]] && tem[lista[i + 4]]) for (let j = i; j < i + 6; j++) cheios.push(lista[j]);
        r = { idx: gl.createBuffer()!, n: cheios.length };
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, r.idx);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(cheios), gl.STATIC_DRAW);
        recortes.set(nos, r);
      }
      return r;
    };
    return {
      uv,
      nova(nos?: Nos): Malha {
        const de = nos ? soCom(nos) : { idx, n: lista.length };
        const vao = gl.createVertexArray()!;
        const buf = gl.createBuffer()!;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, n * 12, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 12, 0);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 12, 8);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufUv);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, de.idx);
        gl.bindVertexArray(null);
        return { vao, buf, n: de.n, idx: de.idx, uv };
      },
      enviar(buf: WebGLBuffer, p: Float32Array, luz: Float32Array | null) {
        for (let i = 0; i < n; i++) {
          pacote[i * 3] = p[i * 2];
          pacote[i * 3 + 1] = p[i * 2 + 1];
          pacote[i * 3 + 2] = luz ? luz[i] : 1;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, pacote);
      },
    };
  };
  const mole = grade(COLS, LINS);
  const fina = grade(...FINA);
  const doCorpo = grade(...CORPO);
  const { uv } = mole;
  const fixa = (g: typeof fina, nos: Nos, c: readonly number[]): Fixa => ({ ...g.nova(nos), p: g.uv.map((v, i) => c[i % 2] + v * c[(i % 2) + 2]), nos });
  /** Os nós que mexem em algum ponto visível da foto, com folga para a sombra borrada em volta. */
  const comFoto = (t: Textura, uvs: Float32Array, [cols, lins]: readonly [number, number]) => {
    const rx = Math.ceil(t.ml / (cols - 1)) + 5;
    const ry = Math.ceil(t.ma / (lins - 1)) + 5;
    // duas passadas, uma por direção: alarga o contorno sem olhar cada vizinho
    const deitado = new Uint8Array(t.mapa.length);
    for (let y = 0; y < t.ma; y++)
      for (let x = 0; x < t.ml; x++) if (t.mapa[y * t.ml + x]) deitado.fill(1, y * t.ml + Math.max(0, x - rx), y * t.ml + Math.min(t.ml, x + rx + 1));
    const nos: number[] = [];
    for (let i = 0; i < uvs.length / 2; i++) {
      const x = Math.round(uvs[i * 2] * (t.ml - 1));
      const y = Math.round(uvs[i * 2 + 1] * (t.ma - 1));
      for (let v = Math.max(0, y - ry); v <= Math.min(t.ma - 1, y + ry); v++)
        if (deitado[v * t.ml + x]) {
          nos.push(i);
          break;
        }
    }
    return Uint16Array.from(nos);
  };
  const separar = (todos: Uint16Array, cols: number): Nos => {
    const poucos = new Set<number>();
    const meios: number[] = [];
    for (const i of todos) {
      const x = (i % cols) % 2;
      const y = Math.floor(i / cols) % 2;
      const passo = x + y * cols;
      if (!passo) poucos.add(i);
      else {
        // no meio de quatro, a diagonal basta: a passagem ali é quase reta
        poucos.add(i - passo).add(i + passo);
        meios.push(i, i - passo, i + passo);
      }
    }
    return { todos, poucos: Uint16Array.from(poucos).sort(), meios: Uint16Array.from(meios) };
  };
  const daPeca = (t: Textura) => (t.nos ??= separar(comFoto(t, fina.uv, FINA), FINA[0]));
  /** Leva cada nó da malha ao lugar dele no corpo de agora. */
  const moldar = (p: Float32Array, uvs: Float32Array, c: readonly number[], dobra: Dobra, nos?: Nos, rapido = false) => {
    const lista = nos && (rapido ? nos.poucos : nos.todos);
    const n = lista ? lista.length : p.length / 2;
    for (let j = 0; j < n; j++) {
      const i = (lista ? lista[j] : j) * 2;
      dobra(c[0] + uvs[i] * c[2], c[1] + uvs[i + 1] * c[3], p, i);
    }
    if (!nos || !rapido) return;
    const { meios } = nos;
    for (let j = 0; j < meios.length; j += 3) {
      const i = meios[j] * 2;
      const a = meios[j + 1] * 2;
      const b = meios[j + 2] * 2;
      p[i] = (p[a] + p[b]) / 2;
      p[i + 1] = (p[a + 1] + p[b + 1]) / 2;
    }
  };
  const riscar = (m: Malha) => gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);

  // ---------- fotos
  const guardadas = new Map<string, Promise<Textura>>();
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

  /** Dobras de tecido apertado e sobrando. Só são buscadas quando alguma peça precisa. */
  let pregas: Textura | null = null;
  let pediu = false;
  const pregar = (p: Pano, g: Gente | null) => {
    const { busto, cintura, quadril } = p.folga;
    const falta = -Math.min(busto, cintura, quadril);
    const sobra = Math.max(busto, cintura, quadril);
    const debaixo = p.lugar === "baixo";
    const perna = moldeDe(g?.id ?? quem, p.id)?.perna;
    // painel da foto: 0 blusa apertada, 1 blusa larga, 2 calça apertada
    const painel = falta > 0 ? (perna ? 2 : 0) : 1;
    const forca = !g || p.fase === "voltando" ? 0 : falta > 0 ? Math.min(0.95, 0.25 + falta / 9) : debaixo ? 0 : Math.min(0.9, sobra / 11);
    if (forca > 0.02 && !pediu) {
      pediu = true;
      textura(`${RAIZ}/pregas.webp`).then(
        (t) => {
          pregas = t;
          assentar();
        },
        () => {},
      );
    }
    gl.uniform2f(u.uPrega, painel, pregas ? forca * chegada(p) : 0);
    if (!pregas || !g) return;
    // as dobras foram fotografadas na Dora: a caixa da mesma peça leva de um corpo ao outro
    const modelo = painel === 2 ? "jeans" : "camiseta";
    const [dx, dy, dw, dh] = caixaDe("dora", modelo);
    const [qx, qy, qw, qh] = caixaDe(g.id, modelo);
    const desce = debaixo && painel === 0 ? 105 : 0;
    gl.uniform4f(u.uPregaEm, (dx + ((p.c[0] - qx) / qw) * dw) / QUADRO.w, (dy - desce + ((p.c[1] - qy) / qh) * dh) / QUADRO.h, ((p.c[2] / qw) * dw) / QUADRO.w, ((p.c[3] / qh) * dh) / QUADRO.h);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, pregas.t);
    gl.activeTexture(gl.TEXTURE0);
  };

  // ---------- pessoa e peças
  type Gente = { id: Pessoa; base: Textura; panos: Map<Lugar, Pano>; medidas: Medidas; abre: number; fixa: Fixa; braco: Fixa; mudou: boolean; /** segundos até refazer a conta inteira */ falta: number };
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

  const novoPano = ({ id, cor, tam }: Item, [tex, apaga, solta]: Fotos, g: Gente): Pano => {
    const c = caixaDe(g.id, id);
    const recorte = moldeDe(g.id, id)?.perna ? distancias(g.id, fina.uv, c) : null;
    const p: Pano = { id, lugar: peca(id).lugar, cor, tam, folga: { ...folgaDe(g.id, g.medidas, { id, cor, tam }) }, certo: null, fixa: fixa(fina, daPeca(tex), c), sombra: fixa(fina, daPeca(apaga ?? tex), c), larga: null, recorte, casca: new Float32Array(NOS * 2), tex, apaga, solta, antes: null, troca: 1, c, p: new Float32Array(NOS * 2), v: new Float32Array(NOS * 2), luz: new Float32Array(NOS).fill(1), fase: "vestida", t: 9, espera: 0, escala: 1, casa: null, mole: mole.nova() };
    moldarPano(p, g);
    p.p.set(p.casca);
    g.mudou = true;
    return p;
  };
  const semAperto = (f: Folga): Folga => ({ busto: Math.max(0, f.busto), cintura: Math.max(0, f.cintura), quadril: Math.max(0, f.quadril), comprimento: f.comprimento - 1 });
  const aperta = (f: Folga) => Math.min(f.busto, f.cintura, f.quadril) < 0;
  const moldarPano = (p: Pano, g: Gente, rapido = false, nua = dobrar(g.id, corpoDe(g.id, g.medidas), g.abre)) => {
    const deFora = g.panos.get("casaco");
    const molde = moldeDe(g.id, p.id);
    // com o casaco já no corpo, a manga de dentro fica dobrada na dele
    if (molde && deFora && deFora !== p && deFora.fase === "vestida") molde.dentro = p.lugar === "cima" || p.lugar === "inteiro";
    const blusa = p.lugar === "baixo" && g.panos.get("cima");
    if (molde && blusa) molde.sob = { barra: moldeDe(g.id, blusa.id)!.barra, folga: blusa.folga };
    const corpo = corpoDe(g.id, g.medidas);
    const dobra = dobrar(g.id, corpo, g.abre, molde && { molde, folga: p.folga });
    moldar(p.casca, uv, p.c, dobra);
    moldar(p.fixa.p, fina.uv, p.c, dobra, p.fixa.nos, rapido);
    fina.enviar(p.fixa.buf, p.fixa.p, p.recorte);
    moldar(p.sombra.p, fina.uv, p.c, nua, p.sombra.nos, rapido);
    fina.enviar(p.sombra.buf, p.sombra.p, null);
    if (molde && aperta(p.folga)) {
      p.larga ??= fixa(fina, p.fixa.nos, p.c);
      moldar(p.larga.p, fina.uv, p.c, dobrar(g.id, corpo, g.abre, { molde: { ...molde, manga: molde.manga && molde.manga + 70 }, folga: semAperto(p.folga) }), p.larga.nos, rapido);
      fina.enviar(p.larga.buf, p.larga.p, null);
    } else {
      soltarMalha(p.larga);
      p.larga = null;
    }
  };
  /** Distância de cada nó até a linha entre o quadril e a mão. */
  const distancias = (q: Pessoa, uvs: Float32Array, c: readonly number[]) => {
    const onde = fenda(q);
    return Float32Array.from({ length: uvs.length / 2 }, (_, i) => onde(c[0] + uvs[i * 2] * c[2], c[1] + uvs[i * 2 + 1] * c[3]));
  };
  const inteira = [0, 0, QUADRO.w, QUADRO.h];
  const longe: Record<Pessoa, Float32Array> = { dora: distancias("dora", doCorpo.uv, inteira), ravi: distancias("ravi", doCorpo.uv, inteira) };
  /** Refaz o corpo e tudo o que está nele: só quando medida, tamanho ou look mudou. */
  const moldarGente = (g: Gente, rapido = false) => {
    g.mudou = false;
    g.falta = rapido ? 0.14 : 0;
    g.abre = 0;
    // quem afasta o braço é a peça de cima que está por fora: apertada, ela segura o que houver embaixo
    const fora = g.panos.get("casaco") ?? g.panos.get("inteiro") ?? g.panos.get("cima");
    const debaixo = g.panos.get("baixo");
    if (fora) g.abre = abertura(fora.folga);
    if (debaixo && !(fora && aperta(fora.folga))) g.abre = Math.max(g.abre, Math.min(12, abertura(debaixo.folga)));
    const corpo = corpoDe(g.id, g.medidas);
    for (const [malha, so] of [[g.fixa, "tronco"], [g.braco, "braco"]] as const) {
      moldar(malha.p, doCorpo.uv, inteira, dobrar(g.id, corpo, g.abre, null, so), malha.nos, rapido);
      doCorpo.enviar(malha.buf, malha.p, longe[g.id]);
    }
    const nua = dobrar(g.id, corpo, g.abre);
    g.panos.forEach((p) => moldarPano(p, g, rapido, nua));
  };
  /** A folga e o corpo andam até o que foi pedido em vez de pular. */
  const chegar = (g: Gente, dt: number) => {
    const f = op.parado ? 1 : 1 - Math.exp(-dt * 11);
    for (const p of g.panos.values()) {
      if (p.certo?.m === g.medidas && p.certo.tam === p.tam) continue;
      const alvo = folgaDe(g.id, g.medidas, p);
      let andando = false;
      for (const e of ["busto", "cintura", "quadril", "comprimento"] as const) {
        const falta = alvo[e] - p.folga[e];
        if (!falta) continue;
        p.folga[e] = Math.abs(falta) < 0.08 ? alvo[e] : p.folga[e] + falta * f;
        andando ||= p.folga[e] !== alvo[e];
        g.mudou = true;
      }
      p.certo = andando ? null : { m: g.medidas, tam: p.tam };
    }
    // no celular, enquanto o corpo muda a conta é feita em um a cada quatro nós; parou, refaz inteira
    if (g.mudou) moldarGente(g, op.leve && !op.parado);
    else if (g.falta && (g.falta -= dt) <= 0) moldarGente(g);
  };
  const pronto = (p: Pano) => mole.enviar(p.mole.buf, p.p, p.luz);
  const soltarMalha = (x: Malha | null) => {
    if (!x) return;
    gl.deleteBuffer(x.buf);
    gl.deleteVertexArray(x.vao);
  };
  const jogarFora = (p: Pano) => {
    [p.mole, p.fixa, p.larga, p.sombra].forEach(soltarMalha);
    soltas.delete(p);
  };
  const dispensar = (g: Gente | null) => {
    g?.panos.forEach(jogarFora);
    soltarMalha(g?.fixa ?? null);
    soltarMalha(g?.braco ?? null);
  };
  /** Ponto por onde a peça é segurada: o alto dela, no meio. */
  const pega = (p: Pano) => {
    const i = (Math.round((LINS - 1) * (p.lugar === "pes" ? 0.4 : 0.05)) * COLS + (COLS - 1) / 2) * 2;
    return { x: p.casca[i], y: p.casca[i + 1] };
  };
  const miniatura = (p: Pano) => {
    // na arara a peça tem cerca de um terço do tamanho do corpo
    const alvo = Math.min(76 / (p.c[2] * k()), 80 / (p.c[3] * k()), 0.8);
    return alvo;
  };
  const colocarEm = (p: Pano, em: Px, e: number) => {
    const g = pega(p);
    for (let i = 0; i < NOS; i++) {
      p.p[i * 2] = em.x + (p.casca[i * 2] - g.x) * e;
      p.p[i * 2 + 1] = em.y + (p.casca[i * 2 + 1] - g.y) * e;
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
      const uy = uv[i * 2 + 1];
      const rx = p.casca[i * 2];
      const ry = p.casca[i * 2 + 1];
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
        p.luz.fill(1);
        if (p.lugar === "casaco" && gente) gente.mudou = true;
      }
    }
    if (p.fase === "voltando") {
      const d = Math.hypot(p.p[0] - (casa.x + (p.casca[0] - g.x) * p.escala), p.p[1] - (casa.y + (p.casca[1] - g.y) * p.escala));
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
  const chegada = (p: Pano) => (p.fase === "indo" ? suave((p.t - 0.24) / 0.22) : 1);
  /** Apaga a beirada que a peça apertada deixa de cobrir. */
  const apertar = (p: Pano, q: Pessoa, soFora: boolean) => {
    if (!p.larga) return;
    const [x, y, w, h] = p.c;
    gl.bindVertexArray(p.larga.vao);
    gl.bindTexture(gl.TEXTURE_2D, p.tex.t);
    if (p.recorte) gl.uniform4f(u.uApaga, 16 / h, 0.9, 0.06, 1);
    else gl.uniform4f(u.uApaga, 16 / h, 0, Math.max(0, (moldeDe(q, p.id)!.alto - y) / h), (punho(q) - 30 - y) / h);
    // a barra da bermuda não sobe: ela tem que esconder o short de baixo inteiro
    if (p.lugar === "baixo" && moldeDe(q, p.id)!.cobre) gl.uniform4f(u.uApaga, 16 / h, 2, 0.06, 1 - 14 / h);
    if (soFora) gl.uniform2f(u.uMiolo, (QUADRO.cx - x) / w, 100 / w);
    riscar(p.larga);
    gl.uniform4f(u.uApaga, 0, 0, 0, 0);
    gl.uniform2f(u.uMiolo, 0, 0);
  };
  /** O corpo dá lugar à peça antes dela: sai o que ela esconde e, se apertar, a beirada que deixa de cobrir. */
  const abrirLugar = (p: Pano, q: Pessoa) => {
    gl.uniform1f(u.uAlfa, chegada(p));
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    if (p.apaga) {
      gl.bindVertexArray(p.sombra.vao);
      gl.bindTexture(gl.TEXTURE_2D, p.apaga.t);
      riscar(p.sombra);
    }
    apertar(p, q, false);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(u.uAlfa, 1);
  };
  const desenharPano = (p: Pano, alfa: number, sombra: boolean, dono: Gente | null = null) => {
    const malha = p.fase === "vestida" ? p.fixa : p.mole;
    gl.bindVertexArray(malha.vao);
    if (p.recorte && malha === p.fixa) gl.uniform2f(u.uFenda, -1, -1);
    gl.uniform1f(u.uSolto, p.fase === "vestida" ? 0 : p.fase === "indo" ? 1 - suave(p.t / 0.7) : 1);
    gl.uniform1f(u.uBarra, p.fase === "vestida" || p.fase === "indo" ? cedeDe[p.lugar] : 0);
    gl.activeTexture(gl.TEXTURE0);
    if (sombra && p.apaga && p !== naMao && !(p.fase === "vestida" && ["cima", "inteiro", "casaco"].includes(p.lugar))) {
      // o que a roupa esconde some por baixo dela
      gl.uniform1f(u.uAlfa, chegada(p));
      gl.bindTexture(gl.TEXTURE_2D, p.apaga.t);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      riscar(malha);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.uniform1f(u.uAlfa, alfa);
    const vestindo = p.fase === "vestida" || (p.fase === "indo" && sombra);
    gl.bindTexture(gl.TEXTURE_2D, (vestindo ? p.tex : (p.solta ?? p.tex)).t);
    if (sombra) {
      // sombra só cai onde já existe corpo ou roupa
      gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.uniform1f(u.uSombra, 0.34);
      riscar(malha);
      gl.uniform1f(u.uSombra, 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.uniform1f(u.uTroca, p.antes ? p.troca : 1);
    if (p.antes) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, p.antes.t);
    }
    if (vestindo) pregar(p, dono);
    riscar(malha);
    gl.uniform2f(u.uPrega, 0, 0);
    gl.uniform2f(u.uFenda, 0, 0);
    gl.uniform1f(u.uTroca, 1);
  };
  /** Um lado da fenda do corpo, da altura `desde` para baixo. */
  const pele = (q: Gente, malha: Malha, lado: number, desde: number) => {
    gl.bindVertexArray(malha.vao);
    gl.uniform1f(u.uSolto, 0);
    gl.uniform1f(u.uBarra, 0);
    gl.uniform1f(u.uAlfa, 1);
    gl.uniform2f(u.uFenda, lado, desde);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, q.base.t);
    riscar(malha);
    gl.uniform2f(u.uFenda, 0, 0);
  };
  const desenharGente = (q: Gente) => {
    gl.uniform4f(u.uFig, QUADRO.cx, QUADRO.chao, (q.medidas.altura / 100) * (QUADRO.h / QUADRO.metros), 0);
    // o que sobra dos dedos do lado do quadril some quando há roupa ali
    const saia = q.panos.get("baixo") ?? q.panos.get("inteiro");
    if (saia) gl.uniform2f(u.uRecua, 12 * chegada(saia), punho(q.id) / QUADRO.h);
    pele(q, q.fixa, -1, -1);
    gl.uniform2f(u.uRecua, 0, 0);
    pele(q, q.braco, 1, -1);
    q.panos.forEach((p) => !(p.fase === "indo" && p.t < 0.24) && abrirLugar(p, q.id));
    for (const l of CAMADAS) {
      const p = q.panos.get(l);
      if (p && !(p.fase === "indo" && p.t < 0.24)) {
        if (l === "casaco") {
          // casaco apertado também espreme a manga da peça de dentro
          gl.uniform1f(u.uSolto, 0);
          gl.uniform1f(u.uAlfa, chegada(p));
          gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
          apertar(p, q.id, true);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        }
        desenharPano(p, 1, true, q);
      }
      // a mão fica na frente da calça, da bermuda e da saia
      if (p && l === "baixo") pele(q, q.braco, 1, punho(q.id) / QUADRO.h);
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
    if (op.parado) gl.uniform3f(u.uVida, 0, 0, 0);
    else gl.uniform3f(u.uVida, Math.sin(relogio * 0.62) * 0.8 + Math.sin(relogio * 0.23) * 0.5, Math.sin(relogio * 1.55) + tranco, balanco);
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
        dispensar(saindo);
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
    if (gente) chegar(gente, total);
    desenhar();
  };
  const ligar = (sim: boolean) => {
    if (sim === ligado || op.parado) return;
    ligado = sim;
    cancelAnimationFrame(quadro);
    if (!sim) return;
    antes = performance.now();
    quadro = requestAnimationFrame(laco);
  };

  /** Sem animação: põe tudo no lugar final e desenha uma vez. */
  const assentar = () => {
    if (!op.parado || !gente || morto) return;
    m = op.medir();
    cor.splice(0, 3, ...LUZES[hora]);
    chegar(gente, 1);
    desenhar();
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
    else assentar();
  };
  const olho = new ResizeObserver(ajustar);
  olho.observe(cx);

  const montarGente = async (q: Pessoa, look: Look): Promise<Gente> => {
    const itens = Object.values(look) as Item[];
    const [base, ts] = await Promise.all([textura(foto(q)), Promise.all(itens.map((i) => vestida(q, i).catch(() => null)))]);
    const nos = comFoto(base, doCorpo.uv, CORPO);
    // cada lado da fenda só usa os nós dele e uma beirada do outro
    const lado = (l: number) => separar(nos.filter((i) => longe[q][i] * l > -60), CORPO[0]);
    const g: Gente = { id: q, base, panos: new Map(), medidas, abre: 0, fixa: fixa(doCorpo, lado(-1), inteira), braco: fixa(doCorpo, lado(1), inteira), mudou: true, falta: 0 };
    itens.forEach((i, n) => {
      const tex = ts[n];
      if (!tex) return; // foto que não chegou: a pessoa fica sem essa peça, o provador segue
      const p = novoPano(i, tex, g);
      pronto(p);
      g.panos.set(p.lugar, p);
      // só serve quando a peça for tirada: não segura a entrada da pessoa
      void noAr(q, i)?.then((t) => {
        if (p.cor === i.cor) p.solta = t;
      });
    });
    moldarGente(g);
    return g;
  };
  const embora = (p: Pano, casa: Px | null) => {
    if (op.parado) return jogarFora(p);
    if (p.fase === "vestida") {
      p.p.set(p.casca);
      p.luz.fill(1);
    }
    p.fase = "voltando";
    p.t = 0;
    p.casa = casa ? daTela(casa) : null;
    soltas.add(p);
  };

  let vez = 0;
  let desejo = op.look;
  let medidas = op.medidas;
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
          g.mudou = true;
          embora(tem, casaDe(tem.id));
        }
        if (!quer) continue;
        if (tem && tem.id === quer.id) {
          tem.tam = quer.tam;
          if (tem.cor !== quer.cor)
            novos.push(
              roupa(g.id, quer).then(([tex, , solta]) => {
                if (n !== vez) return;
                tem.antes = op.parado ? null : tem.tex;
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
          mao.tam = quer.tam;
          g.mudou = true;
          mao.t = 0;
          g.panos.set(l, mao);
          vTranco += 4;
          continue;
        }
        const atraso = ordem++ * 0.11;
        novos.push(
          roupa(g.id, quer).then((tex) => {
            if (n !== vez || gente !== g || g.panos.has(l)) return;
            const p = novoPano(quer, tex, g);
            g.panos.set(l, p);
            if (op.parado) return;
            const casa = casaDe(quer.id);
            if (casa) colocarEm(p, daTela(casa), miniatura(p));
            p.fase = "indo";
            p.t = -atraso;
            pronto(p);
            vTranco += 2.5;
          }),
        );
      }
      assentar();
      await Promise.allSettled(novos);
      assentar();
    },
    /** O corpo de quem está provando mudou de medida. */
    medidas(x: Medidas) {
      medidas = x;
      // a pessoa nova ainda está chegando: as medidas são dela, não de quem sai
      if (!gente || gente.id !== quem) return;
      gente.medidas = x;
      gente.mudou = true;
      assentar();
    },
    redesenhar: assentar,
    quem: () => quem,
    async pessoa(q: Pessoa, look: Look, corpo: Medidas, casaDe: (id: string) => Px | null) {
      desejo = look;
      if (q === quem) return;
      quem = q;
      medidas = corpo;
      vez++;
      const nova = await montarGente(q, look);
      if (quem !== q || morto) return;
      if (nova.medidas !== medidas) Object.assign(nova, { medidas, mudou: true });
      dispensar(saindo);
      saindo = gente;
      gente = nova;
      virada = 0;
      if (op.parado) {
        virada = 1;
        dispensar(saindo);
        saindo = null;
        assentar();
      }
      // mexeram no look enquanto as fotos chegavam
      if (desejo !== look) await palco.arrumar(desejo, casaDe);
    },
    /** Tira a peça da arara. Devolve uma função que prende a peça na mão, se ainda fizer sentido. */
    async pegar(i: Item, p: Px) {
      const q = quem;
      const tex = await roupa(q, i);
      return () => {
        if (morto || op.parado || gente?.id !== q) return false;
        if (naMao) embora(naMao, null);
        const pano = novoPano(i, tex, gente);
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
        // o nó mais perto do dedo diz que ponto da foto está ali
        const { p: nos } = x.fixa;
        let perto = 26 * 26;
        let n = -1;
        for (let i = 0; i < nos.length; i += 2) {
          const d = (nos[i] - f.x) ** 2 + (nos[i + 1] - f.y) ** 2;
          if (d < perto) {
            perto = d;
            n = i;
          }
        }
        if (n < 0) continue;
        const a = Math.min(0.999, fina.uv[n]);
        const b = Math.min(0.999, fina.uv[n + 1]);
        if (x.tex.mapa[Math.floor(b * x.tex.ma) * x.tex.ml + Math.floor(a * x.tex.ml)] > 110) return x.id;
      }
      return null;
    },
    luz(h: Hora) {
      hora = h;
      assentar();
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
