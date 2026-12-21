export type Foto = { src: string; w: number; h: number; alt: string };

/** Ponto dourado clicável numa foto do showroom (x e y em % da foto). Só itens que o anúncio cita. */
export type Ponto = { x: number; y: number; titulo: string; texto: string };
/** Ângulo do showroom virtual: 3 de fora (frente, lateral, traseira) e a cabine */
export type Vista = { id: "frente" | "lateral" | "traseira" | "interior"; nome: string; foto: Foto; pontos: Ponto[] };

export type Carro = {
  id: string;
  marca: string;
  modelo: string;
  versao: string;
  ano: number;
  motor: string;
  cambio: string;
  /** só o que o anúncio informou; sem número, o hodômetro mostra "a confirmar" */
  km: number | null;
  preco: string;
  local: string;
  selos: string[];
  itens: string[];
  foto: Foto;
  /** data do post no Instagram, para a nota de disponibilidade */
  anunciado: string;
  /** showroom virtual: recortes da colagem do anúncio (frente = foto principal) */
  vistas: Vista[];
};

export type Marcha = { titulo: string; texto: string };
export type Numero = { valor: number; casas?: number; unidade: string; legenda: string };

export type AutoDados = {
  nome: string;
  usuario: string;
  instagram: string;
  /** Direct do Instagram: o único contato público hoje */
  direct: string;
  /** número só com dígitos (DDI + DDD). null = a empresa não divulga WhatsApp */
  whatsapp: string | null;
  cidade: string;
  logo: Foto;
  marchas: Marcha[];
  carros: Carro[];
  numeros: Numero[];
  atendente: { nome: string; papel: string; frase: string; usuario: string };
  tipos: string[];
  faixas: string[];
};

const P = "/modelos/platinum";

/* Textos dos pontos: o nome do item vem da legenda do anúncio; o texto só explica para que ele serve. */
const CAMERA: Omit<Ponto, "x" | "y"> = { titulo: "Câmera de ré", texto: "Mostra o que está atrás do carro na hora de manobrar." };
const SENSOR: Omit<Ponto, "x" | "y"> = { titulo: "Sensor de estacionamento", texto: "Bipa mais rápido conforme o obstáculo se aproxima." };
const MULTIMIDIA: Omit<Ponto, "x" | "y"> = { titulo: "Multimídia", texto: "Central com tela no painel." };
const PILOTO: Omit<Ponto, "x" | "y"> = {
  titulo: "Piloto automático",
  texto: "Segura a velocidade escolhida na estrada, sem o pé no acelerador.",
};
const ANGULO = { w: 900, h: 733 };

/**
 * Prévia privada para a Platinum Selection (@platinumselection), Porto Alegre.
 * Tudo aqui saiu do Instagram público da empresa (bio, legendas e fotos dos anúncios de 2026) e da bio
 * do Pablo Vizcaychipi. Fotos usadas só nesta prévia, sem autorização ainda.
 */
export const PLATINUM_SELECTION: AutoDados = {
  nome: "Platinum Selection",
  usuario: "platinumselection",
  instagram: "https://www.instagram.com/platinumselection/",
  direct: "https://ig.me/m/platinumselection",
  whatsapp: null,
  cidade: "Porto Alegre · RS",
  logo: { src: `${P}/logo.webp`, w: 720, h: 720, alt: "Logo da Platinum Selection: PS prateado com detalhe dourado" },
  marchas: [
    {
      titulo: "Curadoria automotiva",
      texto:
        "Antes de chegar até você, cada carro passa pelo nosso filtro: procedência, estado, quilometragem e se o preço faz sentido.",
    },
    {
      titulo: "Seleção e oportunidades",
      texto:
        "Você diz o que procura e a gente vai atrás. Do primeiro carro ao sonho de garagem, só mostramos o que vale a sua visita.",
    },
    {
      titulo: "Atendimento e negócios",
      texto:
        "Conversa direta, sem pressa e sem empurrar. Negociação, documentação e a experiência de fechar um bom negócio.",
    },
  ],
  carros: [
    {
      id: "sentra",
      marca: "Nissan",
      modelo: "Sentra",
      versao: "Advance 2.0 16V",
      ano: 2023,
      motor: "2.0 16V",
      cambio: "Automático",
      km: 47000,
      preco: "R$ 119.900",
      local: "Gravataí · RS",
      selos: ["Único dono", "Laudo cautelar"],
      itens: [
        "Manual e chave reserva",
        "Ar-condicionado dual zone",
        "Piloto automático",
        "Multimídia",
        "Câmera de ré",
        "Sensor de estacionamento",
      ],
      foto: { src: `${P}/sentra.webp`, w: 1600, h: 900, alt: "Nissan Sentra Advance prata em um showroom claro" },
      anunciado: "junho de 2026",
      vistas: [
        {
          id: "frente",
          nome: "Frente",
          foto: { src: `${P}/sentra.webp`, w: 1600, h: 900, alt: "Sentra prata visto pela frente, de lado" },
          pontos: [
            { x: 30, y: 40, titulo: "Motor e câmbio", texto: "2.0 16V com câmbio automático." },
            { x: 68, y: 42, titulo: "Procedência", texto: "Único dono, com manual, chave reserva e laudo cautelar." },
            { x: 47, y: 72, titulo: "Direção elétrica", texto: "Deixa o volante leve na hora de manobrar." },
          ],
        },
        {
          id: "lateral",
          nome: "Lateral",
          foto: { src: `${P}/sentra-lateral.webp`, ...ANGULO, alt: "Sentra prata visto de lado, por trás" },
          pontos: [{ x: 57, y: 63, titulo: "47.000 km", texto: "Quilometragem informada no anúncio." }],
        },
        {
          id: "traseira",
          nome: "Traseira",
          foto: { src: `${P}/sentra-traseira.webp`, ...ANGULO, alt: "Traseira do Sentra prata" },
          pontos: [
            { x: 50, y: 40, ...CAMERA },
            { x: 32, y: 79, ...SENSOR },
          ],
        },
        {
          id: "interior",
          nome: "Cabine",
          foto: { src: `${P}/sentra-interior.webp`, w: 760, h: 943, alt: "Painel, volante e câmbio do Sentra" },
          pontos: [
            { x: 57, y: 13, ...MULTIMIDIA },
            {
              x: 68,
              y: 31,
              titulo: "Ar-condicionado dual zone",
              texto: "Motorista e passageiro escolhem, cada um, a sua temperatura.",
            },
            { x: 27, y: 47, ...PILOTO },
            { x: 72, y: 52, titulo: "Câmbio automático", texto: "Sem pedal de embreagem: conforto no trânsito do dia a dia." },
          ],
        },
      ],
    },
    {
      id: "argo",
      marca: "Fiat",
      modelo: "Argo",
      versao: "Trekking 1.3 8V Flex",
      ano: 2024,
      motor: "1.3 8V Flex",
      cambio: "Automático",
      km: 13400,
      preco: "R$ 94.900",
      local: "Gravataí · RS",
      selos: ["Único dono", "13.400 km"],
      itens: [
        "Manual e chave reserva",
        "Ar-condicionado digital",
        "Piloto automático",
        "Multimídia",
        "Câmera de ré",
        "Sensor de estacionamento",
      ],
      foto: { src: `${P}/argo.webp`, w: 1600, h: 900, alt: "Fiat Argo Trekking cinza com detalhes laranja" },
      anunciado: "maio de 2026",
      vistas: [
        {
          id: "frente",
          nome: "Frente",
          foto: { src: `${P}/argo.webp`, w: 1600, h: 900, alt: "Argo Trekking cinza visto pela frente" },
          pontos: [
            { x: 40, y: 38, titulo: "Motor e câmbio", texto: "1.3 8V Flex com câmbio automático." },
            { x: 75, y: 42, titulo: "Procedência", texto: "Único dono, com manual e chave reserva." },
          ],
        },
        {
          id: "lateral",
          nome: "Lateral",
          foto: { src: `${P}/argo-lateral.webp`, ...ANGULO, alt: "Argo Trekking cinza visto de lado, por trás" },
          pontos: [{ x: 47, y: 77, titulo: "13.400 km", texto: "Quilometragem informada no anúncio." }],
        },
        {
          id: "traseira",
          nome: "Traseira",
          foto: { src: `${P}/argo-traseira.webp`, ...ANGULO, alt: "Traseira do Argo Trekking cinza" },
          pontos: [
            { x: 52, y: 71, ...CAMERA },
            { x: 30, y: 88, ...SENSOR },
          ],
        },
        {
          id: "interior",
          nome: "Cabine",
          foto: { src: `${P}/argo-interior.webp`, w: 760, h: 805, alt: "Volante e painel do Argo Trekking" },
          pontos: [
            { x: 77, y: 22, ...MULTIMIDIA },
            { x: 92, y: 45, titulo: "Ar-condicionado digital", texto: "Temperatura ajustada no controle digital." },
            { x: 25, y: 68, ...PILOTO },
          ],
        },
      ],
    },
    {
      id: "kwid",
      marca: "Renault",
      modelo: "Kwid",
      versao: "Intense 1.0 12V Flex",
      ano: 2023,
      motor: "1.0 12V Flex",
      cambio: "Manual",
      km: null,
      preco: "R$ 56.900",
      local: "Gravataí · RS",
      selos: ["Manual e chave reserva"],
      itens: ["Ar-condicionado", "Câmera de ré", "Airbag duplo", "Painel digital", "Computador de bordo", "Direção hidráulica"],
      foto: { src: `${P}/kwid.webp`, w: 1200, h: 675, alt: "Renault Kwid Intense branco em um showroom" },
      anunciado: "maio de 2026",
      vistas: [
        {
          id: "frente",
          nome: "Frente",
          foto: { src: `${P}/kwid.webp`, w: 1200, h: 675, alt: "Kwid Intense branco visto pela frente" },
          pontos: [
            { x: 25, y: 33, titulo: "Motor e câmbio", texto: "1.0 12V Flex com câmbio manual." },
            { x: 60, y: 40, titulo: "Procedência", texto: "Com manual e chave reserva." },
            { x: 34, y: 72, titulo: "Direção hidráulica", texto: "Volante mais leve nas manobras." },
          ],
        },
        {
          id: "lateral",
          nome: "Lateral",
          foto: { src: `${P}/kwid-lateral.webp`, ...ANGULO, alt: "Kwid Intense branco visto de lado, por trás" },
          pontos: [{ x: 55, y: 77, titulo: "Quilometragem", texto: "A confirmar com a Platinum: o anúncio não informa." }],
        },
        {
          id: "traseira",
          nome: "Traseira",
          foto: { src: `${P}/kwid-traseira.webp`, ...ANGULO, alt: "Traseira do Kwid Intense branco" },
          pontos: [{ x: 52, y: 59, ...CAMERA }],
        },
        {
          id: "interior",
          nome: "Cabine",
          foto: { src: `${P}/kwid-interior.webp`, w: 760, h: 921, alt: "Volante, painel e bancos do Kwid Intense" },
          pontos: [
            { x: 22, y: 17, titulo: "Painel digital", texto: "Com computador de bordo." },
            { x: 38, y: 28, titulo: "Airbag duplo", texto: "Airbags frontais para motorista e passageiro." },
            { x: 73, y: 40, titulo: "Câmbio manual", texto: "Câmbio manual, como diz o anúncio." },
          ],
        },
      ],
    },
  ],
  numeros: [
    { valor: 1063, unidade: "cv", legenda: "Mercedes-AMG One" },
    { valor: 2.9, casas: 1, unidade: "s", legenda: "de 0 a 100 km/h no AMG One" },
    { valor: 510, unidade: "cv", legenda: "BMW M3 Touring" },
    { valor: 290, unidade: "km/h", legenda: "de máxima na M3 Touring" },
    { valor: 544, unidade: "cv", legenda: "BMW i4 M50, 100% elétrico" },
    { valor: 3.9, casas: 1, unidade: "s", legenda: "de 0 a 100 km/h no i4 M50" },
  ],
  atendente: {
    nome: "Pablo Vizcaychipi",
    papel: "Executivo comercial",
    frase: "Transformando sonhos em realidade.",
    usuario: "_vizcaychipi",
  },
  tipos: ["Sedã", "Hatch", "SUV", "Picape", "Esportivo", "Elétrico"],
  faixas: ["Até R$ 60 mil", "R$ 60 a 100 mil", "R$ 100 a 200 mil", "Acima de R$ 200 mil"],
};
