// Qual tamanho serve em qual corpo. A conta é uma só: o que a tabela da loja diz que o tamanho veste,
// menos a medida da pessoa. A parte do corpo com menos sobra é a que manda.

import { corpoDe, PADRAO, type Corpo, type Folga, type Molde } from "./corpo";
import { itensDe, peca, type Item, type Look, type Pessoa } from "./dados";
import { barraDe } from "./fotos";
import tabela from "./tamanhos.json";

export type Parte = "busto" | "cintura" | "quadril";
/** O que a pessoa informou. Fica só na memória da página: não vai para endereço, mensagem nem servidor. */
export type Medidas = { altura: number; peso: number } & Partial<Record<Parte, number>>;
export type Estado = "apertado" | "justo" | "certo" | "folgado" | "largo";
type Grade = { partes: Parte[]; tamanhos: Record<string, number[]> };
type Ficha = { dora?: string; ravi?: string; manga?: "curta" | "longa"; corte?: "calça" | "bermuda"; perna?: "larga" };

const fichaDe = (id: string) => (tabela.pecas as Record<string, Ficha>)[id];
const gradeDe = (q: Pessoa, id: string): Grade | undefined => (tabela.grades as unknown as Record<string, Grade>)[fichaDe(id)?.[q] ?? ""];

/** Os tamanhos da peça, do menor para o maior. Calçado não entra: peso e altura não dizem o número do pé. */
export const tamanhosDe = (q: Pessoa, id: string) => {
  const g = gradeDe(q, id);
  // o JavaScript já põe chaves numéricas em ordem crescente; as de letra ficam na ordem do arquivo
  return g ? Object.keys(g.tamanhos) : [];
};

const sobras = (q: Pessoa, corpo: Corpo, id: string, tam: string) => {
  const g = gradeDe(q, id)!;
  const partes = g.partes.map((parte, i) => ({ parte, sobra: g.tamanhos[tam][i] - corpo[parte] }));
  return { partes, menor: partes.reduce((a, b) => (b.sobra < a.sobra ? b : a)) };
};

/** Até onde vai cada situação, em centímetros de sobra na parte mais justa. */
const estadoDe = (cm: number): Estado => (cm < -7 ? "apertado" : cm < -3 ? "justo" : cm <= 5 ? "certo" : cm <= 10 ? "folgado" : "largo");

/** O tamanho que chega mais perto de vestir com uma sobra pequena. */
export const sugerir = (q: Pessoa, m: Medidas, id: string): string | undefined => {
  const corpo = corpoDe(q, m);
  let melhor: string | undefined;
  let erro = Infinity;
  for (const t of tamanhosDe(q, id)) {
    const e = Math.abs(sobras(q, corpo, id, t).menor.sobra - 1);
    if (e < erro) {
      erro = e;
      melhor = t;
    }
  }
  return melhor;
};

const ONDE: Record<Parte, string> = { busto: "no busto", cintura: "na cintura", quadril: "no quadril" };
const FEMININO: Partial<Record<Estado, string>> = { apertado: "apertada", justo: "justa", folgado: "folgada", largo: "larga", certo: "certa" };

export type Caimento = { estado: Estado; onde: string; tam: string; sugerido: string; curto: string; texto: string };

/** Como a peça fica nesse corpo, em palavras. Quem está errado é sempre o tamanho, nunca a pessoa. */
export const caimento = (q: Pessoa, m: Medidas, i: Item): Caimento | null => {
  const lista = tamanhosDe(q, i.id);
  if (!i.tam || !lista.includes(i.tam)) return null;
  const { menor } = sobras(q, corpoDe(q, m), i.id, i.tam);
  const estado = estadoDe(menor.sobra);
  const falta = estado === "apertado" || estado === "justo";
  const onde = falta ? (menor.parte === "busto" && q === "ravi" ? "no peito" : ONDE[menor.parte]) : "";
  const sugerido = sugerir(q, m, i.id)!;
  const ponta = falta ? lista[lista.length - 1] : lista[0];
  let texto = `O ${i.tam} veste certo.`;
  if (estado !== "certo") {
    texto = `Este ${i.tam} fica ${estado}${onde && ` ${onde}`}.`;
    if (sugerido !== i.tam) texto += estadoDe(sobras(q, corpoDe(q, m), i.id, sugerido).menor.sobra) === "certo" ? ` O ${sugerido} deve servir melhor.` : ` O ${sugerido} é o que chega mais perto.`;
    else if (i.tam === ponta) texto += ` É o ${falta ? "maior" : "menor"} que esta peça tem.`;
    else texto += " É o tamanho que chega mais perto.";
  }
  const s = peca(i.id).artigo === "a" ? FEMININO[estado]! : estado;
  return { estado, onde, tam: i.tam, sugerido, curto: `${s[0].toUpperCase()}${s.slice(1)}${onde && ` ${onde}`}`, texto };
};

const zero: Folga = { busto: 0, cintura: 0, quadril: 0, comprimento: 0 };
/** pouca sobra ou pouca falta não muda o desenho: é a folga que a foto já tem */
const visivel = (cm: number) => Math.sign(cm) * Math.min(22, Math.max(0, Math.abs(cm) - 2.5));

/** Quanto tecido sobra ou falta no desenho. No corpo e no tamanho da foto, zero. */
export const folgaDe = (q: Pessoa, m: Medidas, i: Item): Folga => {
  const lista = tamanhosDe(q, i.id);
  if (!i.tam || !lista.includes(i.tam)) return zero;
  const { partes, menor } = sobras(q, corpoDe(q, m), i.id, i.tam);
  const em = (p: Parte) => visivel((partes.find((x) => x.parte === p) ?? partes[0]).sobra);
  const daFoto = sugerir(q, PADRAO[q], i.id)!;
  // cada tamanho acima é um pouco mais comprido, e o pano que falta de lado puxa a barra para cima
  const passo = lista.length > 10 ? 0.5 : 1;
  return { busto: em("busto"), cintura: em("cintura"), quadril: em("quadril"), comprimento: (lista.indexOf(i.tam) - lista.indexOf(daFoto)) * passo + Math.max(-5, 0.45 * Math.min(0, visivel(menor.sobra))) };
};

/** Por onde a peça se prende ao corpo. As alturas são da foto, em pixels. */
export const moldeDe = (q: Pessoa, id: string): Molde | undefined => {
  const f = fichaDe(id);
  if (!f) return undefined;
  const ela = q === "dora";
  const debaixo = peca(id).lugar === "baixo";
  return {
    alto: debaixo ? (ela ? 690 : 650) : ela ? 430 : 345,
    barra: barraDe(q, id),
    manga: f.manga === "curta" ? (ela ? 600 : 530) : f.manga === "longa" ? (ela ? 905 : 910) : 0,
    perna: !!f.corte,
    chao: f.corte === "calça",
    cobre: f.corte === "bermuda",
    larga: f.perna === "larga",
  };
};

/** Põe o tamanho sugerido no que estiver sem tamanho (ou em tudo). */
export const noTamanho = (look: Look, q: Pessoa, m: Medidas, tudo = false): Look =>
  Object.fromEntries(itensDe(look).map((i) => [peca(i.id).lugar, i.tam && !tudo ? i : { ...i, tam: sugerir(q, m, i.id) }]));
