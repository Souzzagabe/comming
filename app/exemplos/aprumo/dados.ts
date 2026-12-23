export type Lugar = "cima" | "casaco" | "baixo" | "inteiro" | "pes";
export type Pessoa = "dora" | "ravi";

export type Cor = {
  id: string;
  nome: string;
  hex: string;
  /** cor da estampa, para a bolinha mostrar as duas */
  tinta?: string;
};

export type Peca = {
  id: string;
  nome: string;
  /** como a peça é citada em frase: "a camiseta" */
  artigo: "a" | "o";
  lugar: Lugar;
  preco: number;
  texto: string;
  /** quando a peça foi fotografada em uma pessoa só: quais entram no lugar dela se a outra for provar */
  soDora?: string[];
  cores: Cor[];
};

export const PECAS: Peca[] = [
  {
    id: "camiseta", nome: "Camiseta", artigo: "a", lugar: "cima", preco: 89,
    texto: "Malha de algodão pesada, que não gruda no corpo.",
    cores: [
      { id: "cru", nome: "crua", hex: "#efe8d8" },
      { id: "listra", nome: "listrada", hex: "#f1ebdd", tinta: "#24365c" },
      { id: "vinho", nome: "vinho", hex: "#6d1a2f" },
      { id: "preta", nome: "preta", hex: "#1f1e22" },
    ],
  },
  {
    id: "camisa", nome: "Camisa", artigo: "a", lugar: "cima", preco: 179,
    texto: "Algodão leve, ombro caído e barra arredondada.",
    cores: [
      { id: "ceu", nome: "azul-céu", hex: "#a9c4dd" },
      { id: "branca", nome: "branca", hex: "#f5f3ee" },
      { id: "risca", nome: "de risca", hex: "#f3efe6", tinta: "#8c2a35" },
    ],
  },
  {
    id: "trico", nome: "Tricô", artigo: "o", lugar: "cima", preco: 219,
    texto: "Ponto grosso, gola alta dobrada e punho firme.",
    soDora: ["camiseta"],
    cores: [
      { id: "mostarda", nome: "mostarda", hex: "#cf962c" },
      { id: "gelo", nome: "gelo", hex: "#d9d6cc" },
      { id: "garrafa", nome: "verde-garrafa", hex: "#1f4a3d" },
    ],
  },
  {
    id: "sobretudo", nome: "Sobretudo", artigo: "o", lugar: "casaco", preco: 549,
    texto: "Lã batida com lapela larga. Vai por cima de tudo.",
    cores: [
      { id: "camelo", nome: "camelo", hex: "#b98852" },
      { id: "vinho", nome: "vinho", hex: "#5b1527" },
      { id: "grafite", nome: "grafite", hex: "#3d4047" },
    ],
  },
  {
    id: "jaqueta", nome: "Jaqueta jeans", artigo: "a", lugar: "casaco", preco: 299,
    texto: "Jeans firme, corte reto e botão de metal.",
    cores: [
      { id: "media", nome: "azul médio", hex: "#4f6f97" },
      { id: "clara", nome: "azul claro", hex: "#9db4cb" },
      { id: "preta", nome: "preta", hex: "#26262a" },
    ],
  },
  {
    id: "jeans", nome: "Calça jeans", artigo: "a", lugar: "baixo", preco: 249,
    texto: "Corte reto, sem apertar, com costura aparente.",
    cores: [
      { id: "media", nome: "azul médio", hex: "#4b6a94" },
      { id: "escura", nome: "azul-escuro", hex: "#25324b" },
      { id: "crua", nome: "crua", hex: "#e4dcc8" },
    ],
  },
  {
    id: "bermuda", nome: "Bermuda", artigo: "a", lugar: "baixo", preco: 159,
    texto: "Sarja leve, na altura do joelho.",
    cores: [
      { id: "caqui", nome: "caqui", hex: "#b39c73" },
      { id: "marinho", nome: "marinho", hex: "#26304a" },
      { id: "xadrez", nome: "xadrez", hex: "#cbbf9f", tinta: "#6d2a2f" },
    ],
  },
  {
    id: "saia", nome: "Saia", artigo: "a", lugar: "baixo", preco: 189,
    texto: "Corte godê, com roda larga e cintura no lugar.",
    soDora: ["jeans"],
    cores: [
      { id: "flor", nome: "florida", hex: "#1e2b4a", tinta: "#e3a13b" },
      { id: "tomate", nome: "tomate", hex: "#c03c22" },
      { id: "preta", nome: "preta", hex: "#212024" },
    ],
  },
  {
    id: "vestido", nome: "Vestido", artigo: "o", lugar: "inteiro", preco: 259,
    texto: "Uma peça só: entra no lugar da parte de cima e da de baixo.",
    soDora: ["camisa", "jeans"],
    cores: [
      { id: "flor", nome: "florido", hex: "#b7342a", tinta: "#f3dcb8" },
      { id: "azul", nome: "azul", hex: "#2f4fa3" },
      { id: "poa", nome: "de bolinha", hex: "#232227", tinta: "#f0e9da" },
    ],
  },
  {
    id: "tenis", nome: "Tênis", artigo: "o", lugar: "pes", preco: 269,
    texto: "Couro liso e sola de borracha.",
    cores: [
      { id: "branco", nome: "branco", hex: "#f1efe9" },
      { id: "preto", nome: "preto", hex: "#232226" },
      { id: "vinho", nome: "vinho", hex: "#6a1a2d" },
    ],
  },
];

export const peca = (id: string) => PECAS.find((p) => p.id === id)!;
export const corDe = (p: Peca, id?: string) => p.cores.find((c) => c.id === id) ?? p.cores[0];

export type Item = { id: string; cor: string };
export type Look = Partial<Record<Lugar, Item>>;

export const serve = (id: string, quem: Pessoa) => quem === "dora" || !peca(id).soDora;

/** Como as peças ficam arrumadas na arara. */
export const ARARA: { id: string; nome: string; pecas: string[] }[] = [
  { id: "casacos", nome: "Por cima", pecas: ["sobretudo", "jaqueta"] },
  { id: "vestidos", nome: "Vestido", pecas: ["vestido"] },
  { id: "cima", nome: "Parte de cima", pecas: ["camiseta", "camisa", "trico"] },
  { id: "baixo", nome: "Parte de baixo", pecas: ["jeans", "saia", "bermuda"] },
  { id: "pes", nome: "Calçado", pecas: ["tenis"] },
];
/** A arara de quem está provando. */
export const araraDe = (quem: Pessoa) => ARARA.map((g) => ({ ...g, pecas: g.pecas.filter((id) => serve(id, quem)) })).filter((g) => g.pecas.length);

/** De cima para baixo, na ordem em que o look é lido. */
export const ORDEM: Lugar[] = ["casaco", "inteiro", "cima", "baixo", "pes"];

const look = (s: string): Look => Object.fromEntries(s.split(" ").map((x) => [peca(x.split(":")[0]).lugar, { id: x.split(":")[0], cor: x.split(":")[1] }]));

export const INICIAL = look("camiseta:listra jeans:media tenis:branco");

/** Combinações do "Surpreenda-me", escolhidas uma a uma. */
export const LOOKS: { nome: string; look: Look }[] = [
  { nome: "Feira de sábado", look: look("jaqueta:clara camiseta:listra jeans:crua tenis:branco") },
  { nome: "Reunião sem gravata", look: look("sobretudo:vinho camisa:branca jeans:escura tenis:preto") },
  { nome: "Praia fora de época", look: look("vestido:flor tenis:branco") },
  { nome: "Garoa na segunda", look: look("sobretudo:camelo trico:gelo jeans:escura tenis:branco") },
  { nome: "Show de rua", look: look("jaqueta:preta camiseta:vinho jeans:crua tenis:preto") },
  { nome: "Café na calçada", look: look("jaqueta:media vestido:azul tenis:branco") },
  { nome: "Museu de tarde", look: look("camisa:risca saia:preta tenis:vinho") },
  { nome: "Churrasco do primo", look: look("camisa:ceu bermuda:caqui tenis:branco") },
  { nome: "Jantar demorado", look: look("sobretudo:grafite vestido:poa tenis:preto") },
  { nome: "Folga na serra", look: look("trico:mostarda jeans:media tenis:vinho") },
  { nome: "Sol das quatro", look: look("camiseta:cru bermuda:xadrez tenis:vinho") },
  { nome: "Cinema na quarta", look: look("sobretudo:grafite camiseta:preta jeans:media tenis:branco") },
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

/** O mesmo look com peças que a pessoa pode provar. */
export function adaptar(atual: Look, quem: Pessoa, corDaVez: (id: string) => string): Look {
  let novo = atual;
  for (const i of itensDe(atual)) {
    if (serve(i.id, quem)) continue;
    novo = { ...novo };
    delete novo[peca(i.id).lugar];
    for (const id of peca(i.id).soDora!) novo = compor(novo, { id, cor: corDaVez(id) });
  }
  return novo;
}

export const itensDe = (l: Look) => ORDEM.flatMap((k) => (l[k] ? [l[k]] : []));
export const total = (l: Look) => itensDe(l).reduce((s, i) => s + peca(i.id).preco, 0);
export const reais = (v: number) => `R$ ${v.toLocaleString("pt-BR")}`;
/** A peça pendurada. Cada pessoa tem o corte que veste; o calçado é o mesmo. */
export const mini = (id: string, cor: string, quem: Pessoa) => `/modelos/aprumo/mini/${quem === "ravi" && serve(id, quem) && peca(id).lugar !== "pes" ? "ravi/" : ""}${id}-${cor}.webp`;
export const nomeCheio = (i: Item) => `${peca(i.id).nome} ${corDe(peca(i.id), i.cor).nome}`;
