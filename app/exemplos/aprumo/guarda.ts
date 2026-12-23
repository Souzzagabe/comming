import { useSyncExternalStore } from "react";
import { PADRAO } from "./corpo";
import { adaptar, compor, INICIAL, itensDe, peca, serve, type Look, type Pessoa } from "./dados";
import { caimento, noTamanho, sugerir, type Medidas, type Parte } from "./tamanho";

/** O look montado: usado no provador, na coleção e na mensagem do fim da página. */
type Estado = {
  quem: Pessoa;
  look: Look;
  /** Altura e peso de quem prova. Ficam só aqui, na memória da página: somem quando ela fecha. */
  medidas: Record<Pessoa, Medidas>;
  cores: Record<string, string>;
  passado: { quem: Pessoa; look: Look }[];
  foco: string | null;
  fala: string;
  titulo: string;
};

const zero: Estado = {
  quem: "dora",
  look: noTamanho(INICIAL, "dora", PADRAO.dora),
  medidas: PADRAO,
  cores: Object.fromEntries(Object.values(INICIAL).map((i) => [i.id, i.cor])),
  passado: [],
  foco: null,
  fala: "",
  titulo: "Seu look",
};
let estado = zero;
const ouvintes = new Set<() => void>();
const mudar = (p: Partial<Estado>) => {
  estado = { ...estado, ...p };
  ouvintes.forEach((f) => f());
};
const trocar = (look: Look, p: Partial<Estado>) => mudar({ look, passado: [...estado.passado, { quem: estado.quem, look: estado.look }].slice(-40), titulo: "Seu look", ...p });
const corDaVez = (id: string) => estado.cores[id] ?? peca(id).cores[0].id;
const nomes = (id: string) => `${peca(id).artigo} ${peca(id).nome.toLowerCase()}`;
const GENTE = { dora: "Dora", ravi: "Ravi" };
/** Quem consegue provar o look: a pessoa de agora ou, se houver peça só dela, a Dora. */
const quemPode = (look: Look) => (Object.values(look).every((i) => serve(i.id, estado.quem)) ? estado.quem : "dora");
/** Como a peça ficou, para quem ouve a página. */
const situacao = (look: Look, id: string) => {
  const c = caimento(estado.quem, estado.medidas[estado.quem], look[peca(id).lugar]!);
  return c && c.estado !== "certo" ? ` ${c.texto}` : "";
};
let resumo = 0;

export const guarda = {
  atual: () => estado,
  /** Avisa a cada mudança, sem passar pelo React. */
  ouvir: (f: () => void) => ouvir(f),
  corDaVez,
  vestida: (id: string) => estado.look[peca(id).lugar]?.id === id,
  vestir(id: string, cor = corDaVez(id)) {
    const pedido = compor(estado.look, { id, cor, tam: guarda.vestida(id) ? estado.look[peca(id).lugar]!.tam : undefined });
    const pode = quemPode(pedido);
    const look = noTamanho(pedido, pode, estado.medidas[pode], pode !== estado.quem);
    const { tam } = look[peca(id).lugar]!;
    const saiu = Object.values(estado.look).filter((i) => i.id !== id && look[peca(i.id).lugar]?.id !== i.id);
    trocar(look, { quem: pode, cores: { ...estado.cores, [id]: cor }, foco: id, fala: `${pode === estado.quem ? "" : "Dora no provador. "}Vestiu ${nomes(id)}${tam ? `, tamanho ${tam}` : ""}${saiu.length ? ` no lugar de: ${saiu.map((i) => peca(i.id).nome.toLowerCase()).join(" e ")}` : ""}.` });
  },
  tirar(id: string) {
    const look = { ...estado.look };
    delete look[peca(id).lugar];
    trocar(look, { foco: estado.foco === id ? null : estado.foco, fala: `Tirou ${nomes(id)}.` });
  },
  pintar(id: string, cor: string) {
    const { lugar, cores, nome } = peca(id);
    const c = cores.find((x) => x.id === cor)!;
    const guardadas = { cores: { ...estado.cores, [id]: cor }, fala: `${nome}: ${c.nome}.` };
    if (!guarda.vestida(id)) return mudar(guardadas);
    if (estado.look[lugar]!.cor !== cor) trocar({ ...estado.look, [lugar]: { ...estado.look[lugar]!, cor } }, { ...guardadas, titulo: estado.titulo, foco: id });
  },
  /** Troca o tamanho de uma peça vestida. */
  tamanho(id: string, tam: string) {
    const { lugar, nome } = peca(id);
    const i = estado.look[lugar];
    if (i?.id !== id || i.tam === tam) return;
    const look = { ...estado.look, [lugar]: { ...i, tam } };
    trocar(look, { titulo: estado.titulo, foco: id, fala: `${nome}, tamanho ${tam}.${situacao(look, id) || " Veste certo."}` });
  },
  /** Põe em cada peça vestida o tamanho sugerido para estas medidas. */
  ajustarTudo() {
    const look = noTamanho(estado.look, estado.quem, estado.medidas[estado.quem], true);
    trocar(look, { titulo: estado.titulo, fala: `Tamanhos trocados: ${itensDe(look).filter((i) => i.tam).map((i) => `${peca(i.id).nome.toLowerCase()} ${i.tam}`).join(", ")}.` });
  },
  /** Muda altura, peso ou contorno de quem prova. As peças ficam no tamanho em que estavam, para mostrar o caimento. */
  medir(parte: Partial<Record<"altura" | "peso" | Parte, number | undefined>>) {
    guarda.medidas({ ...estado.medidas[estado.quem], ...parte });
  },
  /** Volta às medidas da foto. */
  padrao: () => guarda.medidas(PADRAO[estado.quem]),
  medidas(m: Medidas) {
    mudar({ medidas: { ...estado.medidas, [estado.quem]: m } });
    // quem ouve a página recebe um resumo só, quando o controle para de andar
    clearTimeout(resumo);
    resumo = window.setTimeout(() => {
      const partes = itensDe(estado.look).flatMap((i) => {
        const c = caimento(estado.quem, m, i);
        return c ? [`${peca(i.id).nome} ${c.tam}: ${c.curto.toLowerCase()}`] : [];
      });
      mudar({ fala: partes.length ? `Caimento agora. ${partes.join(". ")}.` : "Medidas mudadas." });
    }, 900);
  },
  sugerido: (id: string) => sugerir(estado.quem, estado.medidas[estado.quem], id),
  montar(pedido: Look, titulo: string) {
    const look = noTamanho(pedido, estado.quem, estado.medidas[estado.quem], true);
    trocar(look, { cores: { ...estado.cores, ...Object.fromEntries(Object.values(look).map((i) => [i.id, i.cor])) }, titulo, foco: null, fala: `Look ${titulo}: ${Object.values(look).map((i) => peca(i.id).nome.toLowerCase()).join(", ")}.` });
  },
  /** Troca a pessoa. Peça que só a Dora prova dá lugar a outra parecida. */
  chamar(quem: Pessoa) {
    if (quem === estado.quem) return;
    // o corpo é outro: cada peça vai para o tamanho sugerido dele
    const look = noTamanho(adaptar(estado.look, quem, corDaVez), quem, estado.medidas[quem], true);
    const saiu = Object.values(estado.look).filter((i) => !serve(i.id, quem));
    if (!saiu.length) return mudar({ quem, look, fala: `${GENTE[quem]} no provador.` });
    const entrou = Object.values(look).filter((i) => !guarda.vestida(i.id));
    const lista = (l: { id: string }[]) => l.map((i) => peca(i.id).nome.toLowerCase()).join(" e ");
    trocar(look, { quem, foco: null, fala: `${GENTE[quem]} no provador. Saiu: ${lista(saiu)}. ${entrou.length ? `Entrou: ${lista(entrou)}.` : ""}` });
  },
  desfazer() {
    const passado = [...estado.passado];
    const antes = passado.pop();
    if (!antes) return;
    const quem = quemPode(antes.look);
    const look = quem === antes.quem ? antes.look : noTamanho(antes.look, quem, estado.medidas[quem], true);
    mudar({ quem, look, passado, titulo: "Seu look", foco: estado.foco && look[peca(estado.foco).lugar]?.id === estado.foco ? estado.foco : null, cores: { ...estado.cores, ...Object.fromEntries(Object.values(look).map((i) => [i.id, i.cor])) }, fala: "Desfez a última troca." });
  },
  limpar: () => trocar({}, { foco: null, fala: "Todas as peças voltaram para a arara." }),
  focar: (id: string | null) => mudar({ foco: id }),
};

const ouvir = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
/** Um campo do que está guardado. Quem não usa as medidas não é refeito enquanto a régua anda. */
export const useGuarda = <K extends keyof Estado>(campo: K): Estado[K] =>
  useSyncExternalStore(
    ouvir,
    () => estado[campo],
    () => zero[campo],
  );
