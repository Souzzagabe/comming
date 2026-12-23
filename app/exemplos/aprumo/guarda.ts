import { useSyncExternalStore } from "react";
import { compor, INICIAL, peca, type Look } from "./dados";

/** O look montado: usado no provador, na coleção e na mensagem do fim da página. */
type Estado = { look: Look; cores: Record<string, string>; passado: Look[]; foco: string | null; fala: string; titulo: string };

const zero: Estado = {
  look: INICIAL,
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
const trocar = (look: Look, p: Partial<Estado>) => mudar({ look, passado: [...estado.passado, estado.look].slice(-40), titulo: "Seu look", ...p });
const corDaVez = (id: string) => estado.cores[id] ?? peca(id).cores[0].id;
const nomes = (id: string) => `${peca(id).artigo} ${peca(id).nome.toLowerCase()}`;

export const guarda = {
  atual: () => estado,
  corDaVez,
  vestida: (id: string) => estado.look[peca(id).lugar]?.id === id,
  vestir(id: string, cor = corDaVez(id)) {
    const look = compor(estado.look, { id, cor });
    const saiu = Object.values(estado.look).filter((i) => i.id !== id && look[peca(i.id).lugar]?.id !== i.id);
    trocar(look, { cores: { ...estado.cores, [id]: cor }, foco: id, fala: `Vestiu ${nomes(id)}${saiu.length ? ` no lugar de: ${saiu.map((i) => peca(i.id).nome.toLowerCase()).join(" e ")}` : ""}.` });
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
    if (estado.look[lugar]!.cor !== cor) trocar({ ...estado.look, [lugar]: { id, cor } }, { ...guardadas, titulo: estado.titulo, foco: id });
  },
  montar(look: Look, titulo: string) {
    trocar(look, { cores: { ...estado.cores, ...Object.fromEntries(Object.values(look).map((i) => [i.id, i.cor])) }, titulo, foco: null, fala: `Look ${titulo}: ${Object.values(look).map((i) => peca(i.id).nome.toLowerCase()).join(", ")}.` });
  },
  desfazer() {
    const passado = [...estado.passado];
    const look = passado.pop();
    if (look) mudar({ look, passado, titulo: "Seu look", foco: estado.foco && look[peca(estado.foco).lugar]?.id === estado.foco ? estado.foco : null, cores: { ...estado.cores, ...Object.fromEntries(Object.values(look).map((i) => [i.id, i.cor])) }, fala: "Desfez a última troca." });
  },
  limpar: () => trocar({}, { foco: null, fala: "Todas as peças voltaram para a arara." }),
  focar: (id: string | null) => mudar({ foco: id }),
};

export const useGuarda = () =>
  useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => estado,
    () => zero,
  );
