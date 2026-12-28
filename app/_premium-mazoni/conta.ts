/** Contas do site: soma, combo, tempo, mensagem pronta e "aberto agora". Só funções puras. */
import { COMBOS, HORARIO, LINKS, SERVICOS, WHATSAPP, type DiaAberto, type Servico } from "./dados";

const NBSP = "\u00a0";

export interface Linha {
  id: string;
  nome: string;
  preco: number;
  min: number;
  fresha: string;
}

export interface Conta {
  /** O que vai na comanda, já com o combo trocado. */
  linhas: Linha[];
  avulso: number;
  total: number;
  economia: number;
  minutos: number;
  combo: Linha | null;
}

const porId = new Map(SERVICOS.map((s) => [s.id, s]));

/** Ids válidos, sem repetir e na ordem da tabela. */
export function limpa(ids: readonly string[]): string[] {
  return SERVICOS.filter((s) => ids.includes(s.id)).map((s) => s.id);
}

/** Marca ou desmarca um serviço. Dois cortes não cabem na mesma sentada: o novo toma o lugar do antigo. */
export function alterna(ids: readonly string[], id: string): string[] {
  const s = porId.get(id);
  if (!s) return limpa(ids);
  if (ids.includes(id)) return limpa(ids.filter((x) => x !== id));
  return limpa([...ids.filter((x) => !s.vaga || porId.get(x)?.vaga !== s.vaga), id]);
}

/** Junta vários de uma vez (combo pronto, foto da galeria), respeitando as vagas. */
export function junta(ids: readonly string[], novos: readonly string[]): string[] {
  return novos.reduce<string[]>((atual, id) => (atual.includes(id) ? atual : alterna(atual, id)), limpa(ids));
}

/** Conta em uma linha o que saiu sem a pessoa desmarcar: só cabe um corte, uma barba e uma depilação por vez. */
export function avisaTroca(antes: readonly string[], depois: readonly string[]): string | null {
  const de = (ids: readonly string[], fora: readonly string[]) => limpa(ids).filter((id) => !fora.includes(id)).map((id) => porId.get(id) as Servico);
  const novos = de(depois, antes);
  const saiu = de(antes, depois).find((s) => s.vaga && novos.some((n) => n.vaga === s.vaga));
  if (!saiu) return null;
  const nome = minuscula(saiu.nome);
  const combo = calcula(antes).combo && !calcula(depois).combo;
  if (saiu.grupo === "corte" && novos.some((n) => n.grupo === "quimica" && n.vaga === "corte"))
    return combo ? `O corte já vem junto: saíram o ${nome} e o combo.` : `O corte já vem junto: o ${nome} saiu da conta.`;
  const da = saiu.vaga === "corte" ? "do" : "da";
  return `Entrou no lugar ${da} ${nome}${combo ? ", e o combo se desfez" : ""}.`;
}

export function temTudo(ids: readonly string[], partes: readonly string[]): boolean {
  return partes.length > 0 && partes.every((p) => ids.includes(p));
}

function precoDe(s: Servico, temCorte: boolean): number {
  return temCorte ? s.preco : (s.precoSozinho ?? s.preco);
}

export function calcula(ids: readonly string[]): Conta {
  const itens = limpa(ids).map((id) => porId.get(id) as Servico);
  const temCorte = itens.some((s) => s.vaga === "corte");
  const linha = (s: Servico): Linha => ({ id: s.id, nome: s.nome, preco: precoDe(s, temCorte), min: s.min, fresha: s.fresha });
  const avulso = itens.reduce((n, s) => n + precoDe(s, temCorte), 0);

  const c = COMBOS.find((x) => temTudo(ids, x.junta));
  const somaDoCombo = c ? itens.filter((s) => c.junta.includes(s.id)).reduce((n, s) => n + precoDe(s, temCorte), 0) : 0;
  const combo: Linha | null = c && c.preco < somaDoCombo ? { id: c.id, nome: c.nome, preco: c.preco, min: c.min, fresha: c.fresha } : null;

  const linhas = combo && c ? [combo, ...itens.filter((s) => !c.junta.includes(s.id)).map(linha)] : itens.map(linha);
  const total = linhas.reduce((n, l) => n + l.preco, 0);
  return { linhas, avulso, total, economia: avulso - total, minutos: linhas.reduce((n, l) => n + l.min, 0), combo };
}

export function reais(valor: number): string {
  return `R$${NBSP}${valor}`;
}

/** 5 → "5 min", 60 → "1h", 65 → "1h05". */
export function tempo(min: number): string {
  if (min < 60) return `${min}${NBSP}min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** Como se fala: "corte degradê, contorno e bigode". */
export function lista(nomes: readonly string[]): string {
  if (nomes.length < 2) return nomes[0] ?? "";
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

function minuscula(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Nome como entra no meio de uma frase: "corte e barba", "combo (corte, barba e sobrancelha)". */
export function nomeNaFrase(l: Pick<Linha, "nome">): string {
  const [antes, depois] = l.nome.split(": ");
  return depois ? `${minuscula(antes)} (${depois})` : minuscula(l.nome);
}

export function linkWhats(texto: string): string {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

export function mensagem(conta: Conta, barbeiro?: string | null): string {
  const com = barbeiro ? ` com o ${barbeiro}` : "";
  if (!conta.linhas.length) return `Oi! Quero marcar um horário no Studio Mazoni${com}. Que horas vocês têm?`;
  const itens = conta.linhas.map(nomeNaFrase).join(" + ");
  const valor = `${reais(conta.total)}, ${tempo(conta.minutos)}`.replaceAll(NBSP, " ");
  return `Oi! Quero marcar no Studio Mazoni${com}: ${itens}. Pelo site deu ${valor}. Que horário vocês têm?`;
}

export interface Destino {
  url: string;
  /** Serviço em que a agenda abre. */
  abreEm: Linha | null;
  /** O que a pessoa escolheu e a agenda não traz marcado, porque ela abre em um serviço por vez. */
  resto: Linha[];
}

/** A agenda online abre direto em um serviço. Com mais de um, abre no mais caro e o site avisa do resto. */
export function linkAgenda(conta: Conta): Destino {
  if (!conta.linhas.length) return { url: LINKS.agenda, abreEm: null, resto: [] };
  const abreEm = conta.linhas.reduce((a, b) => (b.preco > a.preco ? b : a));
  return { url: `${LINKS.agendaServico}${abreEm.fresha}`, abreEm, resto: conta.linhas.filter((l) => l !== abreEm) };
}

/* ---------- aberto agora ---------- */

/** 570 → "9h30", 540 → "9h". */
export function hora(min: number): string {
  const m = min % 60;
  return `${Math.floor(min / 60)}h${m ? String(m).padStart(2, "0") : ""}`;
}

const SEMANA: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Dia da semana e minutos do dia em Porto Alegre, seja qual for o relógio de quem visita. */
export function agoraEmPortoAlegre(data: Date): { dia: number; min: number } {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(data);
  const v = (t: Intl.DateTimeFormatPartTypes) => p.find((x) => x.type === t)?.value ?? "0";
  return { dia: SEMANA[v("weekday")] ?? 0, min: (Number(v("hour")) % 24) * 60 + Number(v("minute")) };
}

export interface Situacao {
  aberto: boolean;
  dia: number;
  titulo: string;
  detalhe: string;
}

export function situacao(data: Date, semana: readonly DiaAberto[] = HORARIO): Situacao {
  const { dia, min } = agoraEmPortoAlegre(data);
  const de = (d: number) => semana.find((x) => x.dia === d);
  const hoje = de(dia);
  if (hoje?.abre !== undefined && hoje.fecha !== undefined) {
    if (min >= hoje.abre && min < hoje.fecha) return { aberto: true, dia, titulo: "Aberto agora", detalhe: `até as ${hora(hoje.fecha)}` };
    if (min < hoje.abre) return { aberto: false, dia, titulo: "Fechado agora", detalhe: `abre hoje às ${hora(hoje.abre)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const d = de((dia + i) % 7);
    if (d?.abre !== undefined) {
      return { aberto: false, dia, titulo: "Fechado agora", detalhe: `abre ${i === 1 ? "amanhã" : d.nome} às ${hora(d.abre)}` };
    }
  }
  return { aberto: false, dia, titulo: "Fechado agora", detalhe: "" };
}
