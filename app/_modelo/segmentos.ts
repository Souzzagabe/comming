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
  fonteTitulo: "oswald" | "playfair" | "grotesk";
  /** Segunda cor dos degradês do Premium. Sem ela, usa o destaque. */
  destaque2?: string;
};

/** Textos que mudam conforme o tipo de negócio (agendar, reservar, encomendar...). */
export type Textos = {
  /** Botão curto do topo. */
  acao: string;
  /** Botão principal com WhatsApp. */
  acaoLonga: string;
  /** Botão principal quando só há telefone. */
  acaoTelefone: string;
  /** Mensagem que o cliente do negócio manda no WhatsApp. */
  mensagem: string;
  servicosRotulo: string;
  servicosTitulo: string;
  verServicos: string;
  galeriaTitulo: string;
  avaliacoesTitulo: string;
  contatoTitulo: string;
  finalTitulo: string;
  finalWhatsapp: string;
  finalTelefone: string;
};

const foto = (src: string, alt: string, largura: number, altura: number): Foto => ({
  src,
  alt,
  largura,
  altura,
});

const B = "/modelos/barbearia";
const E = "/modelos/estetica";
/** Fotos dos segmentos novos: Unsplash, licença livre (ver FOTOS.md). Hero sempre em 1000x1250. */
const m = (seg: string, nome: string, alt: string, largura = 1200, altura = 800) =>
  foto(`/modelos/${seg}/${nome}.webp`, alt, largura, altura);
const hero = (seg: string, alt: string) => m(seg, "hero", alt, 1000, 1250);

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
  restaurante: {
    hero: hero("restaurante", "Salão de restaurante com mesas postas e taças"),
    cozinha: m("restaurante", "cozinha", "Chef cozinhando em uma cozinha profissional à noite", 1200, 1800),
    salmao: m("restaurante", "salmao", "Filé de salmão com legumes e taça de vinho tinto", 1200, 1800),
    molho: m("restaurante", "molho", "Chef servindo molho sobre o prato", 1200, 1200),
    finalizacao: m("restaurante", "finalizacao", "Chef finalizando um prato com folhas frescas", 1200, 1635),
    pratos: m("restaurante", "pratos", "Entradas montadas lado a lado no balcão"),
  },
  confeitaria: {
    hero: hero("confeitaria", "Cafeteria clara e moderna com balcão de madeira"),
    balcao: m("confeitaria", "balcao", "Bolos e doces expostos em um balcão rústico", 1200, 1800),
    croissants: m("confeitaria", "croissants", "Croissants dourados saídos do forno"),
    bolo: m("confeitaria", "bolo", "Bolo de chocolate em camadas com cerejas", 1200, 1385),
    latte: m("confeitaria", "latte", "Barista fazendo desenho no café com leite", 1200, 671),
    festa: m("confeitaria", "festa", "Bolo de aniversário colorido com cobertura rosa", 1200, 1600),
  },
  petshop: {
    hero: hero("petshop", "Cachorro branco de bandana depois do banho e tosa"),
    tosa: m("petshop", "tosa", "Tosa na tesoura em um poodle branco"),
    toalha: m("petshop", "toalha", "Cachorro enrolado na toalha depois do banho"),
    banho: m("petshop", "banho", "Cachorro na banheira esperando o banho", 1200, 1800),
    beagle: m("petshop", "beagle", "Beagle feliz olhando para a câmera", 1200, 900),
    correndo: m("petshop", "correndo", "Cachorrinho branco correndo na grama"),
  },
  odontologia: {
    hero: hero("odontologia", "Consultório odontológico claro e moderno"),
    consulta: m("odontologia", "consulta", "Dentista explicando o tratamento para a paciente", 1200, 900),
    sorriso: m("odontologia", "sorriso", "Mulher sorrindo com dentes bonitos"),
    cadeira: m("odontologia", "cadeira", "Cadeira odontológica em consultório equipado"),
    dentes: m("odontologia", "dentes", "Sorriso com dentes brancos e alinhados"),
    espelho: m("odontologia", "espelho", "Espelho odontológico em primeiro plano", 1200, 1800),
  },
  academia: {
    hero: hero("academia", "Academia ampla com equipamentos de musculação"),
    treinador: m("academia", "treinador", "Treinador montando o plano de treino com a aluna", 1200, 675),
    levantamento: m("academia", "levantamento", "Pessoa se preparando para levantar a barra"),
    acompanhamento: m("academia", "acompanhamento", "Professor acompanhando o agachamento da aluna", 1200, 675),
    salto: m("academia", "salto", "Alunos fazendo salto na caixa", 1200, 770),
    halteres: m("academia", "halteres", "Fileira de halteres na academia"),
  },
  advocacia: {
    hero: hero("advocacia", "Sala de reuniões com vista para a cidade"),
    reuniao: m("advocacia", "reuniao", "Advogada e cliente conversando sobre documentos", 1200, 675),
    justica: m("advocacia", "justica", "Estátua da Justiça com a balança"),
    livros: m("advocacia", "livros", "Livros e caderno sobre a mesa", 1200, 675),
    assinatura: m("advocacia", "assinatura", "Pessoa assinando um documento", 1200, 801),
    sala: m("advocacia", "sala", "Sala de reuniões com mesa grande"),
  },
  oficina: {
    hero: hero("oficina", "Oficina mecânica ampla, limpa e iluminada"),
    mecanico: m("oficina", "mecanico", "Mecânico trabalhando no motor do carro", 1200, 1800),
    pneu: m("oficina", "pneu", "Mecânico trocando o pneu do carro"),
    chave: m("oficina", "chave", "Mecânico usando uma chave no motor"),
    elevador: m("oficina", "elevador", "Mecânico revisando o carro no elevador", 1200, 1800),
    motor: m("oficina", "motor", "Detalhe das correias e polias do motor", 1200, 675),
  },
  imobiliaria: {
    hero: hero("imobiliaria", "Casa moderna iluminada ao entardecer"),
    chaves: m("imobiliaria", "chaves", "Mão segurando as chaves na porta de casa"),
    piscina: m("imobiliaria", "piscina", "Casa moderna com piscina"),
    sala: m("imobiliaria", "sala", "Sala de estar moderna com lareira e janelas grandes", 1200, 1800),
    living: m("imobiliaria", "living", "Sala de estar clara e aconchegante", 1200, 1800),
    fachada: m("imobiliaria", "fachada", "Fachada de casa moderna com piscina", 1200, 900),
  },
  contabilidade: {
    hero: hero("contabilidade", "Escritório moderno com computadores"),
    equipe: m("contabilidade", "equipe", "Equipe trabalhando em escritório moderno", 1200, 675),
    analise: m("contabilidade", "analise", "Pessoa analisando números ao lado do notebook", 1200, 801),
    calculadora: m("contabilidade", "calculadora", "Mãos usando calculadora sobre a mesa"),
    relatorio: m("contabilidade", "relatorio", "Profissional analisando gráficos no tablet", 1200, 801),
    painel: m("contabilidade", "painel", "Notebook com painel de indicadores financeiros", 1200, 855),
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
  restaurante: {
    escuro: true,
    fundo: "#0e0b09",
    superficie: "#181310",
    texto: "#f6efe7",
    suave: "#ab9d90",
    destaque: "#e0773b",
    textoNoDestaque: "#170c05",
    borda: "#2e241d",
    fonteTitulo: "playfair",
  },
  confeitaria: {
    escuro: false,
    fundo: "#fff8f4",
    superficie: "#ffffff",
    texto: "#3a2420",
    suave: "#7f625a",
    destaque: "#b9475e",
    textoNoDestaque: "#ffffff",
    borda: "#f1dfd7",
    fonteTitulo: "playfair",
  },
  petshop: {
    escuro: false,
    fundo: "#f6f7ff",
    superficie: "#ffffff",
    texto: "#1b1f3b",
    suave: "#5a6084",
    destaque: "#4f46e5",
    textoNoDestaque: "#ffffff",
    borda: "#e1e4f6",
    fonteTitulo: "grotesk",
  },
  odontologia: {
    escuro: false,
    fundo: "#f3fafa",
    superficie: "#ffffff",
    texto: "#0f2a2e",
    suave: "#4f6a6e",
    destaque: "#0b7a77",
    textoNoDestaque: "#ffffff",
    borda: "#d7eaea",
    fonteTitulo: "grotesk",
  },
  academia: {
    escuro: true,
    fundo: "#0a0a0a",
    superficie: "#141414",
    texto: "#f5f5f5",
    suave: "#a3a3a3",
    destaque: "#c6f432",
    textoNoDestaque: "#0a0a0a",
    borda: "#272727",
    fonteTitulo: "grotesk",
  },
  advocacia: {
    escuro: true,
    fundo: "#0b1120",
    superficie: "#121a2d",
    texto: "#eef1f7",
    suave: "#9ba5bb",
    destaque: "#cdae6e",
    textoNoDestaque: "#0f1420",
    borda: "#243049",
    fonteTitulo: "playfair",
  },
  oficina: {
    escuro: true,
    fundo: "#0e0f11",
    superficie: "#17191c",
    texto: "#f2f3f5",
    suave: "#9ea3aa",
    destaque: "#ff6b1a",
    textoNoDestaque: "#120800",
    borda: "#2a2d32",
    fonteTitulo: "oswald",
  },
  imobiliaria: {
    escuro: false,
    fundo: "#f6f6f2",
    superficie: "#ffffff",
    texto: "#1c2420",
    suave: "#5c6862",
    destaque: "#2d6a52",
    textoNoDestaque: "#ffffff",
    borda: "#e2e5df",
    fonteTitulo: "grotesk",
  },
  contabilidade: {
    escuro: false,
    fundo: "#f5f7fc",
    superficie: "#ffffff",
    texto: "#131a2c",
    suave: "#576076",
    destaque: "#1f4fd6",
    textoNoDestaque: "#ffffff",
    borda: "#e0e5f0",
    fonteTitulo: "grotesk",
  },
};

export const NOME_SEGMENTO: Record<SegmentoId, string> = {
  barbearia: "Barbearia",
  estetica: "Clínica de estética",
  salao: "Salão de beleza",
  restaurante: "Restaurante",
  confeitaria: "Café e confeitaria",
  petshop: "Pet shop",
  odontologia: "Clínica odontológica",
  academia: "Academia",
  advocacia: "Escritório de advocacia",
  oficina: "Oficina mecânica",
  imobiliaria: "Imobiliária",
  contabilidade: "Contabilidade",
};

const AGENDAR: Textos = {
  acao: "Agendar",
  acaoLonga: "Agendar pelo WhatsApp",
  acaoTelefone: "Ligar e agendar",
  mensagem: "Olá! Vi o site e quero agendar um horário.",
  servicosRotulo: "Serviços",
  servicosTitulo: "O que fazemos por você",
  verServicos: "Ver serviços",
  galeriaTitulo: "Um pouco do nosso dia a dia",
  avaliacoesTitulo: "Quem vem, volta",
  contatoTitulo: "Venha nos visitar",
  finalTitulo: "Bora marcar o seu horário?",
  finalWhatsapp: "Mande uma mensagem no WhatsApp e escolha o melhor dia para você.",
  finalTelefone: "Ligue para a gente e escolha o melhor dia para você.",
};

export const TEXTOS: Record<SegmentoId, Textos> = {
  barbearia: AGENDAR,
  estetica: AGENDAR,
  salao: AGENDAR,
  restaurante: {
    acao: "Reservar",
    acaoLonga: "Reservar mesa pelo WhatsApp",
    acaoTelefone: "Ligar e reservar",
    mensagem: "Olá! Vi o site e quero reservar uma mesa.",
    servicosRotulo: "Cardápio",
    servicosTitulo: "Pratos da casa",
    verServicos: "Ver cardápio",
    galeriaTitulo: "Direto da nossa cozinha",
    avaliacoesTitulo: "Quem prova, volta",
    contatoTitulo: "Venha nos visitar",
    finalTitulo: "Reserve a sua mesa",
    finalWhatsapp: "Mande uma mensagem no WhatsApp e garanta o seu lugar.",
    finalTelefone: "Ligue para a gente e garanta o seu lugar.",
  },
  confeitaria: {
    acao: "Encomendar",
    acaoLonga: "Encomendar pelo WhatsApp",
    acaoTelefone: "Ligar e encomendar",
    mensagem: "Olá! Vi o site e quero fazer uma encomenda.",
    servicosRotulo: "Cardápio",
    servicosTitulo: "Feito à mão, todo dia",
    verServicos: "Ver cardápio",
    galeriaTitulo: "Saindo do forno",
    avaliacoesTitulo: "Quem prova, encomenda de novo",
    contatoTitulo: "Venha tomar um café",
    finalTitulo: "Bora adoçar o seu dia?",
    finalWhatsapp: "Mande uma mensagem no WhatsApp e encomende o seu bolo ou os seus doces.",
    finalTelefone: "Ligue para a gente e encomende o seu bolo ou os seus doces.",
  },
  petshop: {
    acao: "Agendar",
    acaoLonga: "Agendar banho pelo WhatsApp",
    acaoTelefone: "Ligar e agendar",
    mensagem: "Olá! Vi o site e quero agendar banho e tosa para o meu pet.",
    servicosRotulo: "Serviços",
    servicosTitulo: "Cuidado completo para o seu pet",
    verServicos: "Ver serviços",
    galeriaTitulo: "Nossos clientes de quatro patas",
    avaliacoesTitulo: "Tutores que confiam",
    contatoTitulo: "Venha nos visitar",
    finalTitulo: "Bora deixar o seu pet cheiroso?",
    finalWhatsapp: "Mande uma mensagem no WhatsApp e escolha o melhor horário. Buscamos e levamos.",
    finalTelefone: "Ligue para a gente e escolha o melhor horário.",
  },
  odontologia: {
    acao: "Agendar",
    acaoLonga: "Agendar avaliação",
    acaoTelefone: "Ligar e agendar",
    mensagem: "Olá! Vi o site e quero agendar uma avaliação.",
    servicosRotulo: "Tratamentos",
    servicosTitulo: "Tratamentos para o seu sorriso",
    verServicos: "Ver tratamentos",
    galeriaTitulo: "Conheça a clínica",
    avaliacoesTitulo: "O que dizem os pacientes",
    contatoTitulo: "Onde estamos",
    finalTitulo: "Agende a sua avaliação",
    finalWhatsapp: "Mande uma mensagem no WhatsApp e escolha o melhor dia e horário.",
    finalTelefone: "Ligue para a clínica e escolha o melhor dia e horário.",
  },
  academia: {
    acao: "Aula grátis",
    acaoLonga: "Agendar aula experimental",
    acaoTelefone: "Ligar e agendar",
    mensagem: "Olá! Vi o site e quero agendar uma aula experimental.",
    servicosRotulo: "Planos",
    servicosTitulo: "Treine do seu jeito",
    verServicos: "Ver planos",
    galeriaTitulo: "Por dentro da academia",
    avaliacoesTitulo: "Quem treina aqui",
    contatoTitulo: "Venha treinar",
    finalTitulo: "A primeira aula é por nossa conta",
    finalWhatsapp: "Chame no WhatsApp e agende a sua aula experimental grátis.",
    finalTelefone: "Ligue para a gente e agende a sua aula experimental grátis.",
  },
  advocacia: {
    acao: "Contato",
    acaoLonga: "Falar com o escritório",
    acaoTelefone: "Ligar para o escritório",
    mensagem: "Olá! Vi o site e gostaria de agendar uma conversa com o escritório.",
    servicosRotulo: "Atuação",
    servicosTitulo: "Áreas de atuação",
    verServicos: "Ver áreas de atuação",
    galeriaTitulo: "O escritório",
    avaliacoesTitulo: "O que dizem os clientes",
    contatoTitulo: "Onde estamos",
    finalTitulo: "Precisa de orientação jurídica?",
    finalWhatsapp: "Mande uma mensagem no WhatsApp e agende uma conversa com a nossa equipe.",
    finalTelefone: "Ligue para o escritório e agende uma conversa com a nossa equipe.",
  },
  oficina: {
    acao: "Orçamento",
    acaoLonga: "Pedir orçamento pelo WhatsApp",
    acaoTelefone: "Ligar e pedir orçamento",
    mensagem: "Olá! Vi o site e quero um orçamento para o meu carro.",
    servicosRotulo: "Serviços",
    servicosTitulo: "Tudo para o seu carro",
    verServicos: "Ver serviços",
    galeriaTitulo: "Por dentro da oficina",
    avaliacoesTitulo: "Quem confia o carro com a gente",
    contatoTitulo: "Venha nos visitar",
    finalTitulo: "Seu carro em boas mãos",
    finalWhatsapp: "Mande o modelo do carro e o que ele precisa no WhatsApp e receba o orçamento.",
    finalTelefone: "Ligue para a oficina e peça o seu orçamento.",
  },
  imobiliaria: {
    acao: "Falar agora",
    acaoLonga: "Falar com um corretor",
    acaoTelefone: "Ligar para um corretor",
    mensagem: "Olá! Vi o site e quero ajuda para encontrar um imóvel.",
    servicosRotulo: "Serviços",
    servicosTitulo: "Como podemos ajudar",
    verServicos: "Ver serviços",
    galeriaTitulo: "Inspiração para o seu novo lar",
    avaliacoesTitulo: "Quem encontrou o seu lugar",
    contatoTitulo: "Onde estamos",
    finalTitulo: "Vamos encontrar o seu imóvel?",
    finalWhatsapp: "Conte no WhatsApp o que você procura e um corretor responde rapidinho.",
    finalTelefone: "Ligue para a gente e conte o que você procura.",
  },
  contabilidade: {
    acao: "Proposta",
    acaoLonga: "Pedir proposta pelo WhatsApp",
    acaoTelefone: "Ligar e pedir proposta",
    mensagem: "Olá! Vi o site e quero uma proposta de contabilidade para a minha empresa.",
    servicosRotulo: "Serviços",
    servicosTitulo: "Contabilidade sem dor de cabeça",
    verServicos: "Ver serviços",
    galeriaTitulo: "Nosso escritório",
    avaliacoesTitulo: "O que dizem os clientes",
    contatoTitulo: "Onde estamos",
    finalTitulo: "Bora organizar as contas da sua empresa?",
    finalWhatsapp: "Mande uma mensagem no WhatsApp e receba uma proposta sem compromisso.",
    finalTelefone: "Ligue para a gente e receba uma proposta sem compromisso.",
  },
};

type Padrao = Pick<SiteNegocio, "titulo" | "subtitulo" | "sobre" | "diferenciais" | "servicos" | "fotos">;

export const SERVICOS: Record<SegmentoId, Servico[]> = {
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
  restaurante: [
    { nome: "Ravioli de abóbora", descricao: "Massa fresca recheada, manteiga de sálvia e parmesão." },
    { nome: "Salmão grelhado", descricao: "Com legumes salteados e molho de ervas da casa." },
    { nome: "Bife ancho na brasa", descricao: "Corte de 300 g, batatas rústicas e chimichurri." },
    { nome: "Risoto de cogumelos", descricao: "Arbóreo cremoso com mix de cogumelos frescos." },
    { nome: "Menu executivo", descricao: "Entrada, prato do dia e sobremesa, de segunda a sexta no almoço." },
    { nome: "Petit gâteau", descricao: "Bolinho de chocolate quente com sorvete de creme." },
  ],
  confeitaria: [
    { nome: "Bolos de festa", descricao: "Massa fofinha e recheio à sua escolha, decorado do seu jeito." },
    { nome: "Doces finos", descricao: "Brigadeiros gourmet, bem-casados e docinhos para eventos." },
    { nome: "Croissants e folhados", descricao: "Massa amanteigada feita aqui, assada todas as manhãs." },
    { nome: "Fatias do dia", descricao: "Bolos e tortas para comer aqui, com um café passado na hora." },
    { nome: "Cafés especiais", descricao: "Espresso, cappuccino e métodos filtrados com grãos selecionados." },
    { nome: "Cestas e presentes", descricao: "Café da manhã completo entregue na casa de quem você ama." },
  ],
  petshop: [
    { nome: "Banho", descricao: "Shampoo próprio para o pelo, secagem e perfume suave.", duracao: "1h" },
    { nome: "Banho e tosa", descricao: "Tosa higiênica, na máquina ou na tesoura, do jeito que você pedir.", duracao: "2h" },
    { nome: "Hidratação dos pelos", descricao: "Tratamento para pelos secos ou embaraçados.", duracao: "30 min" },
    { nome: "Corte de unhas", descricao: "Rápido e sem estresse, com todo o cuidado.", duracao: "15 min" },
    { nome: "Leva e traz", descricao: "Buscamos e levamos o seu pet em casa, em carro adaptado." },
    { nome: "Rações e acessórios", descricao: "As principais marcas, petiscos e brinquedos na loja." },
  ],
  odontologia: [
    { nome: "Avaliação e limpeza", descricao: "Consulta completa, limpeza e orientação de cuidados em casa.", duracao: "1h" },
    { nome: "Clareamento dental", descricao: "Dentes mais brancos com segurança, no consultório ou em casa.", duracao: "3 sessões" },
    { nome: "Implantes", descricao: "Reposição de dentes com planejamento digital e acompanhamento." },
    { nome: "Alinhadores invisíveis", descricao: "Dentes alinhados sem aparelho de metal aparente." },
    { nome: "Lentes de contato dental", descricao: "Facetas finas para corrigir forma, cor e tamanho." },
    { nome: "Odontopediatria", descricao: "Atendimento leve e divertido para as crianças.", duracao: "45 min" },
  ],
  academia: [
    { nome: "Musculação", descricao: "Equipamentos novos e professores na sala o tempo todo." },
    { nome: "Funcional", descricao: "Aulas em grupo de 45 minutos, para todos os níveis." },
    { nome: "Personal trainer", descricao: "Treino individual com acompanhamento e avaliação física." },
    { nome: "Plano anual", descricao: "O melhor preço por mês, com avaliação física inclusa." },
    { nome: "Avaliação física", descricao: "Bioimpedância, medidas e um treino feito para o seu objetivo.", duracao: "40 min" },
    { nome: "Aula experimental", descricao: "Venha conhecer a academia e treinar com a gente." },
  ],
  advocacia: [
    { nome: "Direito de família", descricao: "Divórcio, guarda, pensão e inventário, com escuta e discrição." },
    { nome: "Direito trabalhista", descricao: "Orientação para empregados e empresas, do acordo ao processo." },
    { nome: "Direito do consumidor", descricao: "Cobranças indevidas, produtos com defeito e serviços não prestados." },
    { nome: "Direito previdenciário", descricao: "Aposentadorias, revisões e benefícios do INSS." },
    { nome: "Direito empresarial", descricao: "Contratos, abertura de empresa e assessoria preventiva." },
    { nome: "Direito imobiliário", descricao: "Compra e venda, locação, usucapião e regularização." },
  ],
  oficina: [
    { nome: "Revisão completa", descricao: "Check-up de mais de 30 itens, com relatório e fotos no WhatsApp." },
    { nome: "Troca de óleo e filtros", descricao: "Óleo indicado pelo fabricante e filtros de qualidade.", duracao: "40 min" },
    { nome: "Freios", descricao: "Pastilhas, discos e fluido, com teste antes da entrega.", duracao: "2h" },
    { nome: "Suspensão", descricao: "Amortecedores, molas e bandejas para o carro rodar macio." },
    { nome: "Injeção eletrônica", descricao: "Diagnóstico com scanner e limpeza de bicos.", duracao: "1h30" },
    { nome: "Ar-condicionado", descricao: "Higienização, carga de gás e conserto do sistema.", duracao: "1h" },
  ],
  imobiliaria: [
    { nome: "Comprar imóvel", descricao: "Casas e apartamentos selecionados para o seu perfil e orçamento." },
    { nome: "Alugar imóvel", descricao: "Locação com contrato claro e vistoria com fotos." },
    { nome: "Vender o seu imóvel", descricao: "Fotos profissionais, anúncio nos principais portais e visitas agendadas." },
    { nome: "Administração de aluguel", descricao: "Cobrança, repasse e manutenção sem você se preocupar." },
    { nome: "Avaliação de imóvel", descricao: "Saiba quanto vale o seu imóvel com base no mercado da região." },
    { nome: "Financiamento", descricao: "Ajuda com a simulação e a papelada junto ao banco." },
  ],
  contabilidade: [
    { nome: "Abertura de empresa", descricao: "CNPJ, contrato social e alvarás, sem você sair de casa.", duracao: "Até 15 dias" },
    { nome: "Contabilidade mensal", descricao: "Impostos, folha de pagamento e obrigações em dia." },
    { nome: "MEI", descricao: "Declaração anual, guias e ajuda para crescer para ME." },
    { nome: "Imposto de Renda", descricao: "Declaração de pessoa física feita com cuidado e sem malha fina." },
    { nome: "Planejamento tributário", descricao: "Escolha do regime certo para pagar menos imposto, dentro da lei." },
    { nome: "Troca de contador", descricao: "Cuidamos da transição com o escritório antigo." },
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
  restaurante: [
    { titulo: "Cozinha autoral", texto: "Receitas da casa com ingredientes frescos e da estação.", icone: "chef" },
    { titulo: "Reserva pelo WhatsApp", texto: "Garanta a sua mesa em poucos segundos.", icone: "calendario" },
    { titulo: "Ambiente para celebrar", texto: "Jantar a dois, almoço de negócios ou a família toda.", icone: "talheres" },
  ],
  confeitaria: [
    { titulo: "Feito à mão", texto: "Tudo produzido aqui, em pequenas fornadas, todos os dias.", icone: "bolo" },
    { titulo: "Encomendas pelo WhatsApp", texto: "Bolos e doces para a sua festa, do jeito que você imaginou.", icone: "calendario" },
    { titulo: "Café especial", texto: "Grãos selecionados e um cantinho gostoso para ficar.", icone: "cafe" },
  ],
  petshop: [
    { titulo: "Carinho de verdade", texto: "Banho sem pressa e sem estresse, com quem ama bicho.", icone: "pata" },
    { titulo: "Produtos seguros", texto: "Shampoos e perfumes próprios para cada tipo de pelo.", icone: "escudo" },
    { titulo: "Leva e traz", texto: "Buscamos e levamos o seu pet em casa.", icone: "carro" },
  ],
  odontologia: [
    { titulo: "Tecnologia digital", texto: "Raio-x e planejamento digital para tratamentos mais precisos.", icone: "brilho" },
    { titulo: "Atendimento humano", texto: "Sem pressa, explicando cada passo do tratamento.", icone: "sorriso" },
    { titulo: "Biossegurança", texto: "Materiais esterilizados e protocolos rigorosos.", icone: "escudo" },
  ],
  academia: [
    { titulo: "Equipamentos novos", texto: "Máquinas modernas e área de peso livre completa.", icone: "haltere" },
    { titulo: "Professores na sala", texto: "Acompanhamento de verdade, do primeiro dia em diante.", icone: "raio" },
    { titulo: "Horário estendido", texto: "Aberta cedo e até tarde para caber na sua rotina.", icone: "relogio" },
  ],
  advocacia: [
    { titulo: "Atendimento próximo", texto: "Você fala direto com o advogado responsável pelo seu caso.", icone: "balanca" },
    { titulo: "Linguagem clara", texto: "Explicamos cada etapa sem juridiquês.", icone: "pasta" },
    { titulo: "Sigilo absoluto", texto: "As suas informações protegidas do início ao fim.", icone: "escudo" },
  ],
  oficina: [
    { titulo: "Orçamento antes", texto: "Nada é feito sem a sua aprovação, com fotos de cada peça.", icone: "chave" },
    { titulo: "Garantia no serviço", texto: "Peças de qualidade e garantia por escrito.", icone: "escudo" },
    { titulo: "Entrega no prazo", texto: "Você sabe quando o carro fica pronto, sem surpresa.", icone: "relogio" },
  ],
  imobiliaria: [
    { titulo: "Corretores da região", texto: "Quem conhece o bairro ajuda você a escolher melhor.", icone: "casa" },
    { titulo: "Atendimento rápido", texto: "Visitas agendadas pelo WhatsApp, no seu horário.", icone: "calendario" },
    { titulo: "Negócio seguro", texto: "Documentação conferida antes de você assinar.", icone: "chaves" },
  ],
  contabilidade: [
    { titulo: "Tudo online", texto: "Documentos, guias e relatórios pelo WhatsApp e no painel.", icone: "grafico" },
    { titulo: "Contador dedicado", texto: "Uma pessoa que conhece a sua empresa e responde rápido.", icone: "calculadora" },
    { titulo: "Sem multas", texto: "Prazos acompanhados para você não pagar nada a mais.", icone: "escudo" },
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

const ARTIGO_PADRAO: Partial<Record<SegmentoId, "a" | "o">> = {
  salao: "o",
  restaurante: "o",
  petshop: "o",
  advocacia: "o",
};

export function padraoDoSegmento(segmento: SegmentoId, { nome, artigo, onde = "em Porto Alegre" }: Identidade): Padrao {
  const a = artigo ?? ARTIGO_PADRAO[segmento] ?? "a";
  const A = a.toUpperCase();
  const Em = a === "a" ? "Na" : "No";
  const f = FOTOS;
  const base = { diferenciais: DIFERENCIAIS[segmento], servicos: SERVICOS[segmento] };
  const sobre = (...paragrafos: string[]) => ({ titulo: `Sobre ${a} ${nome}`, paragrafos });
  switch (segmento) {
    case "barbearia":
      return {
        ...base,
        titulo: "Seu estilo, no detalhe.",
        subtitulo: `Corte, barba e acabamento na navalha ${onde}. Agende em poucos segundos pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} nasceu para ser mais do que um lugar de cortar o cabelo: é um ponto de encontro para quem gosta de se cuidar sem perder tempo.`,
          "Atendimento com hora marcada, profissionais atualizados com as tendências e aquele acabamento que faz diferença no espelho.",
        ),
        fotos: {
          hero: f.barbearia.hero,
          sobre: f.barbearia.interior,
          galeria: [f.barbearia.navalha, f.barbearia.ferramentas, f.barbearia.barba, f.barbearia.cadeiras, f.barbearia.corte, f.barbearia.tesoura],
        },
      };
    case "estetica":
      return {
        ...base,
        titulo: "Cuidado que aparece na sua pele.",
        subtitulo: `Tratamentos faciais e corporais ${onde}, com avaliação personalizada. Agende pelo WhatsApp.`,
        sobre: sobre(
          `${Em} ${nome}, cada atendimento começa com uma conversa: entender a sua pele, a sua rotina e o resultado que você quer.`,
          "Usamos produtos profissionais e protocolos seguros para que você se sinta bem desde a primeira sessão.",
        ),
        fotos: {
          hero: f.estetica.hero,
          sobre: f.estetica.facial,
          galeria: [f.estetica.mascara, f.estetica.massagem, f.estetica.limpeza, f.estetica.pincel],
        },
      };
    case "salao":
      return {
        ...base,
        titulo: "Beleza com hora marcada.",
        subtitulo: `Cabelo, unhas e cuidados ${onde}. Agende o seu horário pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} é o lugar para cuidar de você com calma, em um ambiente bonito e acolhedor.`,
          "Nossa equipe acompanha as tendências e escuta o que você quer antes de começar, para você sair exatamente como imaginou.",
        ),
        fotos: {
          hero: f.estetica.salao,
          sobre: f.estetica.cabeleireiro,
          galeria: [f.estetica.escova, f.estetica.hero, f.estetica.mascara, f.estetica.pincel],
        },
      };
    case "restaurante":
      return {
        ...base,
        titulo: "Comida de verdade, feita com calma.",
        subtitulo: `Cozinha autoral ${onde}, com ingredientes frescos e carta de vinhos. Reserve a sua mesa pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} nasceu da vontade de servir aquela comida que a gente faria para a família: bem temperada, bonita no prato e sem pressa.`,
          "O cardápio muda com as estações e tudo é preparado aqui, do pão da entrada à sobremesa.",
        ),
        fotos: {
          hero: f.restaurante.hero,
          sobre: f.restaurante.cozinha,
          galeria: [f.restaurante.salmao, f.restaurante.molho, f.restaurante.finalizacao, f.restaurante.pratos],
        },
      };
    case "confeitaria":
      return {
        ...base,
        titulo: "Doces que viram lembrança.",
        subtitulo: `Bolos, doces e café especial ${onde}. Encomende para a sua festa pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} começou numa cozinha de casa, com receitas de família, e hoje adoça os dias e as festas de muita gente.`,
          "Tudo é feito à mão, em pequenas fornadas, com ingredientes de verdade: manteiga, chocolate nobre e frutas frescas.",
        ),
        fotos: {
          hero: f.confeitaria.hero,
          sobre: f.confeitaria.balcao,
          galeria: [f.confeitaria.croissants, f.confeitaria.bolo, f.confeitaria.latte, f.confeitaria.festa],
        },
      };
    case "petshop":
      return {
        ...base,
        titulo: "Seu pet limpinho, cheiroso e feliz.",
        subtitulo: `Banho, tosa e cuidado com carinho ${onde}. Agende pelo WhatsApp, com leva e traz.`,
        sobre: sobre(
          `${A} ${nome} é feito por gente que ama bicho. Cada pet é tratado com calma, no tempo dele, para o banho ser um momento bom.`,
          "Usamos produtos próprios para cada tipo de pelo e mandamos fotos para você acompanhar tudo pelo WhatsApp.",
        ),
        fotos: {
          hero: f.petshop.hero,
          sobre: f.petshop.tosa,
          galeria: [f.petshop.toalha, f.petshop.banho, f.petshop.beagle, f.petshop.correndo],
        },
      };
    case "odontologia":
      return {
        ...base,
        titulo: "Um sorriso para mostrar sem medo.",
        subtitulo: `Odontologia completa ${onde}, com tecnologia digital e atendimento sem pressa. Agende a sua avaliação.`,
        sobre: sobre(
          `${Em} ${nome}, cada tratamento começa com uma boa conversa: entender o que incomoda você e explicar as opções com clareza.`,
          "Trabalhamos com planejamento digital, materiais de qualidade e um ambiente pensado para você se sentir tranquilo na cadeira.",
        ),
        fotos: {
          hero: f.odontologia.hero,
          sobre: f.odontologia.consulta,
          galeria: [f.odontologia.sorriso, f.odontologia.cadeira, f.odontologia.dentes, f.odontologia.espelho],
        },
      };
    case "academia":
      return {
        ...base,
        titulo: "Treine forte. Evolua de verdade.",
        subtitulo: `Musculação, funcional e personal ${onde}. Agende a sua aula experimental grátis pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} é para quem quer resultado sem complicação: equipamentos modernos, professores atentos e um ambiente que dá vontade de voltar.`,
          "Seja o seu primeiro treino ou o milésimo, a gente monta um plano para o seu objetivo e acompanha a sua evolução.",
        ),
        fotos: {
          hero: f.academia.hero,
          sobre: f.academia.treinador,
          galeria: [f.academia.levantamento, f.academia.acompanhamento, f.academia.salto, f.academia.halteres],
        },
      };
    case "advocacia":
      return {
        ...base,
        titulo: "Seus direitos, bem defendidos.",
        subtitulo: `Advocacia ${onde}, com atendimento próximo e linguagem clara. Fale com o escritório pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} atua com ética, discrição e dedicação a cada caso, do primeiro atendimento à solução.`,
          "Explicamos os caminhos possíveis com clareza, para que você tome decisões com segurança.",
        ),
        fotos: {
          hero: f.advocacia.hero,
          sobre: f.advocacia.reuniao,
          galeria: [f.advocacia.justica, f.advocacia.livros, f.advocacia.assinatura, f.advocacia.sala],
        },
      };
    case "oficina":
      return {
        ...base,
        titulo: "Seu carro em boas mãos.",
        subtitulo: `Mecânica geral ${onde}, com orçamento antes do serviço e fotos de cada peça. Peça o seu orçamento pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} trabalha com transparência: você aprova o orçamento, acompanha o serviço por fotos e recebe o carro no prazo combinado.`,
          "Equipe experiente, equipamentos de diagnóstico modernos e garantia por escrito em todos os serviços.",
        ),
        fotos: {
          hero: f.oficina.hero,
          sobre: f.oficina.mecanico,
          galeria: [f.oficina.pneu, f.oficina.chave, f.oficina.elevador, f.oficina.motor],
        },
      };
    case "imobiliaria":
      return {
        ...base,
        titulo: "O imóvel certo para a sua próxima fase.",
        subtitulo: `Compra, venda e aluguel ${onde}, com corretores que conhecem a região. Fale com a gente pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} ajuda famílias a encontrar o lugar certo para viver, com atendimento próximo e sem pressão.`,
          "Selecionamos os imóveis para o seu perfil, agendamos as visitas no seu horário e cuidamos da papelada até a entrega das chaves.",
        ),
        fotos: {
          hero: f.imobiliaria.hero,
          sobre: f.imobiliaria.chaves,
          galeria: [f.imobiliaria.piscina, f.imobiliaria.sala, f.imobiliaria.living, f.imobiliaria.fachada],
        },
      };
    case "contabilidade":
      return {
        ...base,
        titulo: "Sua empresa em dia, sem dor de cabeça.",
        subtitulo: `Contabilidade para MEI, pequenas e médias empresas ${onde}. Peça a sua proposta pelo WhatsApp.`,
        sobre: sobre(
          `${A} ${nome} cuida da parte chata para você focar no que importa: vender e atender bem os seus clientes.`,
          "Atendimento digital, contador dedicado e relatórios simples para você entender os números da sua empresa.",
        ),
        fotos: {
          hero: f.contabilidade.hero,
          sobre: f.contabilidade.equipe,
          galeria: [f.contabilidade.analise, f.contabilidade.calculadora, f.contabilidade.relatorio, f.contabilidade.painel],
        },
      };
  }
}
