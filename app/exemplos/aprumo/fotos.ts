import type { Item, Pessoa } from "./dados";

type Caixa = readonly [number, number, number, number];

/** Quadro das fotos: as duas pessoas e todas as peças usam as mesmas medidas, em pixels. */
export const QUADRO = { w: 720, h: 1530, cx: 360, chao: 1485, metros: 1.9870, dora: { topo: 176 }, ravi: { topo: 84 } };

export const RAIZ = "/modelos/aprumo/foto";
export const foto = (q: Pessoa, i?: Item) => `${RAIZ}/${q}/${i ? `${i.id}-${i.cor}` : "base"}.webp`;
/** A mesma peça sem a mão, o cabelo e o corpo: é como ela aparece no ar, entre a arara e a pessoa. */
export const soltaDe = (q: Pessoa, i: Item) => `${RAIZ}/${q}/${i.id}-${i.cor}-solta.webp`;
/** Onde o corpo e a roupa de baixo somem quando a peça é vestida: é o que faz o caimento ficar de verdade. */
export const vaoDe = (q: Pessoa, id: string) => `${RAIZ}/${q}/${id}-vao.webp`;
/** Onde cada peça fica no quadro: x, y, largura e altura. */
const CAIXAS: Record<Pessoa, Record<string, Caixa>> = {
  dora: {
    camiseta: [139, 354, 448, 544],
    jeans: [166, 621, 394, 822],
    sobretudo: [76, 345, 534, 909],
    camisa: [123, 345, 479, 580],
    vestido: [114, 365, 496, 900],
    tenis: [180, 1342, 361, 188],
    trico: [123, 311, 479, 660],
    jaqueta: [123, 345, 479, 607],
    saia: [143, 620, 444, 630],
    bermuda: [148, 612, 413, 434],
  },
  ravi: {
    camiseta: [103, 255, 520, 587],
    jeans: [134, 562, 443, 884],
    sobretudo: [72, 246, 574, 965],
    tenis: [165, 1331, 399, 199],
    camisa: [92, 246, 542, 691],
    jaqueta: [92, 246, 542, 691],
    bermuda: [142, 545, 435, 477],
  },
};
export const caixaDe = (q: Pessoa, id: string): Caixa => CAIXAS[q][id] ?? [0, 0, QUADRO.w, QUADRO.h];
