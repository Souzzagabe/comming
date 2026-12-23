export type Lugar = "cima" | "casaco" | "baixo" | "inteiro" | "pes" | "cabeca" | "rosto" | "mao";
export type Trama = "malha" | "sarja" | "canelado" | "linho" | "la" | "couro" | "palha" | "liso";
export type Estampa = "listra" | "risca" | "flor" | "folha" | "poa" | "xadrez";

export type Cor = {
  id: string;
  nome: string;
  /** cor do tecido, detalhe (gola, sola, botão) e linha */
  hex: string;
  detalhe?: string;
  botao?: string;
  linha?: string;
  estampa?: Estampa;
  tintas?: [string, string?, string?];
};

export type Peca = {
  id: string;
  nome: string;
  /** como a peça é citada em frase: "a camiseta" */
  artigo: "a" | "o" | "os";
  lugar: Lugar;
  trama: Trama;
  preco: number;
  texto: string;
  cores: Cor[];
};

export const PECAS: Peca[] = [
  {
    id: "camiseta", nome: "Camiseta", artigo: "a", lugar: "cima", trama: "malha", preco: 89,
    texto: "Malha de algodão pesada, que não gruda no corpo.",
    cores: [
      { id: "cru", nome: "crua", hex: "#efe8d8" },
      { id: "listra", nome: "listrada", hex: "#f1ebdd", detalhe: "#24365c", estampa: "listra", tintas: ["#24365c"] },
      { id: "vinho", nome: "vinho", hex: "#6d1a2f" },
      { id: "preta", nome: "preta", hex: "#1f1e22" },
    ],
  },
  {
    id: "regata", nome: "Regata", artigo: "a", lugar: "cima", trama: "canelado", preco: 69,
    texto: "Canelada, de cava larga. Boa sozinha ou por baixo.",
    cores: [
      { id: "branca", nome: "branca", hex: "#f3f1ea" },
      { id: "tomate", nome: "tomate", hex: "#c2391f" },
      { id: "verde", nome: "verde", hex: "#3f5a3c" },
    ],
  },
  {
    id: "camisa", nome: "Camisa", artigo: "a", lugar: "cima", trama: "liso", preco: 179,
    texto: "Algodão leve, ombro caído e barra arredondada.",
    cores: [
      { id: "ceu", nome: "azul-céu", hex: "#a9c4dd", botao: "#f2efe6" },
      { id: "branca", nome: "branca", hex: "#f5f3ee", botao: "#e9e4d8" },
      { id: "risca", nome: "de risca", hex: "#f3efe6", botao: "#efe8da", estampa: "risca", tintas: ["#8c2a35"] },
    ],
  },
  {
    id: "trico", nome: "Tricô", artigo: "o", lugar: "cima", trama: "canelado", preco: 219,
    texto: "Ponto grosso, gola alta dobrada e punho firme.",
    cores: [
      { id: "mostarda", nome: "mostarda", hex: "#cf962c" },
      { id: "gelo", nome: "gelo", hex: "#d9d6cc" },
      { id: "garrafa", nome: "verde-garrafa", hex: "#1f4a3d" },
    ],
  },
  {
    id: "sobretudo", nome: "Sobretudo", artigo: "o", lugar: "casaco", trama: "la", preco: 549,
    texto: "Lã batida com lapela larga. Vai por cima de tudo.",
    cores: [
      { id: "camelo", nome: "camelo", hex: "#b98852", botao: "#4b3020" },
      { id: "vinho", nome: "vinho", hex: "#5b1527", botao: "#23100f" },
      { id: "grafite", nome: "grafite", hex: "#3d4047", botao: "#17181b" },
    ],
  },
  {
    id: "jaqueta", nome: "Jaqueta jeans", artigo: "a", lugar: "casaco", trama: "sarja", preco: 299,
    texto: "Jeans firme, corte reto e botão de metal.",
    cores: [
      { id: "media", nome: "azul médio", hex: "#4f6f97", botao: "#b98a55", linha: "#c98d3e" },
      { id: "clara", nome: "azul claro", hex: "#9db4cb", botao: "#c9c4b8", linha: "#e6dfcf" },
      { id: "preta", nome: "preta", hex: "#26262a", botao: "#8b8a88", linha: "#4a4a50" },
    ],
  },
  {
    id: "quimono", nome: "Quimono", artigo: "o", lugar: "casaco", trama: "liso", preco: 239,
    texto: "Viscose solta, manga ampla e muito balanço.",
    cores: [
      { id: "mata", nome: "folhagem", hex: "#16352f", detalhe: "#0f2622", estampa: "folha", tintas: ["#5f8c5a", "#c9a24a", "#d9e0c4"] },
      { id: "flor", nome: "florido", hex: "#e9d9c2", detalhe: "#7a1f33", estampa: "flor", tintas: ["#b23a36", "#d98a3d", "#52704b"] },
      { id: "ferrugem", nome: "ferrugem", hex: "#a8472a", detalhe: "#7d2f1b" },
    ],
  },
  {
    id: "pantalona", nome: "Pantalona", artigo: "a", lugar: "baixo", trama: "linho", preco: 229,
    texto: "Cintura alta, prega na frente e perna larga.",
    cores: [
      { id: "areia", nome: "areia", hex: "#d5c3a1" },
      { id: "preta", nome: "preta", hex: "#222125" },
      { id: "oliva", nome: "oliva", hex: "#6a6a3e" },
    ],
  },
  {
    id: "jeans", nome: "Calça jeans", artigo: "a", lugar: "baixo", trama: "sarja", preco: 249,
    texto: "Corte reto, sem apertar, com costura aparente.",
    cores: [
      { id: "media", nome: "azul médio", hex: "#4b6a94", botao: "#b98a55", linha: "#cc9142" },
      { id: "escura", nome: "azul-escuro", hex: "#25324b", botao: "#b98a55", linha: "#b9803a" },
      { id: "crua", nome: "crua", hex: "#e4dcc8", botao: "#b7b0a2", linha: "#cfc3a8" },
    ],
  },
  {
    id: "bermuda", nome: "Bermuda", artigo: "a", lugar: "baixo", trama: "sarja", preco: 159,
    texto: "Sarja leve, na altura do joelho.",
    cores: [
      { id: "caqui", nome: "caqui", hex: "#b39c73", botao: "#5c4a33" },
      { id: "marinho", nome: "marinho", hex: "#26304a", botao: "#11151f" },
      { id: "xadrez", nome: "xadrez", hex: "#cbbf9f", botao: "#4a3a29", estampa: "xadrez", tintas: ["#6d2a2f", "#39483c"] },
    ],
  },
  {
    id: "saia", nome: "Saia", artigo: "a", lugar: "baixo", trama: "liso", preco: 189,
    texto: "Corte godê que roda junto quando você gira.",
    cores: [
      { id: "flor", nome: "florida", hex: "#1e2b4a", estampa: "flor", tintas: ["#e3a13b", "#d9573a", "#8fb0a0"] },
      { id: "tomate", nome: "tomate", hex: "#c03c22" },
      { id: "preta", nome: "preta", hex: "#212024" },
    ],
  },
  {
    id: "vestido", nome: "Vestido", artigo: "o", lugar: "inteiro", trama: "liso", preco: 259,
    texto: "Uma peça só: entra no lugar da parte de cima e da de baixo.",
    cores: [
      { id: "flor", nome: "florido", hex: "#b7342a", estampa: "flor", tintas: ["#f3dcb8", "#f0a93f", "#4d2a2a"] },
      { id: "azul", nome: "azul", hex: "#2f4fa3" },
      { id: "poa", nome: "de bolinha", hex: "#232227", estampa: "poa", tintas: ["#f0e9da"] },
    ],
  },
  {
    id: "chemise", nome: "Chemise", artigo: "a", lugar: "inteiro", trama: "linho", preco: 289,
    texto: "Vestido de camisa, com botão na frente e cinto do mesmo pano.",
    cores: [
      { id: "caqui", nome: "caqui", hex: "#b7a27a", botao: "#5a4630" },
      { id: "salvia", nome: "sálvia", hex: "#8fa08a", botao: "#f0eadb" },
      { id: "risca", nome: "de risca", hex: "#eef0f0", botao: "#f7f5ef", estampa: "risca", tintas: ["#3f62a5"] },
    ],
  },
  {
    id: "tenis", nome: "Tênis", artigo: "o", lugar: "pes", trama: "couro", preco: 269,
    texto: "Couro liso e sola de borracha.",
    cores: [
      { id: "branco", nome: "branco", hex: "#f1efe9", detalhe: "#f7f5f0" },
      { id: "preto", nome: "preto", hex: "#232226", detalhe: "#efebe1" },
      { id: "vinho", nome: "vinho", hex: "#6a1a2d", detalhe: "#efe6d6" },
    ],
  },
  {
    id: "bota", nome: "Bota", artigo: "a", lugar: "pes", trama: "couro", preco: 359,
    texto: "Cano curto com elástico dos lados.",
    cores: [
      { id: "cafe", nome: "café", hex: "#4a2c1d", detalhe: "#241610" },
      { id: "preta", nome: "preta", hex: "#1f1e20", detalhe: "#141315" },
      { id: "caramelo", nome: "caramelo", hex: "#a5622f", detalhe: "#3b2416" },
    ],
  },
  {
    id: "sandalia", nome: "Sandália", artigo: "a", lugar: "pes", trama: "couro", preco: 169,
    texto: "Tiras largas e sola baixa.",
    cores: [
      { id: "caramelo", nome: "caramelo", hex: "#a86a37", detalhe: "#c9a678" },
      { id: "preta", nome: "preta", hex: "#242225", detalhe: "#8f7657" },
      { id: "tomate", nome: "tomate", hex: "#b93d25", detalhe: "#c9a678" },
    ],
  },
  {
    id: "chapeu", nome: "Chapéu", artigo: "o", lugar: "cabeca", trama: "palha", preco: 139,
    texto: "Aba larga e fita em volta.",
    cores: [
      { id: "palha", nome: "palha", hex: "#dcc28e", detalhe: "#4d1024" },
      { id: "preto", nome: "preto", hex: "#252428", detalhe: "#0f0e10" },
      { id: "camelo", nome: "camelo", hex: "#a87646", detalhe: "#3b2416" },
    ],
  },
  {
    id: "oculos", nome: "Óculos", artigo: "os", lugar: "rosto", trama: "liso", preco: 149,
    texto: "Armação redonda, lente escura.",
    cores: [
      { id: "tartaruga", nome: "tartaruga", hex: "#5b341c", botao: "#2b1a12" },
      { id: "preto", nome: "preto", hex: "#1b1a1c", botao: "#141416" },
      { id: "vinho", nome: "vinho", hex: "#7a1f33", botao: "#33151b" },
    ],
  },
  {
    id: "bolsa", nome: "Bolsa", artigo: "a", lugar: "mao", trama: "linho", preco: 129,
    texto: "Lona grossa, cabe o dia inteiro.",
    cores: [
      { id: "cru", nome: "crua", hex: "#e6dcc6", detalhe: "#7a4a2a" },
      { id: "vinho", nome: "vinho", hex: "#611728", detalhe: "#c9a678" },
      { id: "marinho", nome: "marinho", hex: "#25304d", detalhe: "#d8c8a6" },
    ],
  },
];

export const peca = (id: string) => PECAS.find((p) => p.id === id)!;
export const corDe = (p: Peca, id?: string) => p.cores.find((c) => c.id === id) ?? p.cores[0];

export type Item = { id: string; cor: string };
export type Look = Partial<Record<Lugar, Item>>;

/** Como as peças ficam arrumadas na arara. */
export const ARARA: { id: string; nome: string; pecas: string[] }[] = [
  { id: "casacos", nome: "Por cima", pecas: ["sobretudo", "jaqueta", "quimono"] },
  { id: "vestidos", nome: "Vestidos", pecas: ["vestido", "chemise"] },
  { id: "cima", nome: "Parte de cima", pecas: ["camiseta", "camisa", "trico", "regata"] },
  { id: "baixo", nome: "Parte de baixo", pecas: ["pantalona", "jeans", "saia", "bermuda"] },
  { id: "pes", nome: "Calçados", pecas: ["tenis", "bota", "sandalia"] },
  { id: "extras", nome: "Acessórios", pecas: ["chapeu", "oculos", "bolsa"] },
];

/** De cima para baixo, na ordem em que o look é lido. */
export const ORDEM: Lugar[] = ["casaco", "inteiro", "cima", "baixo", "pes", "cabeca", "rosto", "mao"];

const look = (s: string): Look => Object.fromEntries(s.split(" ").map((x) => [peca(x.split(":")[0]).lugar, { id: x.split(":")[0], cor: x.split(":")[1] }]));

export const INICIAL = look("camiseta:listra pantalona:areia tenis:branco");

/** Combinações do "Surpreenda-me", escolhidas uma a uma. */
/** `de` marca as combinações montadas pensando no corpo de uma das pessoas. */
export const LOOKS: { nome: string; look: Look; de?: "dora" }[] = [
  { nome: "Feira de sábado", look: look("quimono:mata regata:branca jeans:media sandalia:caramelo bolsa:cru") },
  { nome: "Reunião sem gravata", look: look("sobretudo:vinho camisa:branca pantalona:preta bota:preta") },
  { nome: "Praia fora de época", look: look("vestido:flor sandalia:caramelo chapeu:palha oculos:tartaruga"), de: "dora" },
  { nome: "Garoa na segunda", look: look("sobretudo:camelo trico:gelo jeans:escura bota:cafe") },
  { nome: "Show de rua", look: look("jaqueta:preta camiseta:vinho jeans:crua tenis:preto oculos:preto") },
  { nome: "Café na calçada", look: look("chemise:risca tenis:branco bolsa:vinho"), de: "dora" },
  { nome: "Museu de tarde", look: look("camisa:risca saia:preta bota:caramelo bolsa:cru"), de: "dora" },
  { nome: "Churrasco do primo", look: look("camisa:ceu bermuda:caqui tenis:branco chapeu:camelo") },
  { nome: "Jantar demorado", look: look("jaqueta:media vestido:poa bota:preta"), de: "dora" },
  { nome: "Folga na serra", look: look("trico:mostarda saia:flor bota:cafe"), de: "dora" },
  { nome: "Trilha curta", look: look("camiseta:cru pantalona:oliva tenis:vinho chapeu:palha") },
  { nome: "Sol das quatro", look: look("quimono:ferrugem camiseta:cru bermuda:marinho sandalia:caramelo oculos:tartaruga") },
];

/** Veste uma peça respeitando as camadas: vestido ocupa o lugar de cima e de baixo. */
export function compor(atual: Look, item: Item): Look {
  const novo = { ...atual };
  const { lugar } = peca(item.id);
  if (lugar === "inteiro") {
    delete novo.cima;
    delete novo.baixo;
  }
  if (lugar === "cima" || lugar === "baixo") delete novo.inteiro;
  novo[lugar] = item;
  return novo;
}

export const itensDe = (l: Look) => ORDEM.flatMap((k) => (l[k] ? [l[k]] : []));
export const total = (l: Look) => itensDe(l).reduce((s, i) => s + peca(i.id).preco, 0);
export const reais = (v: number) => `R$ ${v.toLocaleString("pt-BR")}`;
export const mini = (id: string, cor: string) => `/modelos/aprumo/mini/${id}-${cor}.webp`;
export const nomeCheio = (i: Item) => `${peca(i.id).nome} ${corDe(peca(i.id), i.cor).nome}`;
