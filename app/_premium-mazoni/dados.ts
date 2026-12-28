/**
 * Fatos do Studio Mazoni Barber, vistos em 28/12/2026 (agenda online, Instagram e Linktree deles).
 * Nada aqui é estimado. Preço, tempo e nota vêm da agenda online; planos, da arte do Instagram.
 */

/** Único lugar do número de WhatsApp: trocar aqui troca no site todo. É o do Linktree; a placa e a agenda online mostram o final 7727, e o dono ainda não disse qual vale. */
export const WHATSAPP = "5551993104246";

const FRESHA_CASA = "studio-mazoni-barber-rio-grande-do-sul-rua-abelardo-marques-180-g3c14hxb";

export const LINKS = {
  agenda: `https://www.fresha.com/pt/a/${FRESHA_CASA}`,
  agendaServico: `https://www.fresha.com/a/${FRESHA_CASA}/booking?offerItemId=`,
  instagram: "https://www.instagram.com/studiomazonibarber_/",
  mapa: "https://g.co/kgs/xvJC6a",
  rota: "https://www.google.com/maps/dir/?api=1&destination=Studio+Mazoni+Barber%2C+Rua+Abelardo+Marques%2C+180%2C+Porto+Alegre",
} as const;

export const CASA = {
  nome: "Studio Mazoni Barber",
  arroba: "@studiomazonibarber_",
  rua: "Rua Abelardo Marques, 180",
  bairro: "Santa Tereza, Porto Alegre",
  cep: "90850-410",
  lat: -30.070253,
  lon: -51.217197,
  nota: "5,0",
  avaliacoes: "1.457",
  vistoEm: "dezembro de 2026",
} as const;

export type Grupo = "corte" | "barba" | "detalhe" | "quimica";

export interface Servico {
  id: string;
  nome: string;
  /** Observação curta, só quando muda a escolha. */
  obs?: string;
  preco: number;
  /** Preço quando não vem junto de um corte. */
  precoSozinho?: number;
  min: number;
  grupo: Grupo;
  /** Só um de cada "vaga" por vez: não dá para fazer dois cortes na mesma sentada. */
  vaga?: "corte" | "barba" | "depilacao";
  fresha: string;
}

export const SERVICOS: readonly Servico[] = [
  { id: "degrade", nome: "Corte degradê", preco: 40, min: 30, grupo: "corte", vaga: "corte", fresha: "s:8426661" },
  { id: "tesoura", nome: "Corte só tesoura", preco: 40, min: 30, grupo: "corte", vaga: "corte", fresha: "s:17896843" },
  { id: "simples", nome: "Corte simples", obs: "uma máquina só", preco: 20, min: 30, grupo: "corte", vaga: "corte", fresha: "s:8426662" },
  { id: "barba", nome: "Barba simples", preco: 25, min: 30, grupo: "barba", vaga: "barba", fresha: "s:8427938" },
  { id: "barba-finalizada", nome: "Barba finalizada", obs: "com maquiagem capilar", preco: 30, min: 30, grupo: "barba", vaga: "barba", fresha: "s:8427954" },
  { id: "cavanhaque", nome: "Cavanhaque", preco: 10, min: 5, grupo: "barba", fresha: "s:13189191" },
  { id: "bigode", nome: "Bigode", preco: 10, min: 5, grupo: "barba", fresha: "s:8452128" },
  { id: "contorno", nome: "Contorno", preco: 15, min: 10, grupo: "detalhe", fresha: "s:8452118" },
  { id: "sobrancelha", nome: "Sobrancelha", obs: "R$ 15 sem o corte", preco: 10, precoSozinho: 15, min: 5, grupo: "detalhe", fresha: "s:8427897" },
  { id: "mascara", nome: "Máscara black", preco: 25, min: 30, grupo: "detalhe", fresha: "s:10176287" },
  { id: "nariz", nome: "Depilação nasal", preco: 15, min: 15, grupo: "detalhe", vaga: "depilacao", fresha: "s:21170697" },
  { id: "nariz-orelhas", nome: "Depilação de nariz e orelhas", preco: 25, min: 15, grupo: "detalhe", vaga: "depilacao", fresha: "s:21170727" },
  { id: "relaxamento", nome: "Corte + relaxamento", preco: 70, min: 45, grupo: "quimica", vaga: "corte", fresha: "s:8428024" },
  { id: "luzes", nome: "Corte + luzes platinadas", preco: 90, min: 60, grupo: "quimica", vaga: "corte", fresha: "s:8428033" },
  { id: "platinado", nome: "Corte + platinado", obs: "pode subir com o comprimento", preco: 140, min: 60, grupo: "quimica", vaga: "corte", fresha: "s:8428011" },
  { id: "coloracao", nome: "Corte + coloração", preco: 150, min: 60, grupo: "quimica", vaga: "corte", fresha: "s:14104608" },
];

export const GRUPOS: readonly { id: Grupo; nome: string }[] = [
  { id: "corte", nome: "Cabelo" },
  { id: "barba", nome: "Barba" },
  { id: "detalhe", nome: "Acabamento" },
  { id: "quimica", nome: "Cor e química, com corte" },
];

export interface Combo {
  id: string;
  nome: string;
  junta: readonly string[];
  preco: number;
  min: number;
  fresha: string;
}

/** Do maior para o menor: a conta usa o primeiro que couber. */
export const COMBOS: readonly Combo[] = [
  { id: "combo", nome: "Combo: corte, barba e sobrancelha", junta: ["degrade", "barba", "sobrancelha"], preco: 70, min: 65, fresha: "p:381105" },
  { id: "corte-e-barba", nome: "Corte e barba", junta: ["degrade", "barba"], preco: 60, min: 60, fresha: "s:8426660" },
];

export interface Plano {
  id: string;
  nome: string;
  inclui: string;
  preco: number;
  /** Mesma coisa paga avulsa. Sem valor quando depende de quantas vezes a pessoa vai. */
  avulso?: number;
  conta: string;
}

/** Arte do Instagram deles. Valem segunda, terça e quarta. Confirmado com o dono em 28/12/2026. */
export const PLANOS: readonly Plano[] = [
  { id: "corte", nome: "Corte", inclui: "4 cortes no mês", preco: 120, avulso: 160, conta: "Quatro cortes degradê avulsos dão R$ 160." },
  { id: "barba", nome: "Barba", inclui: "4 barbas no mês", preco: 85, avulso: 100, conta: "Quatro barbas avulsas dão R$ 100." },
  { id: "luxo", nome: "Luxo", inclui: "4 cortes simples e 4 barbas", preco: 160, avulso: 180, conta: "Tudo isso avulso dá R$ 180." },
  { id: "gold", nome: "Gold", inclui: "4 combos: corte, barba e sobrancelha", preco: 220, avulso: 280, conta: "Quatro combos avulsos dão R$ 280." },
  { id: "premium", nome: "Premium", inclui: "Corte ilimitado, marcando com 24 h de antecedência", preco: 240, conta: "Compensa a partir do 7º\u00a0corte degradê do\u00a0mês." },
];

export interface Barbeiro {
  id: "leo" | "deryck" | "gustavo";
  nome: string;
  completo: string;
  arroba: string;
  instagram: string;
}

export const EQUIPE: readonly Barbeiro[] = [
  { id: "leo", nome: "Léo", completo: "Léo Mazoni", arroba: "@mazonibarber", instagram: "https://www.instagram.com/mazonibarber/" },
  { id: "deryck", nome: "Deryck", completo: "Deryck", arroba: "@deryckbarber", instagram: "https://www.instagram.com/deryckbarber/" },
  { id: "gustavo", nome: "Gustavo", completo: "Gustavo", arroba: "@gusstavo_barber", instagram: "https://www.instagram.com/gusstavo_barber/" },
];

export interface Avaliacao {
  nome: string;
  data: string;
  dia: string;
  frase: string;
  sobre?: string;
}

/** Texto exato, com a grafia de quem escreveu. A primeira fica ao lado da foto do cliente barbudo, então a assinatura tem que combinar com ela. */
export const AVALIACOES: readonly Avaliacao[] = [
  { nome: "Valmor H.", data: "2026-12-08", dia: "08/12/2026", frase: "Atendimento top. Espaço aconchegante", sobre: "com o\u00a0Léo" },
  { nome: "Barbara O.", data: "2026-12-18", dia: "18/12/2026", frase: "Gustavo como sempre excelente profissional nota mil", sobre: "corte + luzes platinadas" },
  { nome: "Ana A.", data: "2026-11-28", dia: "28/11/2026", frase: "Ola gostei muito superou expectativas", sobre: "com o\u00a0Léo" },
  { nome: "Rafael P.", data: "2026-12-14", dia: "14/12/2026", frase: "Atendimento excelente." },
  { nome: "Júlia R.", data: "2026-12-09", dia: "09/12/2026", frase: "o melhor né!", sobre: "corte degradê com\u00a0o\u00a0Léo" },
];

export interface DiaAberto {
  /** 0 = domingo, como em Date. */
  dia: number;
  nome: string;
  /** Minutos desde a meia-noite, no horário de Porto Alegre. */
  abre?: number;
  fecha?: number;
}

export const HORARIO: readonly DiaAberto[] = [
  { dia: 1, nome: "segunda", abre: 13 * 60 + 30, fecha: 20 * 60 },
  { dia: 2, nome: "terça", abre: 9 * 60, fecha: 20 * 60 },
  { dia: 3, nome: "quarta", abre: 9 * 60, fecha: 20 * 60 },
  { dia: 4, nome: "quinta", abre: 9 * 60, fecha: 20 * 60 },
  { dia: 5, nome: "sexta", abre: 9 * 60, fecha: 20 * 60 },
  { dia: 6, nome: "sábado", abre: 9 * 60, fecha: 20 * 60 },
  { dia: 0, nome: "domingo" },
];

export interface CorteFoto {
  foto: string;
  nome: string;
  /** Serviços da lista que chegam nesse resultado. Vazio quando não há preço fechado para ele. */
  quero: readonly string[];
  /** Enquadramento desta vaga da grade, quando muda o da foto. */
  foco?: string;
  zoom?: number;
}

/** Na ordem da grade: a primeira é a principal, a segunda e a terceira são as pequenas (ficam as fotos de menos definição) e a última é deitada.
 * Mostram rosto de cliente: corte-6, corte-1 e corte-3 (e a FOTO_AVALIACOES). Para trocar, basta pôr aqui outro nome de fotos.ts. */
export const CORTES: readonly CorteFoto[] = [
  { foto: "corte-6", nome: "Texturizado com barba cheia", quero: ["degrade", "barba"] },
  { foto: "corte-8", nome: "Risca e degradê", quero: ["degrade"] },
  { foto: "corte-1", nome: "Degradê baixo e contorno", quero: ["degrade"], foco: "0% 4%", zoom: 1.12 },
  { foto: "corte-3", nome: "Degradê com barba", quero: ["degrade", "barba"] },
  { foto: "corte-5", nome: "Platinado", quero: ["platinado"] },
  { foto: "corte-2", nome: "Desenho na nuca", quero: [] },
  { foto: "corte-4", nome: "Cacheado com degradê baixo", quero: ["degrade"], foco: "50% 14%" },
  { foto: "corte-7", nome: "Penteado para trás", quero: ["degrade"], foco: "50% 73%" },
];

/** Foto ao lado das avaliações. Mostra rosto de cliente; sem cliente há leo-balcao e leo-sofa. */
export const FOTO_AVALIACOES = "leo-rindo";
