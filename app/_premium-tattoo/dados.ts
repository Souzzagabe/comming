export type Foto = { src: string; w: number; h: number; alt: string };
export type Peca = Foto & { grupo: string; legenda: string };

export type TattooDados = {
  nome: string;
  primeiro: string;
  usuario: string;
  instagram: string;
  /** número só com dígitos, com DDI e DDD */
  whatsapp: string;
  whatsappTexto: string;
  cidade: string;
  hero: Foto;
  esboco: Foto;
  pele: Foto;
  etapas: { titulo: string; texto: string; foto: Foto }[];
  grupos: string[];
  acervo: Peca[];
  estilos: string[];
  locais: string[];
};

const T = "/modelos/tattoo";

/** Prévia privada para Eduardo Pedde (@gigatattoo). Dados públicos do Instagram; fotos ilustrativas do Unsplash. */
export const EDUARDO_PEDDE: TattooDados = {
  nome: "Eduardo Pedde",
  primeiro: "Eduardo",
  usuario: "gigatattoo",
  instagram: "https://www.instagram.com/gigatattoo/",
  whatsapp: "5551989518370",
  whatsappTexto: "(51) 98951-8370",
  cidade: "Porto Alegre · RS",
  hero: { src: `${T}/olho.webp`, w: 1800, h: 2400, alt: "Tatuagem realista de um olho em preto e cinza" },
  esboco: { src: `${T}/olho-esboco.webp`, w: 1800, h: 2400, alt: "Esboço a lápis do olho antes de virar tatuagem" },
  pele: { src: `${T}/olho.webp`, w: 1800, h: 2400, alt: "O mesmo olho já tatuado na pele" },
  etapas: [
    {
      titulo: "Tua ideia",
      texto: "Manda a referência, a história por trás e o lugar do corpo. Pode ser uma foto, um rabisco ou só uma frase.",
      foto: { src: `${T}/desenho.webp`, w: 1600, h: 1068, alt: "Tatuador desenhando um estudo em papel" },
    },
    {
      titulo: "O estudo",
      texto: "A ideia vira desenho pensado pro teu corpo: tamanho, encaixe, contraste e onde bate a luz.",
      foto: { src: `${T}/estencil.webp`, w: 1200, h: 1600, alt: "Decalque do desenho aplicado no braço" },
    },
    {
      titulo: "A sessão",
      texto: "Realismo pede tempo e mão firme. Peças grandes podem ser divididas em mais de uma sessão.",
      foto: { src: `${T}/maquina.webp`, w: 1200, h: 1600, alt: "Máquina de tatuagem em ação, em luz baixa" },
    },
    {
      titulo: "Cicatrizada",
      texto: "É depois de cicatrizar que o realismo mostra se foi bem feito. Por isso as cicatrizadas também vão pro portfólio.",
      foto: { src: `${T}/rosto.webp`, w: 1200, h: 1600, alt: "Tatuagem de retrato feminino em preto e cinza" },
    },
  ],
  grupos: ["Tudo", "Realismo", "Linha fina", "Cicatrizadas", "Disponíveis"],
  acervo: [
    { src: `${T}/olho.webp`, w: 1800, h: 2400, alt: "Olho realista no antebraço", grupo: "Realismo", legenda: "Olho · antebraço" },
    { src: `${T}/leao.webp`, w: 1200, h: 1800, alt: "Leão realista no antebraço", grupo: "Realismo", legenda: "Leão · antebraço" },
    { src: `${T}/david.webp`, w: 1400, h: 933, alt: "Rosto de estátua clássica tatuado na mão", grupo: "Realismo", legenda: "Estátua · mão" },
    { src: `${T}/anjo.webp`, w: 1200, h: 1799, alt: "Anjo ajoelhado tatuado nas costas", grupo: "Cicatrizadas", legenda: "Anjo · costas" },
    { src: `${T}/escrita.webp`, w: 1200, h: 1199, alt: "Frase em letra cursiva fina no braço", grupo: "Linha fina", legenda: "Escrita · braço" },
    { src: `${T}/olhos.webp`, w: 1200, h: 1600, alt: "Vários olhos tatuados ao longo do braço", grupo: "Realismo", legenda: "Olhos · manga" },
    { src: `${T}/floral.webp`, w: 1200, h: 1500, alt: "Tatuagens finas nos dedos e na nuca", grupo: "Linha fina", legenda: "Fineline · mãos e nuca" },
    { src: `${T}/costas.webp`, w: 1600, h: 1052, alt: "Costas e braço fechados com tatuagens", grupo: "Cicatrizadas", legenda: "Fechamento · costas" },
    { src: `${T}/caveira.webp`, w: 1400, h: 1050, alt: "Estudo de caveira desenhado a lápis", grupo: "Disponíveis", legenda: "Caveira · desenho livre" },
    { src: `${T}/rosto.webp`, w: 1200, h: 1600, alt: "Retrato feminino em preto e cinza", grupo: "Realismo", legenda: "Retrato · antebraço" },
  ],
  estilos: ["Realismo", "Linha fina", "Ainda não sei"],
  locais: ["Antebraço", "Braço", "Mão", "Perna", "Costas", "Peito", "Costela", "Outro"],
};
