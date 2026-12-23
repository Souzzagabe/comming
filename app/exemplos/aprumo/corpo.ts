// O corpo e a roupa mudam de altura e de largura esticando a própria foto por zonas: rosto, mãos e
// pés só trocam de lugar. Tudo aqui é conta pura, sem tela, para poder testar fora da página.

import contorno from "./contorno.json";

export type Quem = "dora" | "ravi";
export type Corpo = { altura: number; peso: number; busto: number; cintura: number; quadril: number };
/** Sobra (+) ou falta (−) de tecido em cada parte, em centímetros de contorno. `comprimento` é a barra. */
export type Folga = { busto: number; cintura: number; quadril: number; comprimento: number };
/** Como a peça se prende: de onde ela pende, onde termina, até que altura a manga vai, e se a barra precisa cobrir o short de baixo. */
export type Molde = { alto: number; barra: number; manga: number; perna: boolean; chao: boolean; cobre: boolean; larga?: boolean; dentro?: boolean; /** a blusa que cai por cima desta peça */ sob?: { barra: number; folga: Folga } };

type Lei = readonly [c: number, peso: number, altura: number];
/** medida = c · (peso / 70)^a · (altura / 170)^b. Origem de cada linha: pesquisa.md do projeto. */
const CONTORNO: Record<Quem, Record<"busto" | "cintura" | "quadril", Lei>> = {
  dora: { busto: [94.22, 0.5233, -0.5704], cintura: [84.96, 0.7186, -0.8967], quadril: [102.24, 0.5197, -0.436] },
  ravi: { busto: [97.47, 0.5084, -0.4917], cintura: [83.7, 0.7277, -0.8234], quadril: [94.74, 0.4783, -0.3249] },
};
type Zona = "cabeca" | "ombro" | "peito" | "cintura" | "quadril" | "coxa" | "joelho" | "panturrilha" | "canela" | "pe" | "braco" | "antebraco" | "mao";
/** Quanto a largura vista de frente muda com peso e altura (expoentes). */
const LARGURA: Record<Quem, Record<Zona, readonly [number, number]>> = {
  dora: { cabeca: [0.048, 0.4], ombro: [0.374, -0.239], peito: [0.317, -0.09], cintura: [0.636, -0.625], quadril: [0.409, -0.157], coxa: [0.576, -0.535], joelho: [0.42, -0.3], panturrilha: [0.411, -0.239], canela: [0.253, 0.091], pe: [0.139, 0.232], braco: [0.632, -0.75], antebraco: [0.384, -0.206], mao: [0.187, 0.288] },
  ravi: { cabeca: [0.084, 0.35], ombro: [0.364, -0.214], peito: [0.27, 0.017], cintura: [0.622, -0.563], quadril: [0.36, -0.032], coxa: [0.573, -0.538], joelho: [0.4, -0.29], panturrilha: [0.416, -0.315], canela: [0.273, 0.059], pe: [0.141, 0.308], braco: [0.549, -0.626], antebraco: [0.368, -0.188], mao: [0.193, 0.255] },
};

export const PADRAO: Record<Quem, { altura: number; peso: number }> = { dora: { altura: 170, peso: 65 }, ravi: { altura: 182, peso: 80 } };
export const FAIXA = { altura: [130, 220], peso: [30, 220] } as const;

const lei = ([c, a, b]: Lei, peso: number, altura: number) => c * (peso / 70) ** a * (altura / 170) ** b;
export const estimar = (q: Quem, altura: number, peso: number) => ({
  busto: lei(CONTORNO[q].busto, peso, altura),
  cintura: lei(CONTORNO[q].cintura, peso, altura),
  quadril: lei(CONTORNO[q].quadril, peso, altura),
});
export const corpoDe = (q: Quem, m: { altura: number; peso: number; busto?: number; cintura?: number; quadril?: number }): Corpo => {
  const e = estimar(q, m.altura, m.peso);
  return { altura: m.altura, peso: m.peso, busto: m.busto ?? e.busto, cintura: m.cintura ?? e.cintura, quadril: m.quadril ?? e.quadril };
};

// ---------- a foto medida: contorno do corpo linha por linha, de cada lado, em pixels a partir do meio
/** [y, dentro da perna, fora do tronco ou da perna, dentro do braço, fora do braço] */
type Linha = readonly number[];
const CHAO = 1485;
/** pescoço e ombro, onde o contorno da foto se mistura com o cabelo e com a gola */
const ALTO: Record<Quem, readonly Linha[]> = {
  dora: [[385, 0, 52, 90, 120], [430, 0, 100, 112, 150]],
  ravi: [[300, 0, 60, 100, 130], [345, 0, 112, 118, 168]],
};

/** Por onde a foto se separa entre a mão e o quadril, que ali se encostam: [y, distância do meio] de cada lado. */
const FENDA: Record<Quem, { esquerda: readonly (readonly [number, number])[]; direita: readonly (readonly [number, number])[]; punho: number }> = {
  dora: {
    esquerda: [[855, 148], [870, 142.5], [885, 142], [905, 141], [930, 139.5], [941, 138.5], [955, 135], [970, 133], [976, 135], [1076, 235]],
    direita: [[855, 141], [867, 138], [880, 135.5], [905, 135], [930, 133.5], [941, 133], [955, 132], [965, 131], [974, 133], [1074, 233]],
    punho: 862,
  },
  ravi: {
    esquerda: [[735, 160], [765, 160], [780, 157], [795, 155], [810, 151], [825, 148], [845, 144.5], [860, 142], [875, 139], [892, 136], [900, 137], [905, 141], [1005, 241]],
    direita: [[735, 146], [755, 150], [780, 149], [797, 144], [810, 141], [825, 137], [845, 136], [875, 133], [885, 131], [895, 133], [905, 136], [1005, 236]],
    punho: 800,
  },
};

const entre = (a: number, b: number, x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const macio = (a: number, b: number, x: number) => {
  const f = entre(a, b, x);
  return f * f * (3 - 2 * f);
};
const mistura = (a: number, b: number, f: number) => a + (b - a) * f;
/** Interpola numa lista de pares [x, valor] em ordem crescente. */
const curva = (pares: readonly (readonly [number, number])[], x: number) => {
  if (x <= pares[0][0]) return pares[0][1];
  for (let i = 1; i < pares.length; i++) if (x < pares[i][0]) return mistura(pares[i - 1][1], pares[i][1], entre(pares[i - 1][0], pares[i][0], x));
  return pares[pares.length - 1][1];
};

export const PX_CM = 7.7;
/** Um centímetro a mais de contorno abre isto de cada lado, na foto. */
const LADO = 1.9;

export type Dobra = (x: number, y: number, para: Float32Array, i: number) => void;

/** Quanto a peça mais larga do look empurra os braços para fora, em pixels. */
export const abertura = (f: Folga) => Math.min(36, Math.max(0, f.busto, f.cintura, f.quadril) * LADO);

/** Quantos pixels um ponto da foto está para fora da linha entre tronco e braço. Acima da axila ela se abre: ali os dois são um só. */
export const fenda = (q: Quem) => {
  const F = contorno[q];
  const lados = (["esquerda", "direita"] as const).map((l) => [
    ...F[l].filter(([y]) => y >= F.axila && y < FENDA[q][l][0][0] - 4).map(([y, , xt, b]) => [y, (xt + b) / 2] as const),
    ...FENDA[q][l],
  ]);
  return (x: number, y: number) => {
    const px = x - F.cx;
    const c = lados[px < 0 ? 0 : 1];
    return Math.abs(px) - curva(c, y) - Math.max(0, c[0][0] - y);
  };
};
/** Altura da foto onde a mão começa. */
export const punho = (q: Quem) => FENDA[q].punho;

/**
 * Devolve a função que leva um ponto da foto ao lugar dele no corpo pedido.
 * Sem `peca`, vale para o corpo; com ela, soma a sobra ou a falta de tecido daquele tamanho.
 * `so` leva um lado da fenda sem esticar o outro: a mão se afasta do quadril inteira.
 */
export function dobrar(q: Quem, corpo: Corpo, abre = 0, peca?: { molde: Molde; folga: Folga } | null, so?: "tronco" | "braco"): Dobra {
  const F = contorno[q];
  // daqui para fora a foto esticada deixa de convencer: o desenho para, a sugestão de tamanho não
  const P = Math.min(2.6, Math.max(0.52, corpo.peso / PADRAO[q].peso));
  const A = corpo.altura / PADRAO[q].altura;
  const base = estimar(q, corpo.altura, corpo.peso);
  const s = (z: Zona) => P ** LARGURA[q][z][0] * A ** LARGURA[q][z][1];
  const s1 = {
    cabeca: s("cabeca"), ombro: s("ombro"),
    peito: s("peito") * (corpo.busto / base.busto) ** 0.6,
    cintura: s("cintura") * (corpo.cintura / base.cintura) ** 0.88,
    quadril: s("quadril") * (corpo.quadril / base.quadril) ** 0.8,
    coxa: s("coxa") * (corpo.quadril / base.quadril) ** 0.8,
    joelho: s("joelho"), panturrilha: s("panturrilha"), canela: s("canela"), pe: s("pe"), braco: s("braco"), antebraco: s("antebraco"), mao: s("mao"),
  };

  // ---- altura: cada junta sobe ou desce na proporção medida em gente de verdade
  const H = CHAO - F.topo;
  const topo = CHAO - H * A;
  const queixo = topo + (F.queixo - F.topo) * s1.cabeca;
  const sobe = (y: number, e: number) => CHAO - (CHAO - y) * A ** e;
  const ombroY = Math.max(queixo + (F.ombro - F.queixo) * 0.55, sobe(F.ombro, 1.04));
  const ys: [number, number][] = [
    [F.topo - 200, topo - 200 * s1.cabeca], [F.topo, topo], [F.queixo, queixo], [F.ombro, ombroY], [F.umbigo, sobe(F.umbigo, 1.25)],
    [F.virilha, sobe(F.virilha, 1.29)], [F.joelho, sobe(F.joelho, 1.22)], [F.tornozelo, sobe(F.tornozelo, 0.6)], [CHAO, CHAO], [CHAO + 200, CHAO + 200],
  ];

  // ---- largura
  const tronco = [[F.ombro, s1.peito], [F.axila, s1.peito], [mistura(F.axila, F.umbigo, 0.75), mistura(s1.peito, s1.cintura, 0.85)], [F.umbigo, s1.cintura], [mistura(F.umbigo, F.virilha, 0.62), mistura(s1.cintura, s1.quadril, 0.8)], [F.virilha, s1.quadril]] as const;
  const perna = [[F.virilha, s1.coxa], [mistura(F.virilha, F.joelho, 0.6), mistura(s1.coxa, s1.joelho, 0.35)], [F.joelho, s1.joelho], [F.joelho + 90, s1.panturrilha], [F.tornozelo, s1.canela], [F.tornozelo + 70, s1.pe], [CHAO, s1.pe]] as const;
  const braco = [[F.ombro, s1.ombro], [F.axila, s1.braco], [F.umbigo, s1.antebraco], [F.virilha - 60, s1.mao], [CHAO, s1.mao]] as const;

  const m = peca?.molde;
  const f = peca?.folga;
  // sobra ou falta de tecido em cada altura do corpo
  const folgaNa = (t: Folga, y: number) => curva([[F.axila, t.busto], [F.umbigo, t.cintura], [mistura(F.umbigo, F.virilha, 0.75), t.quadril], [CHAO, t.quadril]], y);
  const sob = m?.sob;
  const barraDeCima = sob ? sob.barra + sob.folga.comprimento * PX_CM : 0;
  const folgaEm = (y: number) => {
    if (!f) return 0;
    const g = folgaNa(f, y);
    if (!sob || y > barraDeCima) return g;
    // por baixo da blusa a calça não sobra mais do que ela: senão o cós aparece do lado de fora
    return mistura(Math.min(g, folgaNa(sob.folga, y)), g, macio(barraDeCima - 70, barraDeCima, y));
  };

  const esq = medirLado("esquerda");
  const dir = medirLado("direita");

  function medirLado(de: "esquerda" | "direita") {
  const linhas: readonly Linha[] = [...ALTO[q], ...F[de]];
  const corte = FENDA[q][de];
  const ateMao = (c: number) => curva(F[de].map((l) => [l[0], l[c]] as const), corte[0][0]);
  const daMao = [ateMao(2), curva(F[de].map((l) => [l[0], l[2]] as const), F.dedos + 40)];
  const n = linhas.length;
  const Y = new Float32Array(n);
  const X = new Float32Array(n * 5);
  const D = new Float32Array(n * 5);
  /** quanto da distância entre corpo e roupa some quando a peça aperta */
  const cola = new Float32Array(n);
  let maior = 0;
  /** o ponto mais largo até aqui: dali para baixo o pano cai reto */
  let caimento = -99;
  let quadrilFora = 0;
  let centro = 0;
  linhas.forEach(([y, xi, xt, b, e], i) => {
    Y[i] = y;
    // onde a mão encosta no quadril, a foto só mostra o corpo até ela: o contorno segue reto por trás
    let reto = 0;
    if (y > corte[0][0] && y < F.dedos) {
      const c = curva(corte, y);
      reto = Math.max(0, mistura(daMao[0], daMao[1], entre(corte[0][0], F.dedos + 40, y)) - c);
      xt = Math.min(xt, c - 1);
      b = Math.max(b, c + 1);
    }
    let di = 0;
    let dt: number;
    if (y < F.virilha) {
      dt = xt * (curva(tronco, y) - 1);
      if (y < F.ombro) dt = xt * (mistura(s1.cabeca, s1.peito, entre(F.queixo, F.ombro, y)) - 1);
      quadrilFora = dt;
    } else {
      const w = xt - xi;
      const w2 = w * curva(perna, y);
      if (!centro) centro = xt * (s1.quadril - 1) - (w2 - w) / 2;
      const c = (xi + xt) / 2 + mistura(centro, centro * 0.55 + (s1.coxa - 1) * 14, entre(F.virilha, F.tornozelo, y));
      let dentro = c - w2 / 2;
      let fora = c + w2 / 2;
      if (dentro < 1.5) {
        // coxas que se encostam: a largura vai toda para fora, sem passar do quadril
        fora = Math.max(xt * mistura(s1.quadril, 1, 0.1), Math.min(fora + (1.5 - dentro) * 0.6, xt * s1.quadril * 1.04));
        dentro = 1.5;
      }
      di = dentro - xi;
      dt = fora - xt;
    }
    // os braços acompanham o tronco e nunca entortam para dentro no cotovelo
    const ombroFora = xt * (s1.peito - 1);
    if (y <= F.axila) maior = Math.max(ombroFora, y < F.ombro ? -99 : dt);
    else if (y < F.dedos + 40) maior = Math.max(maior, dt);
    const solto = abre * macio(F.ombro, F.umbigo, y) * (1 - macio(F.dedos + 20, F.dedos + 160, y));
    const magro = centro || quadrilFora;
    let db = (maior > 0 ? maior : mistura(ombroFora, Math.max(magro, dt), macio(F.ombro, F.dedos, y))) + solto;
    let de = db + (e - b) * (curva(braco, y) - 1);
    if (y > F.dedos + 5) {
      // abaixo da mão o casaco e a saia voltam devagar para perto da perna
      const some = macio(F.dedos, Math.max(F.dedos + 150, m?.barra ?? 0), y);
      db = mistura(db, dt, some);
      de = mistura(de, dt, some);
    }
    // saia, vestido e casaco caem por fora das pernas, a partir do ponto mais largo
    if (m && !m.perna && y > F.umbigo) {
      dt = Math.max(dt, caimento);
      di = (dt * xi) / xt;
    }
    caimento = Math.max(caimento, y < F.ombro ? -99 : dt);
    if (!m || m.perna) dt += reto;
    // ---- tecido
    if (f && m) {
      const g = folgaEm(y);
      const abaixo = macio(F.dedos, F.dedos + 120, y);
      if (g > 0) {
        const L = Math.min(46, g * LADO);
        const noOmbro = macio(F.ombro - 20, F.axila + 30, y);
        dt = Math.min(dt + L * noOmbro, b + db - xt - 2 + (m.alto > F.axila + 60 ? 90 * macio(F.dedos - 10, F.dedos + 330, y) : 400 * abaixo));
        if (m.perna && y > F.virilha) di = Math.max(di - L * 0.45, 1.5 - xi);
        if (y < m.manga) de += L * 0.42 * macio(F.ombro - 30, F.axila, y);
        else if (y > F.dedos) {
          db += L * abaixo;
          de += L * abaixo;
        }
      } else {
        // calça de perna larga aperta em cima; na perna o corte continua largo
        cola[i] = Math.min(0.92, -g / 9) * (m.larga ? 1 - 0.88 * macio(F.virilha - 50, F.virilha + 90, y) : 1);
      }
    }
    if (m?.dentro) de = mistura(de, b + db + (e - b) * 0.5 - e, m.manga > F.umbigo ? 1 - macio(m.manga - 170, m.manga - 90, y) : 1);
    X.set([0, xi, xt, b, e], i * 5);
    D.set([0, di, dt, db, de], i * 5);
  });
  return { n, Y, X, D, cola };
  }
  type Lado = ReturnType<typeof medirLado>;

  // ---- barra: o comprimento da peça é dela, não da pessoa
  let desce = 0;
  if (m && f) {
    const presa = curva(ys, m.alto);
    let alvo = presa + (m.barra - m.alto) + f.comprimento * PX_CM;
    if (m.chao) alvo = Math.min(alvo, CHAO - 28);
    desce = Math.max(m.cobre ? 0 : -90, Math.min(90, alvo - curva(ys, m.barra)));
  }

  const naLinha = (lado: Lado, l: number, ax: number) => {
    const { X, D, Y } = lado;
    const o = l * 5;
    const inteiro = so ? macio(F.axila, F.axila + 45, Y[l]) : 0;
    if (inteiro) {
      const d = so === "braco" ? D[o + 3] : D[o + 2];
      if (so === "braco" ? ax < X[o + 3] : ax > X[o + 2]) return inteiro < 1 ? mistura(emLinha(lado, l, ax), d, inteiro) : d;
    }
    return emLinha(lado, l, ax);
  };
  /** Fora do tronco, na altura do braço, sem peça que prenda os dois. */
  const solta = (X: Float32Array, D: Float32Array, o: number, ax: number, c: number) => {
    if (ax >= X[o + 4]) return D[o + 4] - (ax - X[o + 4]) * c;
    if (ax >= X[o + 3]) return mistura(D[o + 3], D[o + 4], entre(X[o + 3], X[o + 4], ax));
    return mistura(D[o + 2], D[o + 3], entre(0.82, 1, entre(X[o + 2], X[o + 3], ax)));
  };
  const emLinha = ({ X, D, Y, cola }: Lado, l: number, ax: number) => {
    const o = l * 5;
    const c = cola[l];
    // abaixo da manga, e na saia e na calça, o tecido é só do tronco: não vai atrás do braço
    if (m && ax > X[o + 2] && Y[l] > m.manga && (m.perna || m.alto > F.axila + 60 || Y[l] < F.virilha - 60 || m.barra < F.dedos)) {
      // logo depois da manga a passagem é aos poucos: um salto ali espreme a foto e risca o braço
      const largou = m.manga ? macio(m.manga, m.manga + 75, Y[l]) : 1;
      const d = D[o + 2] - (ax - X[o + 2]) * c;
      return largou < 1 ? mistura(solta(X, D, o, ax, c), d, largou) : d;
    }
    if (ax >= X[o + 4]) return D[o + 4] - (ax - X[o + 4]) * c;
    let j = 1;
    while (ax > X[o + j]) j++;
    const a = X[o + j - 1];
    const b = X[o + j];
    const r = b > a ? (ax - a) / (b - a) : 1;
    // no vão entre o tronco e o braço cada lado leva a sua beirada: só o vazio do meio estica
    let d = D[o + j - 1] + (D[o + j] - D[o + j - 1]) * (j !== 3 ? r : m && Y[l] > m.manga ? entre(0.82, 1, r) : entre(0.35, 0.65, r));
    if (c && j === 3 && m && Y[l] > m.manga) d -= (ax - a) * c * (1 - r);
    if (c && m?.perna && j === 1 && b > 0) d += (b - ax) * c;
    return d;
  };

  const volta = ys.map(([a, b]) => [b, a] as const);
  /** onde ficam o lado de dentro e o de fora da perna, já no corpo pedido */
  const beirada = ({ n, Y, X, D }: Lado, y: number) => {
    let l = 0;
    while (l < n - 2 && y > Y[l + 1]) l++;
    const r = entre(Y[l], Y[l + 1], y);
    const em = (c: number) => mistura(X[l * 5 + c] + D[l * 5 + c], X[l * 5 + 5 + c] + D[l * 5 + 5 + c], r);
    return [em(1), em(2)] as const;
  };

  // a malha vem linha por linha: o que só depende da altura é contado uma vez por linha
  let deY = NaN;
  let reta = 0;
  let sobeBarra = 0;
  let passou = 0;
  let escorrega = false;
  const linhas = [esq, dir].map((lado) => ({ lado, l: 0, r: 0 }));
  const novaLinha = (y: number) => {
    deY = y;
    reta = curva(ys, y);
    for (const q of linhas) {
      const { n, Y } = q.lado;
      q.l = 0;
      while (q.l < n - 2 && y > Y[q.l + 1]) q.l++;
      q.r = entre(Y[q.l], Y[q.l + 1], y);
    }
    sobeBarra = desce && m && y > m.alto ? desce * entre(m.alto, m.barra, y) ** 1.4 : 0;
    // abaixo da barra só há punho de manga, que fica no pulso. A volta é comprida para a malha não dobrar sobre ela mesma
    if (sobeBarra && m!.barra < F.dedos) sobeBarra *= 1 - macio(m!.barra + 12, m!.barra + 50 + Math.abs(desce) * 1.7, y);
    passou = macio(F.dedos + 15, Math.min(F.dedos + 45 + Math.abs(desce) * 1.7, m && m.barra > F.dedos + 60 ? m.barra - 10 : Infinity), y);
    escorrega = !!m && passou < 1 && (m.barra > F.dedos || m.manga > F.umbigo);
  };

  return (x, y, para, i) => {
    if (y !== deY) novaLinha(y);
    const px = x - F.cx;
    const ax = Math.abs(px);
    const { lado, l, r } = linhas[px < 0 ? 0 : 1];
    const { X, Y } = lado;
    let dx: number;
    if (y <= F.queixo) dx = ax * (s1.cabeca - 1);
    else if (y < Y[0]) dx = mistura(ax * (s1.cabeca - 1), naLinha(lado, 0, ax), macio(F.queixo, Y[0], y));
    else dx = mistura(naLinha(lado, l, ax), naLinha(lado, l + 1, ax), r);
    let ny = reta;
    if (sobeBarra) {
      let quanto = sobeBarra;
      if (escorrega) {
        // onde a mão está, o recorte dela na roupa não pode sair do lugar
        const maoNaFrente = m!.barra > F.dedos;
        const recuo = maoNaFrente ? 34 * macio(F.virilha - 90, F.virilha - 40, y) : -16;
        quanto *= Math.max(1 - macio(X[l * 5 + 2] - 14 - recuo, X[l * 5 + 3] - (maoNaFrente ? 6 + recuo : -4), ax), passou);
      }
      ny += quanto;
      if (m!.perna && Math.abs(quanto) > 0.5) {
        // calça mais curta ou mais comprida: cada linha dela encosta no pedaço de perna onde foi parar
        const [d1, f1] = beirada(lado, y);
        const [d2, f2] = beirada(lado, curva(volta, ny));
        dx += mistura(d2 - d1, f2 - f1, entre(d1, Math.max(d1 + 1, f1), ax + dx));
      }
    }
    para[i] = F.cx + (px < 0 ? -1 : 1) * (ax + dx);
    para[i + 1] = ny;
  };
}
