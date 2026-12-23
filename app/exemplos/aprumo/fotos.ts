import { LOJA, type Item, type Pessoa } from "./dados";
import medidas from "./medidas.json";

type Caixa = readonly [number, number, number, number];

/** Quadro das fotos: as duas pessoas e todas as peças usam as mesmas medidas, em pixels. */
export const QUADRO = medidas.quadro;

export const RAIZ = `${LOJA.fotos}/foto`;
export const foto = (q: Pessoa, i?: Item) => `${RAIZ}/${q}/${i ? `${i.id}-${i.cor}` : "base"}.webp`;
/** A mesma peça sem a mão, o cabelo e o corpo: é como ela aparece no ar, entre a arara e a pessoa. */
export const soltaDe = (q: Pessoa, i: Item) => `${RAIZ}/${q}/${i.id}-${i.cor}-solta.webp`;
/** Onde o corpo e a roupa de baixo somem quando a peça é vestida: é o que faz o caimento ficar de verdade. */
export const vaoDe = (q: Pessoa, id: string) => `${RAIZ}/${q}/${id}-vao.webp`;
/** Onde cada peça fica no quadro: x, y, largura e altura. Quem escreve medidas.json é o programa que recorta as fotos. */
const CAIXAS = medidas.caixas as unknown as Record<Pessoa, Record<string, Caixa>>;
export const caixaDe = (q: Pessoa, id: string): Caixa => CAIXAS[q][id] ?? [0, 0, QUADRO.w, QUADRO.h];
/** Altura da barra no quadro. Peça de manga comprida acaba antes do punho: a barra dela vem anotada à parte. */
export const barraDe = (q: Pessoa, id: string) => (medidas.barras as Record<Pessoa, Record<string, number>>)[q][id] ?? caixaDe(q, id)[1] + caixaDe(q, id)[3] - 8;
