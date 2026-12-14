/**
 * Modelo-base dos sites de negócio (landing pages de R$ 399, sites institucionais de R$ 499 e
 * sites Premium de R$ 899, com animações).
 *
 * Cada site é só um objeto `SiteNegocio`: nome, contatos, serviços e fotos. O visual vem do
 * segmento (ver segmentos.ts). Para um cliente novo: copie um exemplo, troque os dados e pronto.
 */

import type { Tema } from "./segmentos";

export type SegmentoId =
  | "barbearia"
  | "estetica"
  | "salao"
  | "restaurante"
  | "confeitaria"
  | "petshop"
  | "odontologia"
  | "academia"
  | "advocacia"
  | "oficina"
  | "imobiliaria"
  | "contabilidade";

/** "exemplo" = empresa fictícia na vitrine; "demo" = prévia privada para uma empresa real; "cliente" = site vendido. */
export type TipoSite = "exemplo" | "demo" | "cliente";

export type IconeId =
  | "calendario"
  | "estrela"
  | "tesoura"
  | "mapa"
  | "folha"
  | "escudo"
  | "coracao"
  | "relogio"
  | "brilho"
  | "talheres"
  | "chef"
  | "cafe"
  | "bolo"
  | "pata"
  | "sorriso"
  | "saude"
  | "haltere"
  | "raio"
  | "balanca"
  | "pasta"
  | "chave"
  | "carro"
  | "casa"
  | "chaves"
  | "calculadora"
  | "grafico";

export type Servico = {
  nome: string;
  descricao: string;
  /** Sem preço, o site mostra "Consulte". */
  preco?: string;
  duracao?: string;
};

export type Diferencial = { titulo: string; texto: string; icone: IconeId };

export type Avaliacao = { nome: string; texto: string };

export type Foto = { src: string; alt: string; largura: number; altura: number };

export type Horario = { dias: string; horas: string };

export type SiteNegocio = {
  slug: string;
  segmento: SegmentoId;
  tipo: TipoSite;
  nome: string;
  /** Rótulo curto acima do título, ex.: "Barbearia no Santana · Porto Alegre". */
  chamada: string;
  titulo: string;
  subtitulo: string;
  bairro?: string;
  cidade: string;
  endereco?: string;
  /** Telefone para mostrar, ex.: "(51) 98478-7032". */
  telefone?: string;
  /** Só dígitos com DDI, ex.: "5551984787032". Sem ele, os botões ligam para o telefone. */
  whatsapp?: string;
  /** Sem o @. */
  instagram?: string;
  google?: { nota: string; avaliacoes: number; url?: string };
  horarios?: Horario[];
  sobre: { titulo: string; paragrafos: string[] };
  diferenciais: Diferencial[];
  servicos: Servico[];
  /** Só em exemplos (fictícios, marcados) ou depoimentos reais autorizados pelo cliente. */
  avaliacoes?: Avaliacao[];
  fotos: { hero: Foto; sobre: Foto; galeria: Foto[] };
  /** Pacote Premium (R$ 899): liga as animações e os efeitos extras do modelo. */
  premium?: boolean;
  /** Troca cores ou fonte do tema do segmento (ex.: a identidade do cliente). */
  tema?: Partial<Tema>;
};
