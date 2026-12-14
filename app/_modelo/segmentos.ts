import type { Diferencial, Foto, SegmentoId, Servico, SiteNegocio } from "./tipos";

/** Cores e fontes de cada segmento. Viram variáveis CSS (--sn-*) no modelo.css. */
export type Tema = {
  escuro: boolean;
  fundo: string;
  superficie: string;
  texto: string;
  suave: string;
  destaque: string;
  textoNoDestaque: string;
  borda: string;
  fonteTitulo: "oswald" | "playfair";
};

const foto = (src: string, alt: string, largura: number, altura: number): Foto => ({
  src,
  alt,
  largura,
  altura,
});

const B = "/modelos/barbearia";
const E = "/modelos/estetica";

export const FOTOS = {
  barbearia: {
    hero: foto(`${B}/hero.webp`, "Cadeiras de barbeiro clássicas em ambiente com luz quente", 1000, 1495),
    interior: foto(`${B}/interior.webp`, "Interior de barbearia com cadeiras e espelhos", 1200, 822),
    navalha: foto(`${B}/navalha.webp`, "Barbeiro fazendo o acabamento do corte com navalha", 1200, 1798),
    tesoura: foto(`${B}/tesoura.webp`, "Corte de cabelo masculino na tesoura", 1200, 1500),
    barba: foto(`${B}/barba.webp`, "Barbeiro aparando a barba de um cliente com tesoura", 1200, 1800),
    ferramentas: foto(`${B}/ferramentas.webp`, "Máquinas, tesoura e pente de barbeiro sobre a bancada", 1200, 800),
    corte: foto(`${B}/corte.webp`, "Barbeiro de luvas pretas penteando e cortando o cabelo", 1200, 1800),
    cadeiras: foto(`${B}/cadeiras.webp`, "Cadeira de barbeiro dourada e espelho iluminado", 1200, 800),
  },
  estetica: {
    hero: foto(`${E}/hero.webp`, "Recepção clara e moderna de clínica de estética", 1000, 1500),
    salao: foto(`${E}/salao.webp`, "Salão de beleza moderno com cadeiras e espelhos", 1200, 2133),
    mascara: foto(`${E}/mascara.webp`, "Cliente recebendo máscara facial", 1200, 800),
    pincel: foto(`${E}/pincel.webp`, "Aplicação de creme no rosto com pincel", 1200, 1800),
    massagem: foto(`${E}/massagem.webp`, "Massagem facial com óleo em cabine de estética", 1200, 1799),
    facial: foto(`${E}/facial.webp`, "Tratamento facial em cabine de estética", 1200, 1800),
    limpeza: foto(`${E}/limpeza.webp`, "Esteticista aplicando máscara de argila no rosto", 1200, 1800),
    escova: foto(`${E}/escova.webp`, "Cabeleireira fazendo escova com secador", 1200, 801),
    cabeleireiro: foto(`${E}/cabeleireiro.webp`, "Salão de cabeleireiro com espelhos arredondados", 1200, 800),
  },
} as const;

export const TEMAS: Record<SegmentoId, Tema> = {
  barbearia: {
    escuro: true,
    fundo: "#0f0e0c",
    superficie: "#1a1815",
    texto: "#f3eee5",
    suave: "#a99f90",
    destaque: "#c9a25c",
    textoNoDestaque: "#14110c",
    borda: "#2f2a23",
    fonteTitulo: "oswald",
  },
  estetica: {
    escuro: false,
    fundo: "#faf6f2",
    superficie: "#ffffff",
    texto: "#2b2321",
    suave: "#76665f",
    destaque: "#a8705f",
    textoNoDestaque: "#ffffff",
    borda: "#eaded5",
    fonteTitulo: "playfair",
  },
  salao: {
    escuro: false,
    fundo: "#f8f5f3",
    superficie: "#ffffff",
    texto: "#262022",
    suave: "#746a6d",
    destaque: "#9a5b74",
    textoNoDestaque: "#ffffff",
    borda: "#ebe1e4",
    fonteTitulo: "playfair",
  },
};

export const NOME_SEGMENTO: Record<SegmentoId, string> = {
  barbearia: "Barbearia",
  estetica: "Clínica de estética",
  salao: "Salão de beleza",
};

type Padrao = Pick<SiteNegocio, "titulo" | "subtitulo" | "sobre" | "diferenciais" | "servicos" | "fotos">;

const SERVICOS: Record<SegmentoId, Servico[]> = {
  barbearia: [
    { nome: "Corte masculino", descricao: "Na tesoura ou na máquina, com lavagem e acabamento na navalha.", duracao: "40 min" },
    { nome: "Barba completa", descricao: "Toalha quente, navalha e hidratação para a pele não irritar.", duracao: "30 min" },
    { nome: "Corte + barba", descricao: "O combo completo para sair pronto, com preço especial.", duracao: "1h" },
    { nome: "Degradê", descricao: "Fade do zero ou do 1, bem marcado e alinhado ao seu estilo.", duracao: "45 min" },
    { nome: "Pigmentação", descricao: "Preenche falhas na barba ou no corte para um visual uniforme.", duracao: "20 min" },
    { nome: "Sobrancelha", descricao: "Limpeza na navalha ou na pinça, com acabamento natural.", duracao: "10 min" },
  ],
  estetica: [
    { nome: "Limpeza de pele profunda", descricao: "Higienização, extração e máscara calmante para uma pele renovada.", duracao: "1h30" },
    { nome: "Drenagem linfática", descricao: "Massagem que reduz o inchaço e melhora a circulação.", duracao: "1h" },
    { nome: "Peeling", descricao: "Renovação da pele para manchas, textura e marcas de acne.", duracao: "45 min" },
    { nome: "Massagem relaxante", descricao: "Alívio de tensões com óleos e movimentos lentos.", duracao: "1h" },
    { nome: "Design de sobrancelhas", descricao: "Desenho pensado para o seu rosto, com ou sem henna.", duracao: "40 min" },
    { nome: "Depilação a laser", descricao: "Redução dos pelos com aparelho moderno e sessões rápidas.", duracao: "a partir de 15 min" },
  ],
  salao: [
    { nome: "Corte feminino", descricao: "Corte pensado para o seu rosto e a sua rotina, com finalização.", duracao: "1h" },
    { nome: "Coloração", descricao: "Cor uniforme e duradoura, com produtos profissionais.", duracao: "2h" },
    { nome: "Mechas e luzes", descricao: "Iluminado natural ou marcado, do jeito que você imaginou.", duracao: "3h" },
    { nome: "Escova", descricao: "Lisa, modelada ou com volume, para o dia a dia ou para um evento.", duracao: "45 min" },
    { nome: "Manicure e pedicure", descricao: "Cuidado completo das unhas, com esmaltação caprichada.", duracao: "1h" },
    { nome: "Hidratação", descricao: "Tratamento para fios secos, com brilho e maciez já na primeira sessão.", duracao: "40 min" },
  ],
};

const DIFERENCIAIS: Record<SegmentoId, Diferencial[]> = {
  barbearia: [
    { titulo: "Hora marcada", texto: "Agende pelo WhatsApp e seja atendido no seu horário, sem fila.", icone: "calendario" },
    { titulo: "Acabamento na navalha", texto: "Cada corte termina com detalhe e capricho.", icone: "tesoura" },
    { titulo: "Ambiente para relaxar", texto: "Música boa, café e um papo enquanto você é atendido.", icone: "estrela" },
  ],
  estetica: [
    { titulo: "Avaliação personalizada", texto: "Cada tratamento começa entendendo a sua pele e o seu objetivo.", icone: "coracao" },
    { titulo: "Produtos de qualidade", texto: "Linhas profissionais e equipamentos higienizados a cada sessão.", icone: "escudo" },
    { titulo: "Ambiente acolhedor", texto: "Um momento só seu, com calma e privacidade.", icone: "folha" },
  ],
  salao: [
    { titulo: "Atendimento com hora marcada", texto: "Agende pelo WhatsApp, sem espera.", icone: "calendario" },
    { titulo: "Profissionais especializadas", texto: "Cabelo, unhas e beleza no mesmo lugar.", icone: "brilho" },
    { titulo: "Produtos profissionais", texto: "Resultado bonito que dura mais.", icone: "escudo" },
  ],
};

/** Textos e fotos padrão de cada segmento. Um site novo só precisa sobrescrever o que muda. */
export type Identidade = {
  nome: string;
  /** "a" (a barbearia) ou "o" (o studio). */
  artigo?: "a" | "o";
  /** Ex.: "no Santana", "na Tristeza". */
  onde?: string;
};

export function padraoDoSegmento(segmento: SegmentoId, { nome, artigo, onde = "em Porto Alegre" }: Identidade): Padrao {
  const a = artigo ?? (segmento === "salao" ? "o" : "a");
  const A = a.toUpperCase();
  const f = FOTOS;
  switch (segmento) {
    case "barbearia":
      return {
        titulo: "Seu estilo, no detalhe.",
        subtitulo: `Corte, barba e acabamento na navalha ${onde}. Agende em poucos segundos pelo WhatsApp.`,
        sobre: {
          titulo: `Sobre ${a} ${nome}`,
          paragrafos: [
            `${A} ${nome} nasceu para ser mais do que um lugar de cortar o cabelo: é um ponto de encontro para quem gosta de se cuidar sem perder tempo.`,
            "Atendimento com hora marcada, profissionais atualizados com as tendências e aquele acabamento que faz diferença no espelho.",
          ],
        },
        diferenciais: DIFERENCIAIS.barbearia,
        servicos: SERVICOS.barbearia,
        fotos: {
          hero: f.barbearia.hero,
          sobre: f.barbearia.interior,
          galeria: [f.barbearia.navalha, f.barbearia.ferramentas, f.barbearia.barba, f.barbearia.cadeiras, f.barbearia.corte, f.barbearia.tesoura],
        },
      };
    case "estetica":
      return {
        titulo: "Cuidado que aparece na sua pele.",
        subtitulo: `Tratamentos faciais e corporais ${onde}, com avaliação personalizada. Agende pelo WhatsApp.`,
        sobre: {
          titulo: `Sobre ${a} ${nome}`,
          paragrafos: [
            `${a === "a" ? "Na" : "No"} ${nome}, cada atendimento começa com uma conversa: entender a sua pele, a sua rotina e o resultado que você quer.`,
            "Usamos produtos profissionais e protocolos seguros para que você se sinta bem desde a primeira sessão.",
          ],
        },
        diferenciais: DIFERENCIAIS.estetica,
        servicos: SERVICOS.estetica,
        fotos: {
          hero: f.estetica.hero,
          sobre: f.estetica.facial,
          galeria: [f.estetica.mascara, f.estetica.massagem, f.estetica.limpeza, f.estetica.pincel],
        },
      };
    case "salao":
      return {
        titulo: "Beleza com hora marcada.",
        subtitulo: `Cabelo, unhas e cuidados ${onde}. Agende o seu horário pelo WhatsApp.`,
        sobre: {
          titulo: `Sobre ${a} ${nome}`,
          paragrafos: [
            `${A} ${nome} é o lugar para cuidar de você com calma, em um ambiente bonito e acolhedor.`,
            "Nossa equipe acompanha as tendências e escuta o que você quer antes de começar, para você sair exatamente como imaginou.",
          ],
        },
        diferenciais: DIFERENCIAIS.salao,
        servicos: SERVICOS.salao,
        fotos: {
          hero: f.estetica.salao,
          sobre: f.estetica.cabeleireiro,
          galeria: [f.estetica.escova, f.estetica.hero, f.estetica.mascara, f.estetica.pincel],
        },
      };
  }
}
