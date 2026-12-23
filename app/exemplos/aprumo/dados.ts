import loja from "./loja.json";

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

/** As peças, os preços e os looks ficam em loja.json: trocar de loja é trocar esse arquivo e as fotos. */
export const LOJA = { nome: loja.nome, fotos: loja.fotos, demonstra: loja.demonstra };
export const PECAS = loja.pecas as Peca[];

export const peca = (id: string) => PECAS.find((p) => p.id === id)!;
export const corDe = (p: Peca, id?: string) => p.cores.find((c) => c.id === id) ?? p.cores[0];

/** `tam` fica vazio no calçado e enquanto ninguém escolheu. */
export type Item = { id: string; cor: string; tam?: string };
export type Look = Partial<Record<Lugar, Item>>;

export const serve = (id: string, quem: Pessoa) => quem === "dora" || !peca(id).soDora;

/** Como as peças ficam arrumadas na arara: por lugar no corpo e, dentro dele, na ordem de loja.json. */
export const ARARA = (
  [
    { id: "casacos", nome: "Por cima", lugar: "casaco" },
    { id: "vestidos", nome: "Vestido", lugar: "inteiro" },
    { id: "cima", nome: "Parte de cima", lugar: "cima" },
    { id: "baixo", nome: "Parte de baixo", lugar: "baixo" },
    { id: "pes", nome: "Calçado", lugar: "pes" },
  ] as const
).map(({ id, nome, lugar }) => ({ id, nome, pecas: PECAS.filter((p) => p.lugar === lugar).map((p) => p.id) }));
/** A arara de quem está provando. */
export const araraDe = (quem: Pessoa) => ARARA.map((g) => ({ ...g, pecas: g.pecas.filter((id) => serve(id, quem)) })).filter((g) => g.pecas.length);

/** De cima para baixo, na ordem em que o look é lido. */
export const ORDEM: Lugar[] = ["casaco", "inteiro", "cima", "baixo", "pes"];

const look = (s: string): Look =>
  Object.fromEntries(
    s.split(" ").map((x) => {
      const [id, cor] = x.split(":");
      if (!PECAS.some((p) => p.id === id && p.cores.some((c) => c.id === cor))) throw new Error(`loja.json: o look pede "${x}", que não está em "pecas"`);
      return [peca(id).lugar, { id, cor }];
    }),
  );

export const INICIAL = look(loja.inicial);

/** Combinações do "Surpreenda-me", escolhidas uma a uma. */
export const LOOKS: { nome: string; look: Look }[] = loja.looks.map((l) => ({ nome: l.nome, look: look(l.pecas) }));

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
export const mini = (id: string, cor: string, quem: Pessoa) => `${LOJA.fotos}/mini/${quem === "ravi" && serve(id, quem) && peca(id).lugar !== "pes" ? "ravi/" : ""}${id}-${cor}.webp`;
export const nomeCheio = (i: Item) => `${peca(i.id).nome} ${corDe(peca(i.id), i.cor).nome}`;
