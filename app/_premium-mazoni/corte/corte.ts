import * as THREE from "three";
import { criaUniformes, MapaCorte, Mechas, passosCabelo, passosMateriais, type CampoCabelo } from "./cabelo";
import { CAIXA_LOGO, medeDesenho, passosMedida, pontoDoCaminho } from "./desenho";
import { passosEstudio } from "./estudio";
import { emFatias, type Passos } from "./fatia";
import { curva, limita, mistura, sorteio, suave } from "./geo";
import { passosMaquina } from "./maquina";
import { SomMotor } from "./som";
import { altoDoFio, ALTURA_PENTE, ALT_MAX, alturaBase, COMP, normalBase, RZ, tocaBase } from "./superficie";
import type { CorteControle, CorteEstado, Peca, PecaContexto, Pente, ZonaDesenho } from "./tipos";

/**
 * "Passe a máquina": um morro de cabelo que se corta de verdade. A altura de cada ponto mora
 * num mapa (textura); a máquina rebaixa o mapa e a placa de vídeo faz o resto.
 */

/** `passe`: o primeiro corte, preso à rolagem da página */
type Modo = "passe" | "espera" | "mao" | "demo" | "desenho";

interface Descartavel {
  dispose(): void;
}

interface PontoDesenho {
  indice: Uint32Array;
  tempo: Uint8Array;
  altura: Uint8Array;
  dentro: Uint8Array;
  /** altura mínima do pelo em volta do desenho, por ponto do mapa: é ela que faz o desenho aparecer */
  cama: Uint8Array;
  /** primeira e última linha da cama */
  faixa: readonly [number, number];
}

/** risco já feito quando a cena chega: pente e pontos da tela (x, y) */
type Risco = readonly [Pente, ...ReadonlyArray<readonly [number, number]>];
/** [instante, x, y da tela, pente do trecho que sai daqui]. Sem pente: o que a pessoa escolheu. `null`: vai por cima, sem cortar */
type Parada = readonly [number, number, number, (Pente | null)?];

interface Roteiro {
  /** nuca e lateral raspadas, do 3 lá em cima ao zero embaixo */
  chegada: ReadonlyArray<Risco>;
  /** de 0 a 1 é o primeiro passe, que anda com a rolagem; de 1 em diante, segundos de demonstração */
  paradas: ReadonlyArray<Parada>;
}

const ROTEIRO_LARGO: Roteiro = {
  chegada: [
    [3, [1.04, 0.5], [0.8, 0.64], [0.56, 0.84], [0.4, 1.02]],
    [2, [1.04, 0.6], [0.84, 0.73], [0.62, 0.92], [0.52, 1.03]],
    [1, [1.04, 0.69], [0.86, 0.81], [0.64, 1.02]],
    [0, [1.04, 0.79], [0.88, 0.89], [0.74, 1.03]],
  ],
  paradas: [
    [0, 0.64, 0.63], [0.4, 0.59, 0.55], [1, 0.52, 0.43, null],
    [1.45, 0.66, 0.45, 2], [2.4, 0.4, 0.54, null], [2.85, 0.66, 0.56, 1], [3.8, 0.4, 0.67, null], [4.25, 0.66, 0.67, 0], [5.3, 0.4, 0.8, 0],
  ],
};
const ROTEIRO_ALTO: Roteiro = {
  chegada: [
    [3, [1.06, 0.43], [0.62, 0.55], [-0.06, 0.66]],
    [2, [1.06, 0.5], [0.6, 0.62], [-0.06, 0.73]],
    [1, [1.06, 0.58], [0.5, 0.71], [-0.06, 0.8]],
    [0, [1.06, 0.68], [0.5, 0.8], [-0.06, 0.9]],
  ],
  paradas: [
    // a lâmina para em 0,6 da altura: dali para baixo o corpo passaria por trás da frase e dos botões
    [0, 0.56, 0.56], [0.4, 0.44, 0.5], [1, 0.26, 0.41, null],
    [1.45, 0.8, 0.42, 2], [2.4, 0.16, 0.48, null], [2.85, 0.82, 0.49, 1], [3.8, 0.13, 0.55, null], [4.25, 0.84, 0.55, 0], [5.3, 0.12, 0.6, 0],
  ],
};
/** até onde da cena (0 a 1) vai o primeiro passe */
const P_PASSE = 0.5;
/** segundos parado na cena até a demonstração seguir sozinha */
const ESPERA_DEMO = 0.7;
/** quanto do primeiro passe ela anda sozinha ao chegar */
const ANDA_CHEGADA = 0.12;
/** corpo da máquina virado para a direita e para perto, sem sair do quadro */
const GIRO_MOSTRA = 0.72;
const DUR_DESENHO = 1.7;
/** a máquina chega e o pelo em volta sobe antes do primeiro risco */
const CHEGA_DESENHO = 0.45;
/** pelo que emoldura o desenho, em cm (perto do pente 1), e a borda até a pele: dura, de máquina no zero */
const CAMA = 0.44;
const FADE = 0.13;
/** o pelo da frente cobre a borda de baixo do risco: raspa este tanto a mais em volta e para baixo, em cm */
const SOBRA_RISCO = 0.07;
/** quanto a máquina vira para cada lado da pose de descanso na mão da pessoa (35 graus) */
const GIRO_LIVRE = 0.61;
/** meia largura do passe, em cm */
const MEIA_LAMINA = 1.8;
const FUNDO_LAMINA = 0.5;
/** até onde o passe esfuma o cabelo vizinho, em cm */
const ABA = 3.2;
const ESC_USO = 0.84;
const ESC_REPOUSO = 0.7;
/** no computador, a máquina inteira cabe no quadro enquanto se mostra sozinha */
const ESC_MOSTRA = 0.66;
/** o 1 já mostra a pele com sombra: a primeira passada impressiona */
const PENTE_INICIAL: Pente = 1;

/** a pessoa já pôs a mão: a demonstração não volta até a página ser recarregada, mesmo que a peça seja remontada */
let mexeu = false;
/** o corte dela, guardado se a placa de vídeo derrubar a peça */
let guardado: { mapa: MapaCorte; cresceu: boolean; pronto: boolean } | null = null;

/** transforma as paradas num caminho liso; `trecho` diz o que a máquina faz ali */
function lerRoteiro(r: Roteiro) {
  const fx = curva(r.paradas.map((k) => [k[0], k[1]] as const));
  const fy = curva(r.paradas.map((k) => [k[0], k[2]] as const));
  return {
    chegada: r.chegada,
    fim: r.paradas[r.paradas.length - 1][0],
    fx,
    fy,
    trecho(t: number) {
      let i = r.paradas.length - 1;
      while (i > 0 && t < r.paradas[i][0]) i--;
      return r.paradas[i][3];
    },
  };
}

/**
 * Monta a peça em fatias de poucos milissegundos, para nunca prender a rolagem. Se o palco for
 * desmontado no meio, para onde está, solta o que já abriu e devolve uma peça vazia.
 */
export async function criaCorte(ctx: PecaContexto): Promise<Peca & CorteControle> {
  // um renderer descartado esquece tudo o que conhecia, inclusive esta marca
  const marca = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  marca.needsUpdate = true;
  ctx.renderer.initTexture(marca);
  const abertos: Descartavel[] = [];
  let peca: (Peca & CorteControle) | null = null;
  try {
    peca = await emFatias(montaCorte(ctx, abertos), { folga: ctx.folga, vivo: () => ctx.renderer.properties.has(marca) });
  } finally {
    marca.dispose();
    if (!peca) for (const x of abertos) x.dispose();
  }
  return peca ?? pecaVazia();
}

function pecaVazia(): Peca & CorteControle {
  const nada = () => {};
  return {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    resize: nada,
    update: nada,
    ativa: nada,
    liga: () => nada,
    pente: nada,
    desenho: nada,
    recomeca: nada,
    som: nada,
    onMuda: () => nada,
    zona: nada,
    dispose: nada,
  };
}

function* montaCorte(ctx: PecaContexto, abertos: Descartavel[]): Passos<Peca & CorteControle> {
  const { renderer } = ctx;
  const abre = <T extends Descartavel>(x: T) => {
    abertos.push(x);
    return x;
  };
  // o palco só deixa a curva das peças ligada enquanto nos chama: as fatias seguintes a recolocam para compilar
  const { toneMapping, outputColorSpace } = renderer;
  function comCurva<T>(f: () => T): T {
    const de = { tom: renderer.toneMapping, cor: renderer.outputColorSpace, alvo: renderer.getRenderTarget() };
    renderer.toneMapping = toneMapping;
    renderer.outputColorSpace = outputColorSpace;
    renderer.setRenderTarget(null);
    try {
      return f();
    } finally {
      renderer.toneMapping = de.tom;
      renderer.outputColorSpace = de.cor;
      renderer.setRenderTarget(de.alvo);
    }
  }
  const alto = ctx.nivel === "alto";
  const reduz = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0a0b");
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 3, 120);
  const u = criaUniformes();
  if (reduz) u.uBalanco.value = 0;

  const estudio = abre(yield* passosEstudio(renderer));
  const maquina = abre(yield* passosMaquina({ renderer, nivel: ctx.nivel, env: estudio.textura }));
  scene.add(maquina.grupo);
  // luz só para a máquina (o cabelo tem conta própria no shader)
  const contorno = new THREE.DirectionalLight("#dfe9ff", 2.6);
  contorno.position.copy(u.uLuz.value).multiplyScalar(30);
  const frente = new THREE.DirectionalLight("#ffe6c4", 0.9);
  frente.position.set(16, 18, 22);
  scene.add(contorno, frente);

  yield;
  const mechas = abre(new Mechas(u, alto ? 140 : 80));
  scene.add(mechas.malha);

  const fundo = criaFundo();
  scene.add(fundo);
  abre(fundo.geometry);
  abre(fundo.material);
  const fio = abre(criaFio(estudio.textura));
  scene.add(fio.malha);
  const materiais = abre(yield* passosMateriais(u));

  const som = abre(new SomMotor());
  const sorte = sorteio(404);

  yield;
  let mapa: MapaCorte | null = null;
  let campo: CampoCabelo | null = null;
  let plantio = 0; // número do plantio em curso
  let plantando = false;
  let fora = false; // desmontada
  abre({
    dispose() {
      fora = true;
      campo?.dispose();
      mapa?.dispose();
    },
  });
  let aspectoFeito = 0;
  let retrato = false;
  let larga = false; // computador: o título fica à esquerda, por cima da cena
  let zona: ZonaDesenho | null = null;

  let modo: Modo = mexeu ? "espera" : "passe";
  let penteEscolhido: Pente = PENTE_INICIAL;
  let penteAtivo: Pente = PENTE_INICIAL;
  let penteEncaixe: Pente = PENTE_INICIAL;
  let encaixe = 1;
  let ligada = false; // peça na tela
  let parado = 0; // segundos sem toque
  let tocou = false;
  let pronto = false;
  let roteiro = lerRoteiro(ROTEIRO_LARGO);
  /** onde a máquina está no roteiro (0 a 1 no primeiro passe, depois segundos) */
  let andado = 0;
  let entrada = 0; // na chegada ela já anda um pouco sozinha
  let pAntes = -1;
  let desenhoT = 0;
  let desenhoI = 0;
  let desenhoDemo = false;
  let demoFeita = false;
  let cortando = false;
  let cresceu = false; // pediram cabelo novo: a faixa que já veio raspada não volta
  let ligando = false; // a página acertando o pente ao ligar os botões não é a pessoa
  let motor = 0;
  let corteForca = 0;
  let cresce = -1;
  let limite: Uint8Array | null = null;
  let varre = -1;
  let cortadoAntes = 0; // a barra corre daqui até o fim junto com o desenho
  let ultimoAviso = 0;
  let cortado = 0;
  let vibrou = 0;

  const alvo = new THREE.Vector3(6, 0, 0);
  const pos = new THREE.Vector3(6, 0, 0);
  const antes = new THREE.Vector3(6, 0, 0);
  const vel = new THREE.Vector3();
  let alturaMaq = 3;
  let alturaAlvo = 2.4;
  let giro = 0.6;
  let giroAlvo = 0.6;
  let rolagem = 0;
  let escala = ESC_REPOUSO;

  const ouvintes = new Set<(e: CorteEstado) => void>();
  /** barra cheia e "Ficou na régua." andam juntas: raspar tudo à mão também conta como corte feito */
  const feito = () => pronto || (mexeu && modo !== "desenho" && cresce < 0 && cortado >= 0.995);
  const estadoAgora = (): CorteEstado => ({ cortado, pente: penteAtivo, pronto: feito(), demo: modo === "demo" || (modo === "desenho" && desenhoDemo) });
  const avisa = () => {
    const e = estadoAgora();
    ouvintes.forEach((f) => f(e));
  };

  /* ---------------------------------------------------------------- tela ↔ morro */

  const raio = new THREE.Vector3();
  const olho = new THREE.Vector3();
  const vetor = new THREE.Vector3();
  const N = new THREE.Vector3();

  /** ponto do morro sob a posição da tela (fração 0..1, y para baixo) */
  function daTela(fx: number, fy: number, saida: THREE.Vector3) {
    olho.copy(camera.position);
    // acima do horizonte não há cabelo: desce até tocar
    for (let y = fy; y <= Math.max(1.02, fy); y += 0.015) {
      raio.set(fx * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(olho).normalize();
      if (tocaBase(olho, raio, 0.3, saida)) return true;
    }
    return false;
  }

  /** 1 na altura do título e da frase, 0 embaixo deles, sem degrau */
  const alturaTexto = (fy: number) => {
    const fim = Math.max(0.41, 0.44 + (camera.aspect - 1.78) * 0.2);
    return 1 - suave(fim + 0.04, fim + 0.36, fy);
  };
  /** no computador a máquina para antes do texto; embaixo pode ir até a borda */
  const cerca = (fx: number, fy: number) => (larga ? Math.max(fx, 0.38 * alturaTexto(fy)) : fx);

  function montaCamera(aspecto: number) {
    retrato = aspecto < 0.8;
    camera.aspect = aspecto;
    // referência d (16:9) e m (780:1688), com o mesmo jeito de caber do object-fit: cover
    const ref = retrato ? 780 / 1688 : 16 / 9;
    const fovRef = retrato ? 40 : 32;
    const pitch = retrato ? 0.98 : 0.9;
    const dist = retrato ? 41 : 33;
    const meio = Math.tan(THREE.MathUtils.degToRad(fovRef / 2));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(aspecto > ref ? (meio * ref) / aspecto : meio));
    const alvoCam = retrato ? vetor.set(0, 0, -0.6) : vetor.set(0, 0, -1.2);
    camera.position.set(0, alvoCam.y + Math.sin(pitch) * dist, alvoCam.z + Math.cos(pitch) * dist);
    camera.lookAt(alvoCam);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  function areaVisivel() {
    const p = new THREE.Vector3();
    let x = 4;
    let z0 = 0;
    let z1 = 0;
    for (let j = 0; j <= 24; j++)
      for (let i = 0; i <= 12; i++) {
        raio.set((i / 12) * 2 - 1, 1 - (j / 24) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
        if (!tocaBase(camera.position, raio, 0, p)) continue;
        x = Math.max(x, Math.abs(p.x));
        z0 = Math.min(z0, p.z);
        z1 = Math.max(z1, p.z);
      }
    return { x0: -x * 1.05 - 1.5, x1: x * 1.05 + 1.5, z0: z0 - 3.5, z1: z1 + 2.4 };
  }

  /* ------------------------------------------------------------------ desenho */

  let pontos: PontoDesenho | null = null;
  /** a lista nova espera o desenho em curso terminar com a antiga */
  let pontosNovos: PontoDesenho | null = null;
  let preparo = 0; // número do preparo em curso
  let preparando = false;
  let preparadoPara = "";
  let querDesenho = false; // pediram pelo botão antes da hora
  const zonaPadrao = (): ZonaDesenho => (retrato ? { cx: 0.5, cy: 0.42, largura: 0.9 } : { cx: 0.625, cy: 0.56, largura: 0.58 });

  /** do logo (px do avatar) para a tela (fração), já com a zona escolhida */
  function logoNaTela(x: number, y: number): [number, number] {
    const z = zona ?? zonaPadrao();
    const lw = CAIXA_LOGO.x1 - CAIXA_LOGO.x0;
    const lh = CAIXA_LOGO.y1 - CAIXA_LOGO.y0;
    const esc = z.largura / lw;
    return [z.cx + (x - CAIXA_LOGO.x0 - lw / 2) * esc, z.cy + (y - CAIXA_LOGO.y0 - lh / 2) * esc * camera.aspect];
  }

  /**
   * Lista os pontos do mapa que o desenho raspa. O desenho é projetado a partir da câmera
   * (a mesma ideia do Z do teto): sai reto na tela mesmo com o morro curvo.
   */
  function* preparaDesenho(m: MapaCorte, z: ZonaDesenho): Passos<PontoDesenho> {
    const { aspect } = camera; // pode mudar entre uma fatia e outra
    const lw = CAIXA_LOGO.x1 - CAIXA_LOGO.x0;
    const esc = lw / z.largura; // px do logo por largura de tela
    const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
    // cm por px do logo, medido no centro
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    daTela(z.cx - 0.05, z.cy, a);
    daTela(z.cx + 0.05, z.cy, b);
    const cmPx = a.distanceTo(b) / (0.1 * esc);
    const lista: number[][] = Array.from({ length: 256 }, () => []);
    const saida = { d: 0, t: 0 };
    const margem = 1.7 / cmPx;
    const cama = new Uint8Array(m.larg * m.alt);
    let faixa: [number, number] = [m.alt, -1];
    const lh = CAIXA_LOGO.y1 - CAIXA_LOGO.y0;
    yield* passosMedida();
    for (let j = 0; j < m.alt; j++) {
      yield;
      const pz = m.z0 + ((j + 0.5) / m.alt) * m.d;
      for (let i = 0; i < m.larg; i++) {
        const px = m.x0 + ((i + 0.5) / m.larg) * m.w;
        const py = alturaBase(px, pz);
        const w = vp[3] * px + vp[7] * py + vp[11] * pz + vp[15];
        const sx = (vp[0] * px + vp[4] * py + vp[8] * pz + vp[12]) / w;
        const sy = (vp[1] * px + vp[5] * py + vp[9] * pz + vp[13]) / w;
        const lx = CAIXA_LOGO.x0 + lw / 2 + ((sx + 1) / 2 - z.cx) * esc;
        const ly = (CAIXA_LOGO.y0 + CAIXA_LOGO.y1) / 2 + (((1 - sy) / 2 - z.cy) * esc) / aspect;
        // o pelo sobe em volta do logo inteiro e morre macio no corte que a pessoa fez
        const fora = Math.hypot(Math.max(0, Math.abs(lx - CAIXA_LOGO.x0 - lw / 2) - lw / 2), Math.max(0, Math.abs(ly - CAIXA_LOGO.y0 - lh / 2) - lh / 2)) * cmPx;
        const pelo = Math.round(((CAMA * (1 - suave(0.4, 4.2, fora))) / ALT_MAX) * 255);
        if (pelo > 0) {
          cama[j * m.larg + i] = pelo;
          faixa = [Math.min(faixa[0], j), j];
        }
        if (lx < CAIXA_LOGO.x0 - margem || lx > CAIXA_LOGO.x1 + margem || ly < CAIXA_LOGO.y0 - margem || ly > CAIXA_LOGO.y1 + margem) continue;
        medeDesenho(lx, ly - SOBRA_RISCO / cmPx, saida);
        const cm = saida.d * cmPx - SOBRA_RISCO;
        if (cm > 1.5) continue;
        // dentro: pele. fora: borda seca até o pelo em volta, depois a rampa que segura o cabelo comprido
        const h = mistura(0.012, CAMA, suave(-0.03, FADE, cm)) + Math.max(0, cm - 0.42) * 1.3;
        const v = Math.min(254, Math.round((h / ALT_MAX) * 255));
        const t = limita(Math.round(saida.t * 252) + 3, 3, 255);
        lista[t].push(j * m.larg + i, v, cm < FADE ? 1 : 0);
      }
    }
    let n = 0;
    for (const l of lista) n += l.length / 3;
    const r: PontoDesenho = { indice: new Uint32Array(n), tempo: new Uint8Array(n), altura: new Uint8Array(n), dentro: new Uint8Array(n), cama, faixa };
    let k = 0;
    for (let t = 0; t < 256; t++) {
      if (t % 8 === 0) yield;
      const l = lista[t];
      for (let i = 0; i < l.length; i += 3, k++) {
        r.indice[k] = l[i];
        r.tempo[k] = t;
        r.altura[k] = l[i + 1];
        r.dentro[k] = l[i + 2];
      }
    }
    return r;
  }

  /** prepara o desenho em segundo plano; não repete a conta se a tela e o lugar são os mesmos */
  function refazDesenho() {
    if (!mapa) return;
    const z = zona ?? zonaPadrao();
    const para = [camera.aspect, z.cx, z.cy, z.largura].join();
    if (para === preparadoPara) return;
    preparadoPara = para;
    preparando = true;
    const n = ++preparo;
    void emFatias(preparaDesenho(mapa, z), { folga: ctx.folga, vivo: () => !fora && n === preparo }).then((r) => {
      if (!r) return;
      pontosNovos = r;
      preparando = false;
    });
  }

  /** o pelo em volta do desenho sobe até a altura da moldura; `passo` em degraus do mapa */
  function sobeCama(passo: number) {
    const m = mapa;
    if (!m || !pontos) return;
    const { cama, faixa } = pontos;
    let [a, b] = [m.alt, -1];
    for (let j = faixa[0]; j <= faixa[1]; j++) {
      const fim = (j + 1) * m.larg;
      for (let i = j * m.larg; i < fim; i++) {
        const v = m.dados[i * 2];
        if (v >= cama[i]) continue;
        m.dados[i * 2] = Math.min(cama[i], v + passo);
        if (j < a) a = j;
        b = j;
      }
    }
    if (b >= a) m.linhas(a, b);
  }

  function avancaDesenho(ate: number) {
    const m = mapa;
    if (!m || !pontos) return;
    const lim = ate >= 1 ? 256 : ate * 252 + 3;
    let a = m.alt;
    let b = 0;
    let vol = 0;
    while (desenhoI < pontos.indice.length && pontos.tempo[desenhoI] <= lim) {
      const i = pontos.indice[desenhoI];
      const v = pontos.altura[desenhoI];
      if (m.dados[i * 2] > v) {
        vol += m.dados[i * 2] - v;
        m.dados[i * 2] = v;
        if (limite) limite[i] = Math.min(limite[i], v);
      }
      if (pontos.dentro[desenhoI]) m.dados[i * 2 + 1] = pontos.tempo[desenhoI];
      const l = (i / m.larg) | 0;
      if (l < a) a = l;
      if (l > b) b = l;
      desenhoI++;
    }
    if (b >= a) m.linhas(a, b);
    return vol;
  }

  /* -------------------------------------------------------------------- corte */

  /** rebaixa o mapa sob a lâmina; devolve quanto cabelo saiu (cm³ aproximado) */
  function carimba(x: number, z: number, g: number, h: number, m = mapa) {
    if (!m) return 0;
    const c = Math.cos(g);
    const s = Math.sin(g);
    const alcance = MEIA_LAMINA + FUNDO_LAMINA + ABA;
    const i0 = limita(Math.floor(((x - alcance - m.x0) / m.w) * m.larg), 0, m.larg - 1);
    const i1 = limita(Math.ceil(((x + alcance - m.x0) / m.w) * m.larg), 0, m.larg - 1);
    const j0 = limita(Math.floor(((z - alcance - m.z0) / m.d) * m.alt), 0, m.alt - 1);
    const j1 = limita(Math.ceil(((z + alcance - m.z0) / m.d) * m.alt), 0, m.alt - 1);
    const dados = m.dados;
    const base = (h / ALT_MAX) * 255;
    const cheio = (COMP * 1.02 * 255) / ALT_MAX;
    let vol = 0;
    let a = m.larg;
    let b = -1;
    for (let j = j0; j <= j1; j++) {
      const dz = m.z0 + ((j + 0.5) / m.alt) * m.d - z;
      for (let i = i0; i <= i1; i++) {
        const dx = m.x0 + ((i + 0.5) / m.larg) * m.w - x;
        const lx = Math.abs(dx * c - dz * s) - MEIA_LAMINA;
        const lz = Math.abs(dx * s + dz * c - FUNDO_LAMINA) - FUNDO_LAMINA;
        const ex = lx > 0 ? lx : 0;
        const ez = lz > 0 ? lz : 0;
        const e2 = ex * ex + ez * ez;
        if (e2 > ABA * ABA) continue;
        // degradê: longe da lâmina o fio sobra cada vez mais, na mesma curva dos pentes
        const e = Math.sqrt(e2);
        const v = base + (0.2 * e + 0.17 * e2) * (255 / ALT_MAX);
        const k = (j * m.larg + i) * 2;
        const atual = dados[k];
        if (atual > v) {
          if (e < 0.6) vol += Math.min(atual, cheio) - v;
          dados[k] = v;
          if (limite) limite[k >> 1] = Math.min(limite[k >> 1], v);
          if (i < a) a = i;
          if (i > b) b = i;
        }
      }
    }
    if (b >= a) m.linhas(j0, j1, a, b);
    return (vol / 255) * ALT_MAX * m.passo * m.passo;
  }

  /** passa um risco inteiro de uma vez, ponto a ponto da tela, sem aparas */
  function* risca(m: MapaCorte, pente: Pente, pontosTela: ReadonlyArray<readonly [number, number]>): Passos<void> {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let i = 1; i < pontosTela.length; i++) {
      if (!daTela(...pontosTela[i - 1], a) || !daTela(...pontosTela[i], b)) continue;
      const g = Math.atan2(a.x - b.x, a.z - b.z);
      const n = Math.ceil(a.distanceTo(b) / 0.8);
      for (let k = 0; k <= n; k++) {
        carimba(mistura(a.x, b.x, k / n), mistura(a.z, b.z, k / n), g, ALTURA_PENTE[pente], m);
        yield;
      }
    }
  }

  /** a cabeça chega com a nuca e a lateral já raspadas: na hora se entende o que está acontecendo */
  function* raspaChegada(m: MapaCorte): Passos<void> {
    for (const [pente, ...pts] of roteiro.chegada) yield* risca(m, pente, pts);
    // sem movimento, o primeiro passe também já vem pronto
    if (reduz) yield* risca(m, PENTE_INICIAL, Array.from({ length: 7 }, (_, i) => [naBorda(roteiro.fx(i / 6), roteiro.fy(i / 6)), roteiro.fy(i / 6)] as const));
  }

  let sobraMecha = 0;
  function soltaMechas(vol: number, tamanho: number) {
    if (vol <= 0) return;
    sobraMecha += vol * (alto ? 0.8 : 0.5);
    let n = 0;
    while (sobraMecha > 1 && n < 3) {
      sobraMecha -= 1;
      n++;
      const lado = (sorte() - 0.5) * 4.2;
      const c = Math.cos(giro);
      const s = Math.sin(giro);
      const x = pos.x + lado * c + 0.2 * s;
      const z = pos.z - lado * s + 0.2 * c;
      mechas.solta(x, alturaBase(x, z) + 0.8 + tamanho * 0.6, z, vel.x, vel.z, limita(0.4 + tamanho * 0.3, 0.4, 1));
    }
    if (sobraMecha > 2) sobraMecha = 2;
  }

  function mede() {
    const m = mapa;
    if (!m) return;
    // desenho feito é corte pronto: a barra fica cheia enquanto a frase estiver na tela
    if (pronto) {
      cortado = 1;
      return;
    }
    let soma = 0;
    let n = 0;
    const p = new THREE.Vector3();
    // só conta o pedaço que a pessoa alcança (o campo de toque), não o que fica atrás do texto
    let [e, d, c, b] = [-1, 1, 1, -1];
    if (elemento) {
      const q = renderer.domElement.getBoundingClientRect();
      const r = elemento.getBoundingClientRect();
      if (r.width > 40 && r.height > 40 && q.width > 0) {
        e = Math.max(-1, ((r.left - q.left) / q.width) * 2 - 1);
        d = Math.min(1, ((r.right - q.left) / q.width) * 2 - 1);
        // altura de quando a cena está presa na tela: medir com ela ainda subindo daria outra conta
        c = Math.min(1, 1 - (elemento.offsetTop / q.height) * 2);
        b = Math.max(-1, 1 - ((elemento.offsetTop + elemento.offsetHeight) / q.height) * 2);
      }
    }
    for (let j = 0; j < 26; j++)
      for (let i = 0; i < 26; i++) {
        const x = m.x0 + ((i + 0.5) / 26) * m.w;
        const z = m.z0 + ((j + 0.5) / 26) * m.d;
        p.set(x, alturaBase(x, z), z).project(camera);
        if (p.x < e || p.x > d || p.y > c || p.y < b || z < -RZ) continue;
        n++;
        soma += m.le(x, z) < 0.6 ? 1 : 0;
      }
    // a borda do campo ninguém alcança: 88% já é tudo
    cortado = n ? Math.min(1, soma / n / 0.88) : 0;
  }

  function recomeca() {
    if (!mapa) return;
    cresce = 0;
    limite = new Uint8Array(mapa.larg * mapa.alt).fill(255);
    cresceu = true;
    pronto = false;
    querDesenho = false;
    varre = -1;
    if (modo !== "mao") {
      modo = "espera";
      cortando = false;
      penteAtivo = penteEscolhido;
    }
    for (let i = 1; i < mapa.dados.length; i += 2) mapa.dados[i] = 0;
    if (reduz) {
      for (let i = 0; i < mapa.dados.length; i += 2) mapa.dados[i] = 255;
      mapa.linhas(0, mapa.alt - 1);
      cresce = -1;
      limite = null;
    }
    mede();
    avisa();
  }

  function passoCresce(dt: number) {
    const m = mapa;
    if (cresce < 0 || !m || !limite) return;
    cresce += dt;
    const passo = Math.max(1, Math.round(dt * 330));
    for (let j = 0; j < m.alt; j++) {
      // onda: nasce do fundo para a frente
      if (cresce < (j / m.alt) * 0.45) break;
      const fim = (j + 1) * m.larg;
      for (let i = j * m.larg; i < fim; i++) {
        const v = m.dados[i * 2];
        const l = limite[i];
        if (v < l) m.dados[i * 2] = v + passo > l ? l : v + passo;
      }
    }
    m.linhas(0, m.alt - 1);
    if (cresce > 1.4) {
      cresce = -1;
      limite = null;
      mede();
      avisa();
    }
  }

  /** devolve falso se o desenho ainda não está pronto: quem chamou tenta de novo no próximo quadro */
  function comecaDesenho(daDemo: boolean) {
    if (preparando || plantando) return false;
    if (pontosNovos) {
      pontos = pontosNovos;
      pontosNovos = null;
    }
    if (!pontos) return false;
    pronto = false;
    mede();
    cortadoAntes = cortado;
    desenhoDemo = daDemo;
    desenhoT = 0;
    desenhoI = 0;
    cortando = false;
    penteAtivo = 0;
    modo = "desenho";
    if (reduz) {
      sobeCama(255);
      avancaDesenho(1);
      fimDesenho();
    }
    avisa();
    return true;
  }

  function fimDesenho() {
    modo = "espera";
    passeio = false; // sai da frente do desenho até o ponteiro andar de novo
    pronto = true;
    parado = 0;
    varre = reduz ? -1 : 0;
    penteAtivo = penteEscolhido;
    mede();
    avisa();
  }

  /* ------------------------------------------------------------------ entrada */

  /**
   * Caminho do dedo, ponto a ponto (x, z). A máquina percorre a trilha inteira, então arrasto rápido
   * ou quadro perdido não deixa falha no corte nem corta caminho nas curvas.
   */
  const trilha: number[] = [];
  /** por onde a máquina passou neste quadro */
  const rastro: number[] = [];
  let terminando = false; // soltou, mas ainda falta percorrer

  function andaTrilha(dt: number) {
    // encosta na hora: apertou, já está cortando
    alturaMaq = Math.min(alturaMaq, altoDoFio(ALTURA_PENTE[penteAtivo]) + 0.85);
    let falta = 0;
    let x = pos.x;
    let z = pos.z;
    for (let i = 0; i < trilha.length; i += 2) {
      falta += Math.hypot(trilha[i] - x, trilha[i + 1] - z);
      x = trilha[i];
      z = trilha[i + 1];
    }
    let anda = falta * (1 - Math.exp(-dt * (terminando ? 30 : 22)));
    if (terminando) anda = Math.max(anda, dt * 50);
    let i = 0;
    while (i < trilha.length) {
      const d = Math.hypot(trilha[i] - pos.x, trilha[i + 1] - pos.z);
      if (d <= anda || d < 0.02) {
        pos.x = trilha[i];
        pos.z = trilha[i + 1];
        anda -= d;
        i += 2;
        rastro.push(pos.x, pos.z);
      } else {
        pos.x = mistura(pos.x, trilha[i], anda / d);
        pos.z = mistura(pos.z, trilha[i + 1], anda / d);
        rastro.push(pos.x, pos.z);
        break;
      }
    }
    trilha.splice(0, i);
  }

  function largaMao() {
    terminando = false;
    trilha.length = 0;
    cortando = false;
    modo = "espera";
    parado = 0;
    mede();
    avisa();
  }

  /** primeiro toque da pessoa, em qualquer lugar: daqui em diante nada mais acontece sozinho */
  function assume() {
    if (mexeu) return;
    mexeu = true;
    if (modo === "desenho" && desenhoDemo) {
      // desenho pela metade não fica: o cabelo volta e a pessoa começa do dela
      demoFeita = true;
      recomeca();
    } else if (modo === "passe" || modo === "demo") {
      demoFeita ||= modo === "demo";
      modo = "espera";
      cortando = false;
      penteAtivo = penteEscolhido;
    }
    avisa();
  }

  /** passa a lâmina por todo o rastro do quadro */
  function carimbaRastro(h: number) {
    let total = 0;
    for (let i = 2; i < rastro.length; i += 2) total += Math.hypot(rastro[i] - rastro[i - 2], rastro[i + 1] - rastro[i - 1]);
    const passo = Math.max(0.6, total / 26);
    let vol = 0;
    let t = passo;
    for (let i = 2; i < rastro.length; i += 2) {
      const [x0, z0, x1, z1] = [rastro[i - 2], rastro[i - 1], rastro[i], rastro[i + 1]];
      const l = Math.hypot(x1 - x0, z1 - z0);
      for (; t < l; t += passo) vol += carimba(mistura(x0, x1, t / l), mistura(z0, z1, t / l), giro, h);
      t -= l;
    }
    return vol + carimba(pos.x, pos.z, giro, h);
  }

  const teclas = new Set<string>();
  let teclado = false; // motor ligado pelo teclado
  let elemento: HTMLElement | null = null;

  function liga(el: HTMLElement) {
    ligando = true;
    queueMicrotask(() => (ligando = false));
    elemento = el;
    // agora se sabe onde a pessoa alcança: refaz a conta da faixa que já veio raspada
    if (mapa) {
      mede();
      avisa();
    }
    const toqueAntes = el.style.touchAction;
    el.style.touchAction = "pan-y";
    const antesDe = ["tabindex", "role", "aria-label", "aria-hidden"].map((n) => [n, el.getAttribute(n)] as const);
    // vira um controle de verdade: recebe foco e diz como usar
    el.removeAttribute("aria-hidden");
    if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
    if (!el.hasAttribute("role")) el.setAttribute("role", "application");
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", "Máquina de corte. Espaço liga e desliga, setas movem, números de 0 a 3 trocam o pente.");
    let id = -1;
    let armado = false;
    let ix = 0;
    let iy = 0;
    const levaPara = (ev: PointerEvent) => {
      const q = renderer.domElement.getBoundingClientRect();
      // no dedo, a lâmina anda um pouco acima para não ficar escondida
      const sobe = ev.pointerType === "mouse" ? 0 : 52;
      const fy = (ev.clientY - sobe - q.top) / q.height;
      daTela(cerca((ev.clientX - q.left) / q.width, fy), fy, alvo);
    };
    const comeca = () => {
      if (modo === "desenho" && !desenhoDemo) return false;
      // tomou a máquina no meio da demonstração: segue dali. Se quase não sobrou cabelo, ele cresce primeiro
      const daDemo = modo === "demo" || (demoFeita && !tocou);
      if (daDemo) mede();
      const refaz = modo === "desenho" || (daDemo && cortado > 0.5);
      mexeu = tocou = true;
      modo = "mao";
      penteAtivo = penteEscolhido;
      if (refaz) recomeca();
      cortando = true;
      terminando = false;
      trilha.length = 0;
      querDesenho = false;
      avisa();
      return true;
    };
    const aperta = (ev: PointerEvent) => {
      if (id !== -1 || (ev.pointerType === "mouse" && ev.button !== 0)) return;
      id = ev.pointerId;
      ix = ev.clientX;
      iy = ev.clientY;
      armado = ev.pointerType !== "mouse";
      if (!armado) {
        levaPara(ev);
        if (comeca()) {
          el.setPointerCapture(ev.pointerId);
          // corta já onde a pessoa apertou, sem riscar o caminho desde o descanso
          if (Math.hypot(alvo.x - pos.x, alvo.z - pos.z) > 1.2) pos.copy(alvo);
          trilha.push(alvo.x, alvo.z);
        }
        ev.preventDefault();
        el.focus({ preventScroll: true });
      }
    };
    let mx = -1;
    let my = -1;
    const move = (ev: PointerEvent) => {
      if (id === -1) {
        // a página rolando por baixo do mouse parado também manda este aviso: não é a pessoa
        const andou = Math.hypot(ev.clientX - mx, ev.clientY - my);
        if (mx >= 0 && andou < 3) return;
        const primeiro = mx < 0;
        mx = ev.clientX;
        my = ev.clientY;
        if (primeiro || ev.pointerType !== "mouse" || modo === "demo") return;
        parado = 0;
        if (modo === "desenho") return;
        levaPara(ev);
        passeio = true;
        return;
      }
      parado = 0;
      if (ev.pointerId !== id) return;
      if (armado) {
        const dx = Math.abs(ev.clientX - ix);
        const dy = Math.abs(ev.clientY - iy);
        // dedo subindo ou descendo é rolagem da página: quem decide é o navegador
        if (Math.hypot(dx, dy) < 7 || dy > dx * 1.5) return;
        armado = false;
        levaPara(ev);
        // chega já no lugar: não risca o caminho desde o descanso
        if (!comeca()) return;
        pos.copy(alvo);
        antes.copy(alvo);
        trilha.push(alvo.x, alvo.z);
        return;
      }
      if (modo === "mao") {
        levaPara(ev);
        trilha.push(alvo.x, alvo.z);
      }
    };
    const solta = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      id = -1;
      parado = 0;
      if (armado && ev.type === "pointerup") {
        // toque simples do dedo: uma encostada da máquina ali mesmo (rolagem da página chega como "pointercancel")
        levaPara(ev);
        if (comeca()) {
          pos.copy(alvo);
          antes.copy(alvo);
          trilha.push(alvo.x, alvo.z);
        }
      }
      armado = false;
      if (modo !== "mao") return;
      passeio = ev.pointerType === "mouse";
      if (trilha.length) terminando = true;
      else largaMao();
    };
    const sai = () => {
      if (id === -1) passeio = false;
    };
    const tecla = (ev: KeyboardEvent) => {
      if (ev.target !== el) return;
      if (ev.key.startsWith("Arrow")) {
        ev.preventDefault();
        if (modo === "demo" || (modo === "desenho" && desenhoDemo)) {
          teclado = true;
          comeca();
        } else assume();
        teclas.add(ev.key);
        parado = 0;
      } else if (ev.key === " " || ev.key === "Spacebar") {
        ev.preventDefault();
        if (ev.repeat) return;
        teclado = !teclado;
        parado = 0;
        if (teclado) comeca();
        else {
          cortando = false;
          if (modo === "mao") modo = "espera";
          mede();
          avisa();
        }
      } else if (ev.key >= "0" && ev.key <= "3" && ev.key.length === 1) {
        pente(Number(ev.key) as Pente);
      }
    };
    const soltaTecla = (ev: KeyboardEvent) => teclas.delete(ev.key);
    const perde = () => {
      teclas.clear();
      if (teclado) {
        teclado = false;
        cortando = false;
        if (modo === "mao") modo = "espera";
      }
    };
    el.addEventListener("pointerdown", aperta);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", solta);
    el.addEventListener("pointercancel", solta);
    el.addEventListener("pointerleave", sai);
    el.addEventListener("keydown", tecla);
    el.addEventListener("keyup", soltaTecla);
    el.addEventListener("blur", perde);
    return () => {
      el.style.touchAction = toqueAntes;
      for (const [n, v] of antesDe) {
        if (v === null) el.removeAttribute(n);
        else el.setAttribute(n, v);
      }
      el.removeEventListener("pointerdown", aperta);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", solta);
      el.removeEventListener("pointercancel", solta);
      el.removeEventListener("pointerleave", sai);
      el.removeEventListener("keydown", tecla);
      el.removeEventListener("keyup", soltaTecla);
      el.removeEventListener("blur", perde);
      if (elemento === el) elemento = null;
      perde();
    };
  }
  let passeio = false;

  /** o fio elétrico segue o corpo da máquina e escapa pela borda mais perto: direita ou embaixo. No celular, sempre à direita */
  const ponta = new THREE.Vector3();
  const rumo = new THREE.Vector3();
  const foraTela = new THREE.Vector3();
  function puxaFio() {
    maquina.grupo.updateMatrixWorld(true);
    maquina.saida.getWorldPosition(ponta);
    maquina.saida.getWorldDirection(rumo);
    // tudo em fração da tela: de onde sai, para que lado aponta e onde cruza a borda
    vetor.copy(ponta).project(camera);
    const x = (vetor.x + 1) / 2;
    const y = (1 - vetor.y) / 2;
    vetor.copy(ponta).add(rumo).project(camera);
    let dx = Math.max(0.02, (vetor.x + 1) / 2 - x);
    let dy = Math.max(0, (1 - vetor.y) / 2 - y);
    let t = Math.max(5, Math.min((1.3 - x) / dx, (1.3 - y) / Math.max(dy, 1e-3)));
    if (retrato) {
      // os botões moram embaixo: o fio vai embora pela lateral, na altura da máquina
      t = Math.max(0.3, 1.5 - x);
      dx = 1;
      dy = (Math.min(0.64, y + 0.03) - y) / t;
    }
    const longe = ponta.distanceTo(camera.position) * 0.92;
    foraTela.set((x + dx * t) * 2 - 1, 1 - (y + dy * t) * 2, 0.5).unproject(camera).sub(camera.position).setLength(longe).add(camera.position);
    fio.estica(ponta, rumo, foraTela, 0.17 * escala);
  }

  function pente(p: Pente) {
    parado = 0;
    penteEscolhido = p;
    // quem escolhe o pente vai cortar: a demonstração sai da frente
    if (!ligando) assume();
    if (modo !== "demo" && modo !== "desenho") penteAtivo = p;
    avisa();
  }

  /* --------------------------------------------------------------- por quadro */

  const cima = new THREE.Vector3(0, 1, 0);
  const qN = new THREE.Quaternion();
  const qG = new THREE.Quaternion();
  const eul = new THREE.Euler();

  function descanso(saida: THREE.Vector3) {
    // no celular a máquina deita para a direita, sempre acima da frase e dos botões (0,72 da altura)
    if (retrato) daTela(pronto ? 0.6 : mexeu ? 0.68 : 0.5, pronto || mexeu ? 0.6 : 0.46, saida);
    // com o desenho pronto ela deita inteira embaixo dele, sem cobrir nada
    else if (larga && pronto) daTela(0.52, 0.87, saida);
    // depois que a pessoa cortou, vai para o canto: o que se vê é o corte dela
    else if (pronto || mexeu) daTela(larga ? 0.72 : 0.88, 0.86, saida);
    else daTela(0.62, 0.5, saida);
  }

  /** no computador o caminho não passa por trás do título nem dos botões */
  const naBorda = (fx: number, fy: number) => cerca(larga ? Math.max(fx, 0.38) : fx, fy);

  /** leva a máquina ao ponto do roteiro; devolve se ali ela corta */
  function segueRoteiro() {
    const fy = roteiro.fy(andado);
    daTela(naBorda(roteiro.fx(andado), fy), fy, alvo);
    const pede = roteiro.trecho(andado);
    const quer = pede ?? penteEscolhido;
    if (penteAtivo !== quer) {
      penteAtivo = quer;
      avisa();
    }
    return pede !== null;
  }

  /** a cena já está inteira na tela? ninguém assiste a uma demonstração pela metade */
  const naTela = () => !!elemento && elemento.getBoundingClientRect().top - elemento.offsetTop < innerHeight * 0.16;

  function update(tempo: number, dtBruto: number, p: number) {
    if (!mapa || !campo) return;
    const dt = limita(dtBruto, 0.0001, 0.05);
    u.uTempo.value = tempo % 600;
    // mudou o formato da tela: o cabelo some, é replantado e cresce de novo
    if (!reduz) u.uEntrada.value = limita(u.uEntrada.value + dt * (plantando ? -4 : 1.6), 0, 1);
    if (querDesenho && modo !== "desenho") querDesenho = !comecaDesenho(false);

    let rapidez = 20;
    let contato = false;
    parado += limita(dtBruto, 0, 0.1); // espera em tempo de relógio, mesmo com quadro lento

    const naTrilha = modo === "mao" && !teclado;
    if (modo === "mao") {
      contato = cortando;
      if (teclado) moveTeclas(dt);
    } else if (modo === "passe") {
      if (Math.abs(p - pAntes) > 1e-4) {
        if (parado > 0) parado = 0;
        passeio = false;
      }
      pAntes = p;
      // chega andando devagar; dali em diante quem empurra é a rolagem. Voltando, ela refaz o caminho sem cortar de novo
      if (elemento) entrada = Math.min(ANDA_CHEGADA, entrada + dt * 0.2);
      const quer = entrada + (1 - entrada) * limita(p / P_PASSE, 0, 1);
      andado += limita((quer - andado) * (1 - Math.exp(-dt * 9)), -dt * 2.4, dt * 2.4);
      if (passeio) cortando = false;
      else {
        contato = cortando = segueRoteiro();
        rapidez = 16;
      }
      if (ligada && (parado > ESPERA_DEMO || (andado > 0.985 && parado >= 0)) && naTela()) {
        modo = "demo";
        passeio = false;
        avisa();
      }
    } else if (modo === "demo") {
      andado += dt * (andado < 1 ? 0.8 : 1);
      contato = cortando = segueRoteiro();
      rapidez = 14;
      if (andado > roteiro.fim) {
        demoFeita = true;
        comecaDesenho(true);
      }
    } else if (modo === "desenho") {
      // primeiro chega, depois risca
      desenhoT += dt;
      const chega = CHEGA_DESENHO;
      if (desenhoT < chega) sobeCama(Math.ceil((dt / (chega * 0.8)) * ((CAMA / ALT_MAX) * 255)));
      else if (!desenhoI) sobeCama(255);
      const k = limita((desenhoT - chega) / DUR_DESENHO, 0, 1);
      const [lx, ly] = pontoDoCaminho(k);
      const [fx, fy] = logoNaTela(lx, ly);
      daTela(fx, fy, alvo);
      rapidez = desenhoT < chega ? 13 : 46;
      if (desenhoT > chega) {
        const vol = avancaDesenho(k) ?? 0;
        soltaMechas((vol / 255) * ALT_MAX * mapa.passo * mapa.passo * 0.5, 0.4);
        corteForca = Math.max(corteForca, 0.8);
      }
      if (tempo - ultimoAviso > 0.03) {
        ultimoAviso = tempo;
        cortado = mistura(cortadoAntes, 1, k);
        avisa();
      }
      if (desenhoT > chega + DUR_DESENHO + 0.12) fimDesenho();
    } else {
      if (teclas.size) moveTeclas(dt);
      else if (!passeio) {
        descanso(alvo);
        rapidez = 3.2;
      }
    }

    // máquina persegue o dedo com um atraso mínimo
    antes.copy(pos);
    const f = 1 - Math.exp(-dt * rapidez);
    rastro.length = 0;
    rastro.push(antes.x, antes.z);
    if (naTrilha) andaTrilha(dt);
    else {
      pos.x += (alvo.x - pos.x) * f;
      pos.z += (alvo.z - pos.z) * f;
      rastro.push(pos.x, pos.z);
    }
    vel.set((pos.x - antes.x) / dt, 0, (pos.z - antes.z) / dt);
    const v = Math.hypot(vel.x, vel.z);

    // a lâmina vira para onde vai, sem dar a volta inteira
    if (modo === "desenho") {
      giroAlvo = 0.62;
    } else if (modo === "passe" && !passeio) {
      giroAlvo = larga ? GIRO_MOSTRA : 0.98;
    } else if (modo === "demo") {
      // mostrando, ela aponta sempre para onde corta; na volta, vem de ré por cima, como faz o barbeiro
      if (contato && v > 5) giroAlvo = limita(Math.atan2(-vel.x, -vel.z), larga ? GIRO_MOSTRA : 0.98, larga ? 0.95 : 1.15);
    } else if (v > 5) {
      const g = Math.atan2(-vel.x, -vel.z);
      // andando para perto da câmera, fica como está
      if (Math.abs(g) < 2) giroAlvo = g;
    }
    const mostra = modo === "passe" || modo === "demo";
    if (modo === "espera" && !passeio && !teclas.size) giroAlvo = retrato ? 1.12 : larga && (pronto || mexeu) ? 1.4 : 0.62;
    else if (modo !== "desenho" && (!mostra || passeio)) {
      // na mão ela vira no máximo 35 graus para cada lado do descanso: o corpo fica sempre embaixo ou à direita
      const meio = retrato ? 1.12 : 0.62;
      let menos = meio - GIRO_LIVRE;
      vetor.set(pos.x, alturaBase(pos.x, pos.z), pos.z).project(camera);
      const fy = (1 - vetor.y) / 2;
      // perto do texto o corpo fica virado para a direita, mesmo andando para lá
      if (larga) menos = Math.max(menos, 0.3 * alturaTexto(fy) * (1 - suave(0.42, 0.66, (vetor.x + 1) / 2)));
      // no celular, quanto mais perto dos botões, mais deitada
      if (retrato) menos = mistura(menos, 1.25, suave(0.34, 0.54, fy));
      // do outro lado do morro o corpo virado para nós ficaria de pé: ali ela deita de lado
      menos = Math.max(menos, mistura(menos, retrato ? 1.15 : 1, 1 - suave(-9, -2, pos.z)));
      giroAlvo = limita(giroAlvo, menos, retrato ? 1.4 : meio + GIRO_LIVRE);
    }
    const escAlvo = modo === "espera" && !passeio && !teclas.size ? (retrato ? 0.62 : larga && (pronto || mexeu) ? 0.5 : ESC_REPOUSO) : mostra ? (larga ? ESC_MOSTRA : 0.72) : ESC_USO;
    escala += (escAlvo - escala) * (1 - Math.exp(-dt * 6));
    giro += (giroAlvo - giro) * (1 - Math.exp(-dt * (modo === "espera" ? 3 : 9)));

    const hPente = ALTURA_PENTE[penteAtivo];
    const hPousa = altoDoFio(hPente);
    const pousa = contato || modo === "desenho";
    alturaAlvo = pousa ? (modo === "desenho" ? 0.02 : hPousa) : COMP * 0.45 + (passeio ? 0.5 : 1.2) + (reduz ? 0 : Math.sin(tempo * 1.3) * 0.12);
    alturaMaq += (alturaAlvo - alturaMaq) * (1 - Math.exp(-dt * (pousa ? 26 : 7)));

    // corte
    let vol = 0;
    if (contato && alturaMaq < hPousa + 0.9) {
      vol = carimbaRastro(hPente);
      soltaMechas(vol, COMP - hPente);
    }
    if (terminando && !trilha.length) largaMao();
    corteForca += (limita(vol * 2.2, 0, 1) - corteForca) * (1 - Math.exp(-dt * 12));
    motor += ((pousa || passeio || modo === "demo" ? 1 : 0.0) - motor) * (1 - Math.exp(-dt * 8));
    if (vol > 0.05 && modo === "mao" && tempo - vibrou > 0.11 && typeof navigator !== "undefined" && "vibrate" in navigator && !reduz) {
      vibrou = tempo;
      navigator.vibrate(9);
    }
    som.nivel(ligada ? motor : 0, limita(v / 60, 0, 1), corteForca);

    // troca do pente guia
    const quer = modo === "desenho" ? 0 : penteAtivo;
    if (penteEncaixe !== quer) {
      encaixe -= dt * 9;
      if (encaixe <= 0) {
        encaixe = 0;
        penteEncaixe = quer;
      }
    } else encaixe = Math.min(1, encaixe + dt * 5);
    maquina.pente(penteEncaixe, encaixe);

    // pose
    normalBase(pos.x, pos.z, N);
    // acompanha o morro, menos na descida de trás e na da esquerda: ali a traseira subiria e o corpo ficaria de pé
    qN.setFromUnitVectors(cima, vetor.set(Math.max(N.x, -0.06), N.y, Math.max(N.z, -0.12)).normalize());
    rolagem += (limita(-vel.x * 0.004, -0.16, 0.16) - rolagem) * (1 - Math.exp(-dt * 8));
    const solto = suave(hPousa + 0.1, hPousa + 2.4, alturaMaq);
    eul.set(modo === "desenho" ? -0.1 : 0.1 * solto, giro, rolagem, "YXZ");
    qG.setFromEuler(eul);
    maquina.grupo.quaternion.multiplyQuaternions(qN, qG);
    const y = alturaBase(pos.x, pos.z);
    maquina.grupo.position.set(pos.x, y, pos.z).addScaledVector(N, alturaMaq);
    maquina.grupo.scale.setScalar(escala);
    u.uMaqEsc.value = escala;
    puxaFio();
    maquina.vibra(tempo, motor);
    maquina.luz(motor);
    u.uMaq.value.set(pos.x, pos.z, Math.cos(giro), Math.sin(giro));
    u.uMaqAlt.value.set(alturaMaq, 1, motor);

    passoCresce(dt);
    const topoCabelo = (x: number, z: number) => altoDoFio(Math.min(COMP, mapa ? mapa.le(x, z) * ALT_MAX : 0));
    mechas.passo(dt, topoCabelo, mapa.z0 + mapa.d);
    mapa.envia(renderer);

    if (varre >= 0) {
      varre += dt * 0.8;
      if (varre > 1.6) varre = -1;
    }
    u.uVarre.value = varre;

    if (tempo - ultimoAviso > 0.25 && (modo === "mao" || modo === "demo" || (modo === "passe" && !parado))) {
      ultimoAviso = tempo;
      mede();
      avisa();
    }
  }

  function moveTeclas(dt: number) {
    const passo = dt * 0.62;
    vetor.copy(pos).setY(alturaBase(pos.x, pos.z)).project(camera);
    let fx = (vetor.x + 1) / 2;
    let fy = (1 - vetor.y) / 2;
    if (!teclas.size) return;
    if (teclas.has("ArrowLeft")) fx -= passo * 2;
    if (teclas.has("ArrowRight")) fx += passo * 2;
    if (teclas.has("ArrowUp")) fy -= passo * 2 * Math.min(1.6, camera.aspect);
    if (teclas.has("ArrowDown")) fy += passo * 2 * Math.min(1.6, camera.aspect);
    fy = limita(fy, 0.05, 0.97);
    daTela(cerca(limita(fx, 0.03, 0.97), fy), fy, alvo);
    parado = 0;
  }

  /** acerta a câmera; devolve se o formato mudou tanto que o cabelo precisa ser replantado */
  function enquadra(w: number, h: number) {
    const aspecto = w / h;
    // quanto vale um pixel a um centímetro da câmera
    const dpr = renderer.getPixelRatio();
    const mudou = !aspectoFeito || Math.abs(aspecto / aspectoFeito - 1) > (aspecto < 0.8 ? 0.22 : 0.1) || aspecto < 0.8 !== retrato;
    montaCamera(aspecto);
    larga = !retrato && w > 900;
    fundo.material.uniforms.uLargo.value = w > h ? 1 : 0;
    u.uPx.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / (h * dpr);
    if (mudou) aspectoFeito = aspecto;
    return mudou;
  }

  /** planta o cabelo para a câmera de agora; o antigo só sai de cena quando o novo está inteiro */
  function* planta(): Passos<void> {
    const area = areaVisivel();
    const novoMapa = new MapaCorte(area, 24);
    roteiro = lerRoteiro(retrato ? ROTEIRO_ALTO : ROTEIRO_LARGO);
    const dela = mexeu ? (mapa ? { mapa, cresceu, pronto } : guardado) : null;
    if (dela) cresceu = dela.cresceu;
    if (!cresceu) yield* raspaChegada(novoMapa);
    if (dela) yield* novoMapa.herda(dela.mapa);
    novoMapa.estreia();
    const red = new THREE.Vector3();
    daTela(retrato ? 0.3 : 0.27, 0.3, red);
    const novo = yield* passosCabelo(materiais, camera, area, alto ? 92000 : 34000, 3, red);
    if (campo) {
      scene.remove(campo.grupo);
      campo.dispose();
      if (!reduz) u.uEntrada.value = 0;
    }
    mapa?.dispose();
    mechas.limpa();
    mapa = novoMapa;
    campo = novo;
    u.uMapa.value = mapa.textura;
    u.uArea.value.set(area.x0, area.z0, 1 / mapa.w, 1 / mapa.d);
    scene.add(campo.grupo);
    plantando = false;
    pontos = pontosNovos = null;
    preparadoPara = "";
    refazDesenho();
    if (modo === "desenho" || modo === "demo") {
      modo = "espera";
      cortando = false;
      penteAtivo = penteEscolhido;
    }
    // quem ainda não mexeu recomeça do primeiro passe
    if (modo === "espera" && !tocou && !demoFeita && !mexeu) modo = "passe";
    if (reduz && modo === "passe") modo = "espera";
    pronto = !!dela?.pronto;
    guardado = null;
    cresce = -1;
    limite = null;
    andado = entrada = 0;
    pAntes = -1;
    if (modo === "passe") segueRoteiro();
    else descanso(alvo);
    mede();
    pos.copy(alvo);
    antes.copy(alvo);
    avisa();
  }

  function resize(w: number, h: number) {
    if (w < 2 || h < 2) return;
    if (!enquadra(w, h)) {
      refazDesenho();
      return;
    }
    plantando = true;
    const n = ++plantio;
    void emFatias(planta(), { folga: ctx.folga, vivo: () => !fora && n === plantio });
  }

  /**
   * Compila e manda tudo para a placa, uma coisa por quadro, desenhando num alvo de 1 pixel fora da
   * tela. Assim o primeiro quadro de verdade não paga nada disso de uma vez.
   */
  function* aquece(c: CampoCabelo): Passos<void> {
    const malhas: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) malhas.push(o);
    });
    const materiaisVistos = new Set<unknown>();
    const texturas = new Set<THREE.DataTexture>();
    const primeiras = malhas.filter((m) => {
      if (materiaisVistos.has(m.material)) return false;
      materiaisVistos.add(m.material);
      const valores: unknown[] = Object.values(m.material);
      if (m.material instanceof THREE.ShaderMaterial) for (const v of Object.values(m.material.uniforms)) valores.push(v.value);
      for (const v of valores) if (v instanceof THREE.DataTexture) texturas.add(v);
      return true;
    });
    const resto = malhas.filter((m) => !primeiras.includes(m));

    const compilando: Array<Promise<unknown>> = [];
    for (const m of primeiras) {
      yield "quadro";
      compilando.push(comCurva(() => renderer.compileAsync(m, camera, scene)));
    }
    yield Promise.all(compilando);
    for (const t of texturas) {
      yield "quadro";
      renderer.initTexture(t);
    }

    // com este sinal o three usa no alvo a mesma curva e o mesmo programa do canvas
    const alvoMudo = abre(Object.assign(new THREE.WebGLRenderTarget(1, 1), { isXRRenderTarget: true }));
    alvoMudo.texture.colorSpace = outputColorSpace;
    const visiveis = malhas.map((m) => m.visible);
    for (const m of malhas) m.visible = false;
    // um fio só já faz os envios inteiros
    c.geometria.instanceCount = 1;
    mechas.malha.count = 1;
    const lotes = primeiras.map((m) => [m]);
    for (let i = 0; i < resto.length; i += 8) lotes.push(resto.slice(i, i + 8));
    for (const lote of lotes) {
      yield "quadro";
      comCurva(() => {
        for (const m of lote) m.visible = true;
        renderer.setRenderTarget(alvoMudo);
        renderer.render(scene, camera);
        for (const m of lote) m.visible = false;
      });
    }
    malhas.forEach((m, i) => (m.visible = visiveis[i]));
    c.geometria.instanceCount = c.fios;
    mechas.malha.count = 0;
    alvoMudo.dispose();
  }

  const tam = renderer.getSize(new THREE.Vector2());
  enquadra(tam.x || 1280, tam.y || 720);
  yield;
  yield* planta();
  yield;
  update(0, 0.016, 0);
  yield;
  if (campo) yield* aquece(campo);

  const peca: Peca & CorteControle = {
    scene,
    camera,
    resize,
    update,
    ativa(sim) {
      ligada = sim;
      parado = 0;
      if (!sim) {
        som.nivel(0, 0, 0);
        cortando = false;
        teclas.clear();
        trilha.length = 0;
        terminando = false;
        if (modo === "mao") modo = "espera";
      }
    },
    liga,
    pente,
    desenho: () => {
      // o da demonstração já está sendo feito: vira o dela
      if (modo === "desenho") {
        mexeu = tocou = true;
        desenhoDemo = false;
        avisa();
        return;
      }
      assume();
      tocou = true;
      querDesenho = !comecaDesenho(false);
    },
    recomeca: () => {
      assume();
      tocou = true;
      parado = 0;
      recomeca();
    },
    som: (sim) => {
      if (!ligando) assume();
      som.liga(sim);
    },
    onMuda(cb) {
      ouvintes.add(cb);
      cb(estadoAgora());
      return () => ouvintes.delete(cb);
    },
    zona(z) {
      zona = z;
      refazDesenho();
    },
    dispose() {
      if (mexeu && mapa) guardado = { mapa, cresceu, pronto };
      ouvintes.clear();
      for (const x of abertos) x.dispose();
      scene.clear();
    },
  };
  return peca;
}

/** Fio elétrico: um tubo que acompanha a máquina, recalculado por quadro (poucos pontos). */
function criaFio(env: THREE.Texture) {
  const nu = 26;
  const nv = 8;
  const pos = new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3);
  const nor = new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  nor.setUsage(THREE.DynamicDrawUsage);
  const idx: number[] = [];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const p = i * (nv + 1) + j;
      idx.push(p, p + 1, p + nv + 1, p + nv + 1, p + 1, p + nv + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", pos);
  g.setAttribute("normal", nor);
  g.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ color: "#0b0b0d", roughness: 0.42, metalness: 0, envMap: env, side: THREE.DoubleSide });
  const malha = new THREE.Mesh(g, mat);
  malha.frustumCulled = false;
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const l = new THREE.Vector3();
  const n = new THREE.Vector3();
  const cima = new THREE.Vector3(0, 1, 0);
  return {
    malha,
    estica(de: THREE.Vector3, rumo: THREE.Vector3, ate: THREE.Vector3, raio: number) {
      const longo = de.distanceTo(ate);
      b.copy(de).addScaledVector(rumo, Math.min(6, longo * 0.4));
      c.lerpVectors(ate, de, 0.35).addScaledVector(cima, 0.8);
      for (let i = 0; i <= nu; i++) {
        const k = i / nu;
        const q = 1 - k;
        p.set(0, 0, 0).addScaledVector(de, q * q * q).addScaledVector(b, 3 * q * q * k).addScaledVector(c, 3 * q * k * k).addScaledVector(ate, k * k * k);
        t.set(0, 0, 0).addScaledVector(de, -q * q).addScaledVector(b, q * q - 2 * q * k).addScaledVector(c, 2 * q * k - k * k).addScaledVector(ate, k * k).normalize();
        l.crossVectors(t, cima).normalize();
        n.crossVectors(l, t);
        for (let j = 0; j <= nv; j++) {
          const a = (j / nv) * Math.PI * 2;
          const x = l.x * Math.cos(a) + n.x * Math.sin(a);
          const y = l.y * Math.cos(a) + n.y * Math.sin(a);
          const z = l.z * Math.cos(a) + n.z * Math.sin(a);
          const m = i * (nv + 1) + j;
          nor.setXYZ(m, x, y, z);
          pos.setXYZ(m, p.x + x * raio, p.y + y * raio, p.z + z * raio);
        }
      }
      pos.needsUpdate = true;
      nor.needsUpdate = true;
    },
    dispose() {
      g.dispose();
      mat.dispose();
    },
  };
}

/** Fundo: preto de verdade, com o zigue-zague de LED do teto desfocado atrás do horizonte. */
function criaFundo() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { uLargo: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vN;
      void main(){ vN = position.xy; gl_Position = vec4(position.xy, 0.99999, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vN;
      uniform float uLargo; // 1 com a tela deitada
      float seg(vec2 p, vec2 a, vec2 b){ vec2 e = b-a; float t = clamp(dot(p-a,e)/dot(e,e),0.0,1.0); return length(p-a-e*t); }
      void main(){
        // só nos cantos de cima, desfocado: o meio fica livre para o título
        vec2 p = vec2(abs(vN.x)*1.7, vN.y);
        float d = min(min(seg(p, vec2(2.0,1.16), vec2(0.98,1.0)), seg(p, vec2(0.98,1.0), vec2(1.66,0.86))), seg(p, vec2(1.66,0.86), vec2(1.16,0.75)));
        float l = 1.05*pow(1.0 - smoothstep(0.0, 0.030, d), 1.6) + 0.075*exp(-d*d*130.0) + 0.02*exp(-d*3.2);
        l *= 0.55 + 0.45*smoothstep(0.7, 1.05, vN.y);
        // tela deitada: o tubo da esquerda cairia atrás do título
        l *= 1.0 - uLargo*(1.0 - smoothstep(-0.1, 0.1, vN.x));
        vec3 c = vec3(0.0030,0.0030,0.0034) + vec3(0.80,0.90,1.0)*l;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const q = new THREE.Mesh(g, m);
  q.frustumCulled = false;
  q.renderOrder = 5;
  return q;
}
