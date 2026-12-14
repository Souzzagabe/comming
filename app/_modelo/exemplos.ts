/**
 * Sites de exemplo da vitrine (/exemplos/...). Empresas FICTÍCIAS: a página mostra a etiqueta
 * "site de exemplo" e os botões de WhatsApp vão para o Gabriel, não para um negócio real.
 */
import { criarSite } from "./criar";
import type { SegmentoId, SiteNegocio } from "./tipos";

export const WHATSAPP_GABRIEL = "5551989125407";

export const EXEMPLOS: SiteNegocio[] = [
  criarSite("barbearia", {
    slug: "barbearia",
    tipo: "exemplo",
    nome: "Navalha & Co.",
    chamada: "Barbearia no Centro Histórico · Porto Alegre",
    onde: "no Centro Histórico",
    bairro: "Centro Histórico",
    endereco: "Centro Histórico, Porto Alegre - RS",
    whatsapp: WHATSAPP_GABRIEL,
    instagram: "souzzagabe",
    google: { nota: "4,9", avaliacoes: 180 },
    horarios: [
      { dias: "Terça a sexta", horas: "9h às 20h" },
      { dias: "Sábado", horas: "8h às 18h" },
      { dias: "Domingo e segunda", horas: "Fechado" },
    ],
    servicos: [
      { nome: "Corte masculino", descricao: "Na tesoura ou na máquina, com lavagem e acabamento na navalha.", preco: "R$ 45", duracao: "40 min" },
      { nome: "Barba completa", descricao: "Toalha quente, navalha e hidratação para a pele não irritar.", preco: "R$ 35", duracao: "30 min" },
      { nome: "Corte + barba", descricao: "O combo completo para sair pronto, com preço especial.", preco: "R$ 70", duracao: "1h" },
      { nome: "Degradê", descricao: "Fade do zero ou do 1, bem marcado e alinhado ao seu estilo.", preco: "R$ 50", duracao: "45 min" },
      { nome: "Pigmentação", descricao: "Preenche falhas na barba ou no corte para um visual uniforme.", preco: "R$ 30", duracao: "20 min" },
      { nome: "Sobrancelha", descricao: "Limpeza na navalha ou na pinça, com acabamento natural.", preco: "R$ 15", duracao: "10 min" },
    ],
    avaliacoes: [
      { nome: "Rafael M.", texto: "Melhor degradê que já fiz. Horário respeitado e atendimento nota 10." },
      { nome: "Diego S.", texto: "Ambiente top, café bom e a barba ficou impecável. Já virei cliente." },
      { nome: "Lucas A.", texto: "Agendei pelo WhatsApp em 1 minuto e fui atendido na hora certa." },
    ],
  }),
  criarSite("estetica", {
    slug: "estetica",
    tipo: "exemplo",
    nome: "Essenza Estética",
    chamada: "Clínica de estética no Moinhos de Vento · Porto Alegre",
    onde: "no Moinhos de Vento",
    bairro: "Moinhos de Vento",
    endereco: "Moinhos de Vento, Porto Alegre - RS",
    whatsapp: WHATSAPP_GABRIEL,
    instagram: "souzzagabe",
    google: { nota: "5,0", avaliacoes: 96 },
    horarios: [
      { dias: "Segunda a sexta", horas: "9h às 19h" },
      { dias: "Sábado", horas: "9h às 14h" },
    ],
    servicos: [
      { nome: "Limpeza de pele profunda", descricao: "Higienização, extração e máscara calmante para uma pele renovada.", preco: "R$ 160", duracao: "1h30" },
      { nome: "Drenagem linfática", descricao: "Massagem que reduz o inchaço e melhora a circulação.", preco: "R$ 120", duracao: "1h" },
      { nome: "Peeling", descricao: "Renovação da pele para manchas, textura e marcas de acne.", preco: "R$ 190", duracao: "45 min" },
      { nome: "Massagem relaxante", descricao: "Alívio de tensões com óleos e movimentos lentos.", preco: "R$ 130", duracao: "1h" },
      { nome: "Design de sobrancelhas", descricao: "Desenho pensado para o seu rosto, com ou sem henna.", preco: "R$ 55", duracao: "40 min" },
      { nome: "Depilação a laser", descricao: "Redução dos pelos com aparelho moderno e sessões rápidas.", preco: "a partir de R$ 90", duracao: "15 min ou mais" },
    ],
    avaliacoes: [
      { nome: "Camila R.", texto: "A limpeza de pele mais caprichada que já fiz. Saí com a pele leve." },
      { nome: "Juliana P.", texto: "Atendimento atencioso, explicaram cada passo do tratamento." },
      { nome: "Fernanda L.", texto: "Lugar lindo e tranquilo. A drenagem fez diferença já na primeira sessão." },
    ],
  }),
  criarSite("salao", {
    slug: "salao",
    tipo: "exemplo",
    nome: "Studio Aurora",
    chamada: "Salão de beleza no Menino Deus · Porto Alegre",
    onde: "no Menino Deus",
    bairro: "Menino Deus",
    endereco: "Menino Deus, Porto Alegre - RS",
    whatsapp: WHATSAPP_GABRIEL,
    instagram: "souzzagabe",
    google: { nota: "4,8", avaliacoes: 134 },
    horarios: [
      { dias: "Terça a sábado", horas: "9h às 19h" },
      { dias: "Domingo e segunda", horas: "Fechado" },
    ],
    servicos: [
      { nome: "Corte feminino", descricao: "Corte pensado para o seu rosto e a sua rotina, com finalização.", preco: "R$ 90", duracao: "1h" },
      { nome: "Coloração", descricao: "Cor uniforme e duradoura, com produtos profissionais.", preco: "a partir de R$ 150", duracao: "2h" },
      { nome: "Mechas e luzes", descricao: "Iluminado natural ou marcado, do jeito que você imaginou.", preco: "a partir de R$ 320", duracao: "3h" },
      { nome: "Escova", descricao: "Lisa, modelada ou com volume, para o dia a dia ou para um evento.", preco: "R$ 60", duracao: "45 min" },
      { nome: "Manicure e pedicure", descricao: "Cuidado completo das unhas, com esmaltação caprichada.", preco: "R$ 65", duracao: "1h" },
      { nome: "Hidratação", descricao: "Tratamento para fios secos, com brilho e maciez já na primeira sessão.", preco: "R$ 80", duracao: "40 min" },
    ],
    avaliacoes: [
      { nome: "Patrícia G.", texto: "Saí com o cabelo exatamente como pedi. Equipe muito querida." },
      { nome: "Aline C.", texto: "As mechas ficaram naturais e o atendimento foi pontual." },
      { nome: "Bruna T.", texto: "Faço unha e escova toda semana, sempre impecável." },
    ],
  }),
];

export function exemploDoSegmento(segmento: SegmentoId) {
  return EXEMPLOS.find((s) => s.slug === segmento);
}
