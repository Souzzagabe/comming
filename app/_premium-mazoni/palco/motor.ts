/**
 * Motor do palco: um renderer, um canvas. Recebe a posição da rolagem e desenha só quando algo mudou.
 * O diretor (rolagem) manda; aqui não há nada de DOM além do canvas.
 */
import {
  ACESFilmicToneMapping,
  LinearSRGBColorSpace,
  NoToneMapping,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  WebGLRenderer,
  type WebGLRendererParameters,
} from "three";
import { criaNavalha } from "../corte/navalha";
import { criaBancada, type Bancada } from "./bancada";
import { fotografaAmbiente, type Ambiente } from "./ambiente";
import { C, CANAIS, aplicaCamera, formatoDe, lugarDoLogo, montaCaminho, olhar, type Caminho, type LugarLogo, type TrechoCena } from "./camera";
import camerasJson from "./cameras.json";
import cenaJson from "./cena.json";
import { carregaSalao, respira } from "./salao";
import { criaSinuca } from "./sinuca";
import { criaComuns } from "./sombreador";
import { criaTubos } from "./tubos";
import type { CamerasJson, CenaId, CenaJson, CorteControle, Formato, MedidasPalco, Peca, PecaContexto } from "./tipos";

const cameras = camerasJson as unknown as CamerasJson;
const { camera: C2 } = (cenaJson as unknown as CenaJson).z;

export interface OpcoesMotor {
  canvas: HTMLCanvasElement;
  base: string;
  /** celular: texturas menores e reflexo menor */
  leve: boolean;
  /** fixa a densidade e desliga a queda automática (captura dos pôsteres) */
  dprFixo?: number;
  /** só na rota de teste: câmera solta [x, y, z, alvo x, y, z, fov, desvio x, y] */
  olho?: number[];
  /** lugar e opacidade do Z sólido (SVG) sobre o 3D */
  aoLogo(lugar: LugarLogo, opacidade: number): void;
  /** a peça "Passe a máquina" está pronta para a página ligar os botões */
  aoCorte(controle: CorteControle): void;
}

/** Estado de um quadro, preenchido pelo diretor num objeto só. */
export interface Quadro {
  /** cena 3D que mais aparece agora; null = nenhuma */
  cena: CenaId | null;
  /** rolagem em px */
  y: number;
  dt: number;
  tempo: number;
  /** ponteiro em -1..1; (0, 0) quando não há mouse */
  px: number;
  py: number;
}

export interface Motor {
  tamanho(w: number, h: number): void;
  trechos(t: TrechoCena[]): void;
  /** desenha se for preciso; devolve se desenhou */
  quadro(q: Quadro): boolean;
  medidas: MedidasPalco;
  dispose(): void;
}

interface Grau {
  dpr: number;
  reflexo: number;
}
/** Degraus de qualidade: se o quadro passar de 20 ms por um tempo, desce um. */
const GRAUS: Record<"mesa" | "leve", Grau[]> = {
  mesa: [
    { dpr: 1.25, reflexo: 0.5 },
    { dpr: 1, reflexo: 0.42 },
    { dpr: 0.82, reflexo: 0.4 },
    { dpr: 0.68, reflexo: 0.36 },
  ],
  leve: [
    { dpr: 1.6, reflexo: 0.42 },
    { dpr: 1.3, reflexo: 0.4 },
    { dpr: 1, reflexo: 0.4 },
    { dpr: 0.8, reflexo: 0.36 },
  ],
};

const LUZ_NO_Z = 0.44;
/** a que distância do ponto certo (C2, em metros) as letras do logo acendem e apagam, e em quanto tempo somem */
const LETRAS = { acende: 0.1, apaga: 0.16, some: 0.25 };

/** trecho da cena do Z sem a primeira cadeira: C2 fica dentro dela. As duas pontas caem com ela fora do quadro (util/cadeira.mjs) */
const SEM_CADEIRA = [0.27, 0.93] as const;
/** o logo cheio sai de cena inteiro, com a sala ainda escura, antes de o teto acender de novo */
const LOGO_SAI = [0.84, 0.93] as const;

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function criaMotor(op: OpcoesMotor): Promise<Motor> {
  const parametros: WebGLRendererParameters = {
    canvas: op.canvas,
    antialias: true,
    alpha: false,
    stencil: false,
    powerPreference: "high-performance",
  };
  const renderer = new WebGLRenderer(parametros);
  renderer.outputColorSpace = LinearSRGBColorSpace; // a curva e o sRGB ficam no sombreador do salão
  renderer.setClearColor(0x000000, 1);
  renderer.info.autoReset = false;

  const comuns = criaComuns();
  const tubos = criaTubos(comuns);
  const salao = await carregaSalao({ base: op.base, comuns, renderer, leve: op.leve }).catch((e: unknown) => {
    tubos.dispose();
    renderer.dispose();
    throw e;
  });
  const cena = new Scene();
  cena.matrixWorldAutoUpdate = false;
  const sinuca = criaSinuca(comuns, op.leve);
  cena.add(salao.grupo, tubos.grupo, sinuca.grupo);
  tubos.grupo.traverse((o) => o.layers.enable(1));

  const cam = new PerspectiveCamera(60, 16 / 9, 0.05, 40);
  cam.matrixAutoUpdate = true;
  let ambiente: Ambiente | null = null;
  let bancada: Bancada | null = null;
  let corte: (Peca & CorteControle) | null = null;
  let vivo = true;
  /* peças com material do three usam a curva e o sRGB do próprio renderer */
  const modoPeca = (ligado: boolean) => {
    renderer.toneMapping = ligado ? ACESFilmicToneMapping : NoToneMapping;
    renderer.outputColorSpace = ligado ? SRGBColorSpace : LinearSRGBColorSpace;
  };
  /* quem espera uma folga da rolagem para trabalhar; solto em `quadro` */
  let esperando: (() => void)[] = [];
  /** sem 3D na tela sobra tempo no quadro: enquanto não passar deste relógio, a próxima fatia vai em seguida */
  let sobraAte = 0;
  const folga = () => (performance.now() < sobraAte ? Promise.resolve() : new Promise<void>((ok) => (vivo ? void esperando.push(ok) : ok())));
  const contexto = (): PecaContexto => ({ renderer, nivel: op.leve ? "baixo" : "alto", env: ambiente?.pmrem ?? null, base: op.base, folga });

  const graus = GRAUS[op.leve ? "leve" : "mesa"];
  let grau = 0;
  let w = 1;
  let h = 1;
  let formato: Formato = "d";
  let caminho: Caminho | null = null;
  let lista: TrechoCena[] = [];
  let trechoZ: TrechoCena | null = null;
  let trechoNavalha: TrechoCena | null = null;
  let trechoMaquina: TrechoCena | null = null;
  let trechoSinuca: TrechoCena | null = null;

  const canais = new Float64Array(CANAIS);
  const vistos = new Float64Array(CANAIS + 2);
  const lugar: LugarLogo = { x: 0, y: 0, s: 1 };
  let ultimaOpacidade = -1;
  /* logo cheio: entra por tempo, para nunca descansar meio transparente sobre o neon, e só esvazia na volta */
  let cadeiraFora = false;
  let cheio = false;
  let zCheio = 0;
  let ySuave = 0;
  let parado = true; // não desenhou no quadro anterior
  let sujo = true;
  let desvioX = 0;
  let desvioY = 0;
  /* segundos desde que as letras acenderam e quanto resta delas */
  let letras = 0;
  let vida = 0;
  let estreia = true;
  let quieta = 0;
  /** quadros desde a última fatia da montagem solta durante a rolagem */
  let jejum = 0;
  let codigoPedido = false;
  let yAntes = -1;
  let mediaDt = 0;
  let lentos = 0;
  /* a última descida de grau ajudou? se não, o gargalo é o processador e a imagem boa volta */
  let prova = 0;
  let mediaAntes = 0;
  let semGanhoEm = "";
  let semGanho = 0;

  const medidas: MedidasPalco = {
    cena: "",
    p: 0,
    quadros: 0,
    dpr: 1,
    chamadas: 0,
    triangulos: 0,
    reflexo: 0,
    pronto: false,
    corte: "longe",
    corteMs: 0,
    corteEsperas: 0,
  };

  function aplicaTamanho() {
    const teto = op.dprFixo ?? Math.min(graus[grau].dpr, window.devicePixelRatio || 1);
    renderer.setPixelRatio(teto);
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(comuns.uRes.value);
    const fracao = op.dprFixo ? 0.5 : graus[grau].reflexo;
    salao.piso.tamanho(comuns.uRes.value.x, comuns.uRes.value.y, fracao);
    bancada?.tamanho(w, h);
    corte?.resize(w, h);
    medidas.dpr = teto;
    medidas.reflexo = fracao;
    sujo = true;
  }

  function remonta() {
    formato = formatoDe(w, h);
    caminho = lista.length ? montaCaminho(cameras, formato, lista, h) : null;
    trechoZ = lista.find((t) => t.id === "z") ?? null;
    trechoNavalha = lista.find((t) => t.id === "navalha") ?? null;
    trechoMaquina = lista.find((t) => t.id === "maquina") ?? null;
    trechoSinuca = lista.find((t) => t.id === "sinuca") ?? null;
    sujo = true;
    ultimaOpacidade = -1;
    if (!caminho || !trechoZ) return;
    /* o logo cheio não anda com a câmera: fica onde C2 o põe e sai da tela com a página, junto com a cena */
    caminho.avalia(trechoZ.ini + 0.6 * (trechoZ.fim - trechoZ.ini), canais);
    aplicaCamera(cam, canais, w, h, formato);
    lugarDoLogo(cam, w, h, C2.focalPx, C2.centroPx, lugar);
  }

  /** o piso aparece? (algum canto de baixo da tela aponta para o chão dentro do salão) */
  function pisoAparece(): boolean {
    const pi = cam.projectionMatrixInverse.elements;
    const m = cam.matrixWorld.elements;
    for (let i = 0; i < 4; i++) {
      const nx = i & 1 ? 1 : -1;
      const ny = i & 2 ? 1 : -1;
      const x = pi[0] * nx + pi[12];
      const y = pi[5] * ny + pi[13];
      const dx = m[0] * x + m[4] * y - m[8];
      const dy = m[1] * x + m[5] * y - m[9];
      const dz = m[2] * x + m[6] * y - m[10];
      if (dy < -0.08 * Math.hypot(dx, dz)) return true;
    }
    return false;
  }

  function desenhaSalao() {
    renderer.info.reset();
    const pn = pNavalha();
    const naBancada = bancada && pn > -0.5 && pn < 1.95 ? bancada : null;
    const macro = naBancada ? suave(-0.28, 0, pn) : 0;
    if (macro < 1) {
      if (pisoAparece()) {
        comuns.uReflGanho.value = 1;
        salao.piso.desenha(renderer, cena, cam);
      }
      renderer.setRenderTarget(null);
      renderer.render(cena, cam);
    }
    if (naBancada) {
      if (macro > 0) naBancada.borra(cena, cam);
      naBancada.desenha(cam, macro, modoPeca);
    }
  }

  const pNavalha = () => (trechoNavalha ? (ySuave - trechoNavalha.ini) / (trechoNavalha.fim - trechoNavalha.ini) : -9);

  /** cria o corte longe dos olhos: a montagem do cabelo trava a página por um instante */
  async function buscaCorte() {
    medidas.corte = "vindo";
    try {
      const { criaCorte } = await import("../corte/corte");
      await folga();
      if (!vivo) return;
      const inicio = performance.now();
      modoPeca(true);
      const promessa = criaCorte(contexto()); // compila já com a curva das peças
      modoPeca(false);
      const nova = await promessa;
      if (!vivo) return nova.dispose();
      corte = nova;
      nova.resize(w, h);
      medidas.corte = "pronto";
      medidas.corteMs = Math.round(performance.now() - inicio);
      op.aoCorte(nova);
    } catch (erro) {
      medidas.corte = "falhou";
      if (process.env.NODE_ENV !== "production") console.error("[palco] corte", erro);
    }
  }

  let corteAtivo = false;
  function ligaCorte(sim: boolean) {
    if (sim === corteAtivo) return;
    corteAtivo = sim;
    corte?.ativa?.(sim);
  }

  function desenhaCorte(q: Quadro, dt: number) {
    if (!corte || !trechoMaquina) return false;
    ligaCorte(true);
    const p = Math.min(1, Math.max(0, (q.y - trechoMaquina.ini) / (trechoMaquina.fim - trechoMaquina.ini)));
    corte.update(q.tempo, dt, p);
    if (!parado && !sujo) vigiaTempo(q.dt);
    sujo = false;
    parado = false;
    renderer.info.reset();
    modoPeca(true);
    renderer.setRenderTarget(null);
    renderer.render(corte.scene, corte.camera);
    modoPeca(false);
    vistos[0] = NaN; // o salão precisa redesenhar quando voltar
    conta();
    return true;
  }

  function conta() {
    medidas.quadros++;
    medidas.chamadas = renderer.info.render.calls;
    medidas.triangulos = renderer.info.render.triangles;
  }

  function luzes(dt: number): boolean {
    const longe = Math.hypot(canais[0] - C2.pos[0], canais[1] - C2.pos[1], canais[2] - C2.pos[2]);
    if (longe < LETRAS.acende || (vida > 0 && longe < LETRAS.apaga)) {
      /* a página que já abre neste ponto nasce igual ao pôster: com tudo aceso */
      if (vida <= 0) letras = estreia || op.dprFixo ? 9 : 0;
      vida = 1;
    } else vida = Math.max(0, vida - dt / LETRAS.some);
    letras = Math.min(9, letras + Math.min(dt, 0.05));
    estreia = false;
    const mudou = tubos.atualiza(canais[C.frente], canais[C.fundo], canais[C.extra], canais[C.z], letras, vida, suave(0, 1, zCheio));
    const { frente, fundo, extra } = tubos.luz;
    /* no Z a luz assada cai mais que os tubos: o mármore escurece atrás do MA e as letras ganham contraste */
    const recuo = 1 - (1 - LUZ_NO_Z) * suave(0.5, 1, canais[C.z]);
    comuns.uGrupo.value.set(frente * recuo, fundo * recuo, extra);
    comuns.uEnvGanho.value = ambiente ? (frente * 0.45 + fundo * 0.35) * recuo + extra * 0.2 : 0;
    return mudou;
  }

  function olhoSolto(o: number[]) {
    canais.set(o.slice(0, 3), C.pos);
    canais.set(olhar([o[0], o[1], o[2]], [o[3], o[4], o[5]]), C.quat);
    canais[C.fov] = o[6];
    canais[C.desvio] = o[7] ?? 0;
    canais[C.desvio + 1] = o[8] ?? 0;
    canais[C.cabe] = 0;
    canais[C.alto] = 0;
  }

  /* leve deriva da câmera com o mouse; some no platô do Z */
  function deriva(px: number, py: number, dt: number) {
    const k = 1 - Math.exp(-3.2 * dt);
    desvioX += (px - desvioX) * k;
    desvioY += (py - desvioY) * k;
    if (Math.abs(px - desvioX) < 0.0008) desvioX = px;
    if (Math.abs(py - desvioY) < 0.0008) desvioY = py;
    const f = 1 - suave(0.25, 0.9, canais[C.z]);
    if (f <= 0) return;
    const e = cam.matrixWorld.elements;
    const ax = desvioX * 0.07 * f;
    const ay = -desvioY * 0.035 * f;
    cam.position.x += e[0] * ax + e[4] * ay;
    cam.position.y += e[1] * ax + e[5] * ay;
    cam.position.z += e[2] * ax + e[6] * ay;
    cam.rotateY((desvioX * 0.07 * f) / 4.5);
    cam.rotateX((desvioY * 0.035 * f) / 4.5);
    cam.updateMatrixWorld(true);
  }

  /** o logo enche em C2 e continua cheio até sair da tela; a primeira cadeira só troca de estado fora do quadro */
  function enche(dt: number) {
    if (!trechoZ) return;
    const p = (ySuave - trechoZ.ini) / (trechoZ.fim - trechoZ.ini);
    medidas.p = p;
    const semCadeira = p > SEM_CADEIRA[0] && p < SEM_CADEIRA[1];
    if (semCadeira !== cadeiraFora) {
      cadeiraFora = semCadeira;
      salao.cadeiraFrente(!semCadeira);
      sujo = true;
    }
    cheio = p > (cheio ? 0.58 : 0.59);
    const passo = op.dprFixo || (parado && !estreia) ? 1 : dt / 0.18;
    zCheio = Math.min(1, Math.max(0, zCheio + (cheio ? passo : -passo)));
  }

  function logo() {
    const o = suave(0, 1, zCheio) * (1 - suave(LOGO_SAI[0], LOGO_SAI[1], medidas.p));
    if (o === ultimaOpacidade && o === 0) return;
    ultimaOpacidade = o;
    op.aoLogo(lugar, o);
  }

  function vigiaTempo(dt: number) {
    if (op.dprFixo || semGanho > 1) return;
    const agora = Math.min(dt, 0.2); // um soluço só não derruba a imagem
    mediaDt = mediaDt ? mediaDt + (agora - mediaDt) * 0.05 : agora;
    if (prova > 0) {
      if (--prova > 0 || mediaDt < mediaAntes * 0.92) return;
      semGanhoEm = medidas.cena;
      semGanho++;
      grau--;
      mediaDt = 0;
      aplicaTamanho();
      return;
    }
    if (semGanhoEm === medidas.cena) return;
    lentos = mediaDt > 0.02 ? lentos + 1 : 0;
    if (lentos > 24 && grau < graus.length - 1) {
      mediaAntes = mediaDt;
      prova = 45;
      grau++;
      lentos = 0;
      mediaDt = 0;
      aplicaTamanho();
    }
  }

  const motor: Motor = {
    medidas,
    tamanho(nw, nh) {
      if (nw === w && nh === h) return;
      w = Math.max(1, nw);
      h = Math.max(1, nh);
      aplicaTamanho();
      remonta();
    },
    trechos(t) {
      lista = t;
      remonta();
    },
    quadro(q) {
      /*
       * a máquina é montada com a página quieta ou, rolando, a partir de três telas antes. Até uma tela e meia,
       * só em quadro que veio no tempo; dali em diante, em todos. Na galeria (sem 3D) cabem duas fatias por quadro
       */
      quieta = Math.abs(q.y - yAntes) < 0.5 ? quieta + Math.min(q.dt, 0.1) : 0;
      yAntes = q.y;
      const falta = trechoMaquina ? Math.max(trechoMaquina.ini - q.y, q.y - trechoMaquina.fim) / h : 99;
      const perto = falta < 1.5;
      if (falta < 5 && !codigoPedido) {
        codigoPedido = true;
        void import("../corte/corte").catch(() => {}); // só baixa o código; quem monta é o buscaCorte
      }
      if (medidas.corte === "longe" && trechoMaquina && (falta < 3 || (quieta > 1 && !op.dprFixo))) void buscaCorte();
      if (esperando.length) {
        sobraAte = !q.cena && q.dt < 0.021 ? performance.now() + 5.5 : 0;
        if (perto || quieta > 0.3) {
          const soltos = esperando;
          esperando = [];
          for (const ok of soltos) ok();
        } else if (falta < 3 && ++jejum > (q.dt >= 0.021 ? 6 : q.cena ? 1 : 0)) {
          jejum = 0;
          esperando.shift()?.();
        } else medidas.corteEsperas++;
      }
      if (!q.cena || !caminho) {
        parado = true;
        ligaCorte(false);
        return false;
      }
      medidas.cena = q.cena;
      const dt = Math.min(q.dt, 0.1);
      if (q.cena === "maquina") return desenhaCorte(q, dt);
      ligaCorte(false);
      if (parado || Math.abs(q.y - ySuave) > h * 2.5) ySuave = q.y;
      else {
        ySuave += (q.y - ySuave) * (1 - Math.exp(-(op.leve ? 10 : 14) * dt));
        if (Math.abs(q.y - ySuave) < 0.08) ySuave = q.y;
      }
      caminho.avalia(ySuave, canais);
      if (op.olho) olhoSolto(op.olho);
      aplicaCamera(cam, canais, w, h, formato);
      deriva(q.px, q.py, dt);
      enche(dt);
      const luzMudou = luzes(dt);
      logo();
      const pn = pNavalha();
      const navalhaMudou = bancada?.pose(suave(0.1, 0.68, pn), Math.min(1, Math.max(0, (pn - 0.6) / 0.36))) ?? false;

      const tacadaMudou = sinuca.pose(trechoSinuca ? (ySuave - trechoSinuca.ini) / (trechoSinuca.fim - trechoSinuca.ini) : 0);

      let mexeu = sujo || luzMudou || navalhaMudou || tacadaMudou || parado;
      for (let i = 0; i < CANAIS; i++) {
        if (!(Math.abs(vistos[i] - canais[i]) <= 1e-5)) mexeu = true;
      }
      if (Math.abs(vistos[CANAIS] - desvioX) > 4e-4 || Math.abs(vistos[CANAIS + 1] - desvioY) > 4e-4) mexeu = true;
      if (!mexeu) return false;
      vistos.set(canais);
      vistos[CANAIS] = desvioX;
      vistos[CANAIS + 1] = desvioY;
      if (!parado && !sujo) vigiaTempo(q.dt);
      sujo = false;
      parado = false;
      desenhaSalao();
      conta();
      return true;
    },
    dispose() {
      vivo = false;
      for (const ok of esperando) ok();
      ligaCorte(false);
      corte?.dispose();
      bancada?.dispose();
      ambiente?.dispose();
      tubos.dispose();
      sinuca.dispose();
      salao.dispose();
      renderer.dispose();
    },
  };

  /* tudo pronto antes de aparecer: sombreadores compilados e o salão fotografado para os reflexos */
  aplicaTamanho();
  tubos.atualiza(1, 1, 1, 0, 0, 0, 0);
  sinuca.pose(0);
  comuns.uGrupo.value.set(1, 1, 1);
  await renderer.compileAsync(cena, cam);
  await respira();
  ambiente = fotografaAmbiente(renderer, cena, comuns, op.leve ? 256 : 512);
  await respira();
  bancada = criaBancada(renderer, salao, comuns, criaNavalha(contexto()), op.leve);
  await bancada.prepara(cam, modoPeca);
  /* a madeira nítida do close não segura o primeiro quadro; só a captura do pôster espera por ela */
  if (!op.leve) {
    const chega = bancada.aproxima(`${op.base}t-pinho-perto.webp`, op.dprFixo ? undefined : folga).then((ok) => {
      if (ok) sujo = true;
    });
    if (op.dprFixo) await chega;
  }
  sujo = true;
  medidas.pronto = true;
  return motor;
}
