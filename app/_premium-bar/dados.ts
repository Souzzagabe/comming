import { WHATSAPP_GABRIEL } from "../_modelo/exemplos";

/**
 * Dados do site Premium de bar e restaurante. O mesmo visual atende o exemplo público
 * (empresa fictícia) e prévias privadas de bares reais (só dados públicos do Google).
 */
export type Foto = { src: string; w: number; h: number; alt: string };

export type Horario = { dia: string; hora: string; abre?: string; fecha?: string };

export type BarDados = {
  tipo: "exemplo" | "demo";
  /** Paleta e tipografia. Sem tema: verde garrafa e latão. */
  tema?: "vitoria";
  /** Logo do próprio negócio (PNG/WebP transparente). Substitui o monograma. */
  logo?: Foto;
  /** Texto que gira em volta do selo do hero. */
  selo?: string;
  /** Programação da semana, mostrada na seção de eventos. */
  agenda?: { dia: string; texto: string }[];
  nome: string;
  monograma: string;
  /** Palavra grande do rodapé. */
  assinatura: string;
  local: { bairro: string; cidade: string; endereco: string; referencia?: string };
  /** Link principal de reserva (telefone ou WhatsApp). */
  reserva: { href: string; rotulo: string; externo: boolean };
  telefone?: { texto: string; href: string };
  telefone2?: { texto: string; href: string };
  instagram?: { usuario: string; href: string };
  nota: { valor: string; alvo: number; total: string; totalNum: number; fonte: string };
  /** dias: 0 = domingo ... 6 = sábado; null = fechado. */
  semana: (null | { abre: string; fecha: string })[];
  horariosTexto: Horario[];
  hero: { linhas: string[]; destaque: string; sub: string; sobre: string };
  faixa: string[];
  numeros: { valor: string; alvo: number; casas: number; milhar?: boolean; sufixo?: string; rotulo: string }[];
  manifesto: string;
  manifestoDestaques: string[];
  casa: { titulo: string; texto: string; foto: Foto }[];
  cardapio: { aba: string; itens: { nome: string; texto: string; tag?: string }[] }[];
  cardapioNota: string;
  noite: { rotulo: string; titulo: string; destaque: string; texto: string; foto: Foto };
  comodidades: string[];
  galeria: (Foto & { classe: string })[];
  avaliacoes: { rotulo: string; itens: { texto: string; autor?: string }[] };
  faixaTopo: { texto: string; botao: string; href: string };
  creditoFotos: string;
};

const wa = (texto: string) => `https://wa.me/${WHATSAPP_GABRIEL}?text=${encodeURIComponent(texto)}`;

const F = (nome: string, w: number, h: number, alt: string): Foto => ({ src: `/modelos/premium-bar/${nome}.webp`, w, h, alt });

const FOTOS = {
  hero: F("hero", 2200, 1467, ""),
  chope: F("chope", 1400, 2100, "Chope dourado sendo servido na torneira"),
  espuma: F("espuma", 1400, 933, "Copo de chope gelado com gotas na borda"),
  coquetel: F("coquetel", 1400, 935, "Coquetel âmbar sendo coado sobre uma pedra de gelo"),
  coquetelEscuro: F("coquetel-escuro", 1400, 933, "Coquetel com guarnição sobre bandeja de madeira, em luz baixa"),
  negroni: F("negroni", 1400, 2096, "Drink com azeitonas e ervas em copo baixo"),
  corte: F("corte", 1400, 933, "Corte de carne fatiado com legumes na tábua"),
  grelha: F("grelha", 1400, 933, "Carnes na grelha a carvão"),
  burger: F("burger", 1400, 877, "Hambúrguer com batatas fritas em prato escuro"),
  musica: F("musica", 1400, 933, "Dois músicos tocando ao vivo para as mesas de um bar aconchegante"),
  cobertura: F("cobertura", 1600, 1064, "Terraço com mesas de madeira e luzes à noite"),
  balcao: F("balcao", 1100, 1650, "Balcão do bar com garrafas, plantas e banquetas"),
  brinde: F("brinde", 1400, 933, "Amigos brindando com chope à mesa"),
};

/**
 * Prévia privada para o Boteco Vitória (Porto Alegre). Só dados públicos: Google Maps,
 * legendas do Instagram da casa e a página do bar no Comida di Buteco. Logo e cores da casa.
 */
export const BOTECO_VITORIA: BarDados = {
  tipo: "demo",
  tema: "vitoria",
  logo: { src: "/modelos/premium-bar/vitoria-logo.webp", w: 640, h: 502, alt: "Boteco Vitória, Porto Alegre" },
  selo: "O melhor para os melhores · Boteco Vitória · Jardim Botânico · ",
  agenda: [
    { dia: "Quarta", texto: "Karaokê, sem custo" },
    { dia: "Sexta", texto: "Roda de samba à noite" },
    { dia: "Sábado", texto: "Feijoada no almoço e roda de samba à noite" },
  ],
  nome: "Boteco Vitória",
  monograma: "BV",
  assinatura: "Vitória",
  local: {
    bairro: "Jardim Botânico",
    cidade: "Porto Alegre",
    endereco: "R. Felizardo, 445 · Jardim Botânico, Porto Alegre - RS",
    referencia: "pertinho do Bourbon Ipiranga",
  },
  reserva: { href: "tel:+5551995043364", rotulo: "Reservar mesa", externo: false },
  telefone: { texto: "(51) 99504-3364", href: "tel:+5551995043364" },
  telefone2: { texto: "(51) 3015-1291", href: "tel:+555130151291" },
  instagram: { usuario: "@botecovitoria", href: "https://www.instagram.com/botecovitoria/" },
  nota: { valor: "4,7", alvo: 4.7, total: "2.755", totalNum: 2755, fonte: "no Google" },
  semana: [
    null,
    null,
    { abre: "17:00", fecha: "01:00" },
    { abre: "17:00", fecha: "01:00" },
    { abre: "17:00", fecha: "01:00" },
    { abre: "17:00", fecha: "01:00" },
    { abre: "12:00", fecha: "01:00" },
  ],
  horariosTexto: [
    { dia: "Terça a sexta", hora: "17h à 1h" },
    { dia: "Sábado", hora: "12h à 1h" },
    { dia: "Domingo e segunda", hora: "Fechado" },
  ],
  hero: {
    linhas: ["O melhor", "para os"],
    destaque: "melhores.",
    sub: "Chope gelado, petiscos de boteco, feijoada aos sábados e roda de samba nas noites de sexta e sábado. Pertinho do Bourbon Ipiranga.",
    sobre: "Jardim Botânico · Porto Alegre",
  },
  faixa: ["Aqui, é só alegria", "Roda de samba sexta e sábado", "Karaokê às quartas", "Feijoada aos sábados", "Chope gelado"],
  numeros: [
    { valor: "4,7", alvo: 4.7, casas: 1, rotulo: "de nota no Google" },
    { valor: "2.755", alvo: 2755, casas: 0, milhar: true, rotulo: "avaliações de clientes" },
    { valor: "2", alvo: 2, casas: 0, rotulo: "noites de roda de samba por semana, sexta e sábado" },
  ],
  manifesto:
    "Aqui, é só alegria. Tapete vermelho na entrada, chope gelado na mesa e samba até tarde: no Boteco Vitória, o melhor é sempre para os melhores.",
  manifestoDestaques: ["alegria.", "vermelho", "samba", "melhores."],
  casa: [
    {
      titulo: "O chope",
      texto: "Gelado e cremoso, tirado do jeito certo. O pedido mais repetido nas avaliações, do primeiro ao último da noite.",
      foto: FOTOS.chope,
    },
    {
      titulo: "A cozinha",
      texto: "Petiscos de boteco que já foram ao Comida di Buteco, sanduíches caprichados e feijoada no almoço de sábado.",
      foto: FOTOS.corte,
    },
    {
      titulo: "O samba",
      texto: "Roda de samba nas noites de sexta e sábado, com grupos da cidade. É chegar, pedir um chope e cantar junto.",
      foto: FOTOS.musica,
    },
    {
      titulo: "A festa",
      texto: "Karaokê sem custo às quartas e espaço privativo para aniversário e confraternização. Aqui a comemoração é levada a sério.",
      foto: FOTOS.brinde,
    },
  ],
  cardapio: [
    {
      aba: "Petiscos",
      itens: [
        {
          nome: "Varal D'praia",
          texto: "Camarões envoltos em muçarela, empanados na farofa crocante, com iscas de peixe e maionese de mel defumado.",
          tag: "Comida di Buteco",
        },
        {
          nome: "Vou Festejar",
          texto: "Iscas de filé grelhadas no pão, com pasta de gorgonzola e a farofa da casa.",
          tag: "Comida di Buteco",
        },
        { nome: "Picada colombiana", texto: "Para dividir com a mesa, do jeito que o boteco gosta.", tag: "Destaque" },
      ],
    },
    {
      aba: "Sanduíches",
      itens: [
        { nome: "Filé com queijo brie", texto: "O sanduíche mais elogiado nas avaliações.", tag: "Mais elogiado" },
        { nome: "Hambúrguer da casa", texto: "Servido com batatas fritas." },
        { nome: "Lanches de boteco", texto: "Para matar a fome sem sair da roda." },
      ],
    },
    {
      aba: "Pratos",
      itens: [
        { nome: "Feijoada", texto: "Bufê completo no almoço de sábado, um dos clássicos da casa.", tag: "Sábado" },
        { nome: "Almoço de sábado", texto: "A casa abre ao meio-dia aos sábados." },
        { nome: "Comida caseira", texto: "Pratos para quem vem com fome de verdade." },
      ],
    },
    {
      aba: "Bar",
      itens: [
        { nome: "Chope bem gelado", texto: "Cremoso, o pedido número um da casa.", tag: "Mais pedido" },
        { nome: "Coquetéis", texto: "Clássicos e da casa, preparados na hora." },
        { nome: "Destilados e vinhos", texto: "Seleção para acompanhar a noite." },
      ],
    },
  ],
  cardapioNota:
    "Petiscos da página da casa no Comida di Buteco e itens citados no Google. Na versão final, entram o cardápio, as fotos e os preços de vocês.",
  noite: {
    rotulo: "Agenda",
    titulo: "Samba, karaokê",
    destaque: "e muita alegria.",
    texto: "Para aniversário, happy hour ou confraternização, a casa tem espaço privativo e aceita reservas: é só ligar e combinar.",
    foto: FOTOS.cobertura,
  },
  comodidades: [
    "Mesas externas",
    "Mesas na cobertura",
    "Música ao vivo",
    "Espaço privativo para eventos",
    "Aceita reservas",
    "Cães são bem-vindos",
    "Acessível para cadeira de rodas",
    "Wi-Fi grátis",
    "Entrega e para viagem",
  ],
  galeria: [
    { ...FOTOS.balcao, classe: "bv-g1" },
    { ...FOTOS.espuma, classe: "bv-g2" },
    { ...FOTOS.burger, classe: "bv-g3" },
    { ...FOTOS.negroni, classe: "bv-g4" },
    { ...FOTOS.coquetel, classe: "bv-g5" },
  ],
  avaliacoes: {
    rotulo: "Trechos de avaliações públicas no Google",
    itens: [
      { texto: "Lugar super agradável, comida deliciosa, música boa e um clima muito gostoso." },
      { texto: "Lanches ótimos, com destaque para o sanduíche de queijo brie com filé." },
      { texto: "Bom atendimento, lugar perfeito para reunir amigos, família, ótimas opções no cardápio." },
    ],
  },
  faixaTopo: {
    texto: "Prévia de site Premium feita para o Boteco Vitória por Gabriel de Souza. Fotos e textos ilustrativos.",
    botao: "Quero este site",
    href: wa("Olá, Gabriel! Vi a prévia do site Premium do Boteco Vitória e quero conversar."),
  },
  creditoFotos: "Fotos ilustrativas de bancos de imagem. Na versão final, entram as fotos da casa.",
};

/** Exemplo público do Premium para bar e restaurante. Empresa fictícia. */
export const CASA_LATAO: BarDados = {
  tipo: "exemplo",
  nome: "Casa Latão",
  monograma: "CL",
  assinatura: "Latão",
  local: {
    bairro: "Pinheiros",
    cidade: "São Paulo",
    endereco: "Pinheiros, São Paulo - SP",
  },
  reserva: {
    href: wa("Olá! Vi o site de exemplo da Casa Latão e quero reservar uma mesa."),
    rotulo: "Reservar mesa",
    externo: true,
  },
  instagram: { usuario: "@souzzagabe", href: "https://instagram.com/souzzagabe" },
  nota: { valor: "4,8", alvo: 4.8, total: "1.214", totalNum: 1214, fonte: "no Google" },
  semana: [
    { abre: "12:00", fecha: "18:00" },
    null,
    { abre: "18:00", fecha: "00:00" },
    { abre: "18:00", fecha: "00:00" },
    { abre: "18:00", fecha: "01:00" },
    { abre: "18:00", fecha: "02:00" },
    { abre: "12:00", fecha: "02:00" },
  ],
  horariosTexto: [
    { dia: "Terça a quinta", hora: "18h à 0h" },
    { dia: "Sexta", hora: "18h às 2h" },
    { dia: "Sábado", hora: "12h às 2h" },
    { dia: "Domingo", hora: "12h às 18h" },
  ],
  hero: {
    linhas: ["Coquetel autoral,", "brasa e"],
    destaque: "boa conversa.",
    sub: "Bar e cozinha de brasa em Pinheiros. Chope artesanal, coquetéis de assinatura e música ao vivo às quintas.",
    sobre: "Bar & Cozinha · Pinheiros",
  },
  faixa: ["Coquetéis de assinatura", "Cozinha de brasa", "Chope artesanal", "Música ao vivo", "Terraço"],
  numeros: [
    { valor: "4,8", alvo: 4.8, casas: 1, rotulo: "de nota no Google" },
    { valor: "1.214", alvo: 1214, casas: 0, milhar: true, rotulo: "avaliações de clientes" },
    { valor: "12", alvo: 12, casas: 0, rotulo: "coquetéis de assinatura na carta" },
  ],
  manifesto:
    "A gente acredita em luz baixa, copo pesado e cozinha sem pressa. Cada coquetel tem história, cada corte vai para a brasa na hora e cada mesa vira a melhor da casa.",
  manifestoDestaques: ["baixa,", "brasa", "casa."],
  casa: [
    {
      titulo: "O bar",
      texto: "Doze coquetéis de assinatura, clássicos bem feitos e uma carta de destilados escolhida garrafa por garrafa.",
      foto: FOTOS.coquetel,
    },
    {
      titulo: "A brasa",
      texto: "Cortes selecionados, grelhados no carvão e servidos na tábua, para dividir com a mesa.",
      foto: FOTOS.grelha,
    },
    {
      titulo: "O chope",
      texto: "Quatro torneiras de cervejarias da região, sempre geladas e trocadas a cada estação.",
      foto: FOTOS.chope,
    },
    {
      titulo: "A noite",
      texto: "Música ao vivo às quintas e um terraço que fica cheio até tarde nos fins de semana.",
      foto: FOTOS.musica,
    },
  ],
  cardapio: [
    {
      aba: "Para petiscar",
      itens: [
        { nome: "Croquete de costela", texto: "Costela desfiada, maionese de alho assado.", tag: "Da casa" },
        { nome: "Pastel de queijo da serra", texto: "Massa fina, mel picante." },
        { nome: "Tábua de embutidos", texto: "Seleção da semana, pão de fermentação natural." },
      ],
    },
    {
      aba: "Da brasa",
      itens: [
        { nome: "Bife ancho na brasa", texto: "Farofa de manteiga, vinagrete de pimenta.", tag: "Mais pedido" },
        { nome: "Hambúrguer Latão", texto: "Blend da casa, queijo canastra, batatas." },
        { nome: "Legumes na brasa", texto: "Com coalhada e azeite de ervas." },
      ],
    },
    {
      aba: "Coquetéis",
      itens: [
        { nome: "Latão", texto: "Cachaça envelhecida, vermute, bitter de laranja.", tag: "Assinatura" },
        { nome: "Jardim", texto: "Gin, limão, alecrim e tônica." },
        { nome: "Negroni da casa", texto: "Clássico, com gin infusionado em café." },
      ],
    },
    {
      aba: "Chope",
      itens: [
        { nome: "Pilsen", texto: "Leve, gelada, para começar.", tag: "Torneira 1" },
        { nome: "IPA", texto: "Cítrica e amarga na medida." },
        { nome: "Red Ale", texto: "Caramelo e final seco." },
      ],
    },
  ],
  cardapioNota: "Cardápio de exemplo. Empresa e pratos fictícios.",
  noite: {
    rotulo: "Eventos",
    titulo: "Aniversário, happy hour",
    destaque: "ou casamento intimista.",
    texto: "O terraço fecha para grupos de 20 a 60 pessoas, com cardápio e bar sob medida.",
    foto: FOTOS.cobertura,
  },
  comodidades: [
    "Terraço",
    "Música ao vivo às quintas",
    "Espaço para eventos",
    "Reserva pelo WhatsApp",
    "Pet friendly",
    "Acessível",
    "Wi-Fi grátis",
  ],
  galeria: [
    { ...FOTOS.balcao, classe: "bv-g1" },
    { ...FOTOS.coquetelEscuro, classe: "bv-g2" },
    { ...FOTOS.burger, classe: "bv-g3" },
    { ...FOTOS.negroni, classe: "bv-g4" },
    { ...FOTOS.brinde, classe: "bv-g5" },
  ],
  avaliacoes: {
    rotulo: "Depoimentos ilustrativos",
    itens: [
      { texto: "O melhor negroni da cidade, e o atendimento faz você querer voltar na semana seguinte.", autor: "Marina T." },
      { texto: "Reservei o terraço para o meu aniversário. Tudo impecável, do coquetel à sobremesa.", autor: "Paulo R." },
      { texto: "Luz baixa, música boa e uma cozinha de brasa que surpreende. Virou o nosso lugar.", autor: "Lívia e Caio" },
    ],
  },
  faixaTopo: {
    texto: "Site Premium de exemplo · empresa fictícia, criado por Gabriel de Souza.",
    botao: "Quero um Premium",
    href: wa('Olá, Gabriel! Vi o site Premium de exemplo "Casa Latão" e quero um site Premium para o meu negócio.'),
  },
  creditoFotos: "Fotos ilustrativas de bancos de imagem.",
};
