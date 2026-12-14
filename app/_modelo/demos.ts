/**
 * Prévias PRIVADAS para empresas reais (links /demo/...): não entram no sitemap, têm noindex e
 * só são enviadas uma a uma pelo Gabriel. Usam apenas dados públicos do Google Maps e do
 * Instagram (nome, endereço, telefone, nota). Fotos, serviços e textos são ilustrativos.
 * Fonte: Shared/lp-300/leads-porto-alegre.csv (auditoria de 10/12/2026). Sem limite geográfico:
 * leads de outras cidades entram com o campo `cidade`.
 */
import { criarSite, whatsappDoCelular } from "./criar";
import type { SegmentoId, SiteNegocio } from "./tipos";

type Lead = {
  slug: string;
  segmento: SegmentoId;
  nome: string;
  artigo?: "a" | "o";
  bairro: string;
  onde: string;
  /** Padrão: Porto Alegre (primeira auditoria). Leads de outras cidades informam a sua. */
  cidade?: string;
  endereco: string;
  telefone: string;
  instagram: string;
  nota: string;
  avaliacoes: number;
  maps: string;
};

const ROTULO: Record<SegmentoId, string> = {
  barbearia: "Barbearia",
  estetica: "Estética",
  salao: "Centro de beleza",
  restaurante: "Restaurante",
  confeitaria: "Confeitaria",
  petshop: "Pet shop",
  odontologia: "Odontologia",
  academia: "Academia",
  advocacia: "Advocacia",
  oficina: "Oficina mecânica",
  imobiliaria: "Imobiliária",
  contabilidade: "Contabilidade",
};

const LEADS: Lead[] = [
  {
    slug: "barbearia-sao-luiz-4sw7",
    segmento: "barbearia",
    nome: "Barbearia São Luiz",
    bairro: "Santana",
    onde: "no Santana",
    endereco: "R. São Luís, 835 - Santana, Porto Alegre - RS, 90620-170",
    telefone: "(51) 98478-7032",
    instagram: "barbeariasaoluiz835",
    nota: "4,7",
    avaliacoes: 294,
    maps: "https://www.google.com/maps/place/Barbearia+S%C3%A3o+Luiz/@-30.0502864,-51.2122955,16z",
  },
  {
    slug: "barbearia-monte-carlo-u6qg",
    segmento: "barbearia",
    nome: "Barbearia Monte Carlo",
    bairro: "Rio Branco",
    onde: "no Rio Branco",
    endereco: "Av. Protásio Alves, 2710 - Rio Branco, Porto Alegre - RS, 90410-004",
    telefone: "(51) 3334-5091",
    instagram: "montecarlobarbearia",
    nota: "4,7",
    avaliacoes: 255,
    maps: "https://www.google.com/maps/place/Barbearia+Monte+Carlo/@-30.0432593,-51.1901642,16z",
  },
  {
    slug: "cioccari-barbearia-kz04",
    segmento: "barbearia",
    nome: "Cioccari Barbearia",
    bairro: "Jardim Botânico",
    onde: "no Jardim Botânico",
    endereco: "R. Felizardo, 457 - Jardim Botânico, Porto Alegre - RS, 90690-200",
    telefone: "(51) 98436-2187",
    instagram: "cioccaribarbearia",
    nota: "4,6",
    avaliacoes: 247,
    maps: "https://www.google.com/maps/place/Cioccari+Barbearia/@-30.0505653,-51.1948028,16z",
  },
  {
    slug: "poa-barber-shop-xj5t",
    segmento: "barbearia",
    nome: "POA Barber Shop",
    bairro: "Partenon",
    onde: "no Partenon",
    endereco: "Av. Bento Gonçalves, 4135 - Partenon, Porto Alegre - RS, 90650-001",
    telefone: "(51) 3336-7768",
    instagram: "poabarbershop",
    nota: "4,8",
    avaliacoes: 217,
    maps: "https://www.google.com/maps/place/POA+Barber+Shop/@-30.0623821,-51.184346,16z",
  },
  {
    slug: "studio-la-barbiera-v2vv",
    segmento: "barbearia",
    nome: "Studio La Barbiera",
    artigo: "o",
    bairro: "Partenon",
    onde: "no Partenon",
    endereco: "Av. Bento Gonçalves, 1625 - Partenon, Porto Alegre - RS, 90650-002",
    telefone: "(51) 99341-9374",
    instagram: "studiolabarbiera_",
    nota: "5,0",
    avaliacoes: 215,
    maps: "https://www.google.com/maps/place/Studio+La+Barbiera/@-30.0566139,-51.2071723,16z",
  },
  {
    slug: "barber-shop-crush-x6uj",
    segmento: "barbearia",
    nome: "Barber Shop Crush",
    bairro: "Santo Antônio",
    onde: "no Santo Antônio",
    endereco: "R. Teixeira de Freitas, 486 - Santo Antônio, Porto Alegre - RS, 90640-220",
    telefone: "(51) 98443-9706",
    instagram: "barber_shop_crush",
    nota: "4,9",
    avaliacoes: 211,
    maps: "https://www.google.com/maps/place/Barber+Shop+Crush/@-30.0579099,-51.2132199,16z",
  },
  {
    slug: "donna-centro-de-beleza-wnma",
    segmento: "salao",
    nome: "Donna Centro de Beleza",
    artigo: "a",
    bairro: "Tristeza",
    onde: "na Tristeza",
    endereco: "R. Dr. Dias de Carvalho, 253 - Tristeza, Porto Alegre - RS, 91910-270",
    telefone: "(51) 3019-4841",
    instagram: "donnacentrodebeleza",
    nota: "4,8",
    avaliacoes: 273,
    maps: "https://www.google.com/maps/place/Donna+Centro+de+Beleza/@-30.1026387,-51.2540558,15z",
  },
  {
    slug: "estetica-oryuns-kssb",
    segmento: "estetica",
    nome: "Estética Oryuns",
    bairro: "Camaquã",
    onde: "no Camaquã",
    endereco: "R. Sílvio Silveira Soares, 2428 - Camaquã, Porto Alegre - RS, 91910-460",
    telefone: "(51) 3266-9281",
    instagram: "esteticaoryuns",
    nota: "4,8",
    avaliacoes: 236,
    maps: "https://www.google.com/maps/place/Est%C3%A9tica+Oryuns/@-30.1023317,-51.2530186,15z",
  },
  {
    slug: "aurea-essence-divh",
    segmento: "estetica",
    nome: "Áurea Essence Clínica de Estética",
    bairro: "Tristeza",
    onde: "na Tristeza",
    endereco: "Av. Otto Niemeyer, 2500 - Lj 128 - Tristeza, Porto Alegre - RS, 91910-001",
    telefone: "(51) 99860-2280",
    instagram: "aureaessence.poa",
    nota: "4,7",
    avaliacoes: 166,
    maps: "https://www.google.com/maps/place/%C3%81urea+Essence+Clinica+de+Est%C3%A9tica/@-30.1046558,-51.2424107,15z",
  },
  {
    slug: "rennovar-centro-estetico-slrx",
    segmento: "estetica",
    nome: "Rennovar Centro Estético",
    artigo: "o",
    bairro: "Cristo Redentor",
    onde: "no Cristo Redentor",
    endereco: "Av. Assis Brasil, 2827 - Sl 1008 (Office B) - Cristo Redentor, Porto Alegre - RS, 91010-004",
    telefone: "(51) 98938-6123",
    instagram: "rennovarcentroestetico",
    nota: "4,9",
    avaliacoes: 151,
    maps: "https://www.google.com/maps/place/RENNOVAR+CENTRO+EST%C3%89TICO/@-30.0073287,-51.18015,14z",
  },
];

export const DEMOS: SiteNegocio[] = LEADS.map((l) =>
  criarSite(l.segmento, {
    slug: l.slug,
    tipo: "demo",
    nome: l.nome,
    artigo: l.artigo,
    onde: l.onde,
    cidade: l.cidade ?? "Porto Alegre",
    chamada: `${ROTULO[l.segmento]} ${l.onde} · ${l.cidade ?? "Porto Alegre"}`,
    bairro: l.bairro,
    endereco: l.endereco,
    telefone: l.telefone,
    whatsapp: whatsappDoCelular(l.telefone),
    instagram: l.instagram,
    google: { nota: l.nota, avaliacoes: l.avaliacoes, url: l.maps },
  }),
);

export function demoPorSlug(slug: string) {
  return DEMOS.find((d) => d.slug === slug);
}
