export type Fruta = "caju" | "jabuticaba" | "maracuja";
export type Sabor = {
  id: Fruta;
  nome: string;
  chamada: string;
  texto: string;
  /** cor do fundo da página */
  fundo: string;
  /** cor do nome gigante no fundo */
  letra: string;
  tinta: string;
  /** cores do rótulo: base, faixa e detalhe */
  rotulo: [string, string, string];
};

export const SABORES: Sabor[] = [
  {
    id: "caju",
    nome: "Caju",
    chamada: "Trava a boca. Solta o riso.",
    texto: "Caju maduro, gás fininho e aquele final que só quem já chupou caju no pé conhece.",
    fundo: "#ffc21c",
    letra: "#ff9d00",
    tinta: "#4a1204",
    rotulo: ["#f2411f", "#ffc21c", "#fff4d2"],
  },
  {
    id: "jabuticaba",
    nome: "Jabuticaba",
    chamada: "Da árvore direto pra lata.",
    texto: "Roxa por fora, doce por dentro. Tem gosto de quintal de vó em tarde de calor.",
    fundo: "#c79bff",
    letra: "#ae76f7",
    tinta: "#26073f",
    rotulo: ["#3d0f66", "#c79bff", "#fbe9ff"],
  },
  {
    id: "maracuja",
    nome: "Maracujá",
    chamada: "Azedinho que acorda.",
    texto: "Polpa de verdade, semente e tudo no desenho. Calmante só no nome.",
    fundo: "#2fc98a",
    letra: "#19b173",
    tinta: "#04301f",
    rotulo: ["#ffd21f", "#0c7a4d", "#fffbe0"],
  },
];

export const CAIXAS = [
  { latas: 6, preco: 47.4 },
  { latas: 12, preco: 89.9 },
  { latas: 24, preco: 169.9 },
] as const;

export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
