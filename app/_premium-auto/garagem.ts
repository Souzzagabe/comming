/**
 * Garagem em tempo real: ficha técnica, comparativo e pontos clicáveis do carro em 3D.
 * Os números vêm só de fontes oficiais (ficha do fabricante e tabela PBE Veicular do Inmetro); os itens de série
 * vêm de fonte oficial ou da imprensa, e cada linha diz de onde veio. O que não tem fonte fica como "não informado".
 */

export type Fonte = { nome: string; url: string; tipo: "Fabricante" | "Inmetro" | "Imprensa" };

export const FONTES = {
  nissan: {
    nome: "Ficha técnica Nissan Sentra MY23 (PDF da Nissan do Brasil, no site de uma concessionária)",
    url: "https://carroscomcamanzi.com.br/wp-content/uploads/2023/06/Ficha-Tecnica-Novo-Sentra-MY23.pdf",
    tipo: "Fabricante",
  },
  autopapo: {
    nome: "AutoPapo: Nissan Sentra 2023, itens de série",
    url: "https://autopapo.com.br/noticia/nissan-sentra-2023/",
    tipo: "Imprensa",
  },
  pbev2023: {
    nome: "Inmetro, PBE Veicular 2023",
    url: "https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/pbe-veicular-2023.pdf/@@download/file",
    tipo: "Inmetro",
  },
  fiatCvt: {
    nome: "Ficha técnica Stellantis: Argo Trekking 1.3 Firefly CVT (PDF)",
    url: "https://www.media.stellantis.com/uploads/br/attachment/4368/fichatecnicafiatargotrekking13fireflyflexcvt-63c81dca16c90.pdf",
    tipo: "Fabricante",
  },
  garagem360: {
    nome: "Garagem360: Fiat Argo 2024, itens de série",
    url: "https://garagem360.com.br/fiat-argo-2024/",
    tipo: "Imprensa",
  },
  pbev2024: {
    nome: "Inmetro, PBE Veicular 2024",
    url: "https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/pbe-veicular-2024-1.pdf/@@download/file",
    tipo: "Inmetro",
  },
  renault2025: {
    nome: "Catálogo Renault Kwid, abril de 2025 (PDF)",
    url: "https://cdn.group.renault.com/ren/br/renault-new-cars/editorial/2025/catalogo/abril/AF_RMA002525_Catalogo_Kwid.pdf.asset.pdf/3d3853313e.pdf",
    tipo: "Fabricante",
  },
  renault2024: {
    nome: "Catálogo Renault Kwid, janeiro de 2024 (PDF)",
    url: "https://cdn.group.renault.com/ren/br/renault-new-cars/editorial/2024/catalogos/kwid/AF_RMA000724_Catalogo_Janeiro_Kwid.pdf.asset.pdf/15f0b3332e.pdf",
    tipo: "Fabricante",
  },
  pbev2025: {
    nome: "Inmetro, PBE Veicular 2025",
    url: "https://www.gov.br/inmetro/pt-br/assuntos/regulamentacao/avaliacao-da-conformidade/programa-brasileiro-de-etiquetagem/tabelas-de-eficiencia-energetica/veiculos-automotivos-pbe-veicular/mascara-pbev-2025-mar-11.pdf/@@download/file",
    tipo: "Inmetro",
  },
} satisfies Record<string, Fonte>;

export type IdFonte = keyof typeof FONTES;

/** Grupo da ficha que acende quando um ponto do carro é escolhido */
export type Grupo = "motor" | "consumo" | "medidas" | "luzes" | "cabine";
export type IdPonto = "rodas" | "motor" | "farois" | "cabine" | "painel" | "multimidia" | "bancos";

export type Linha = { rotulo: string; valor: string; fonte: IdFonte; nota?: string; ponto?: IdPonto };
export type Bloco = { grupo: Grupo; titulo: string; linhas: Linha[] };

export type Ponto3D = {
  id: IdPonto;
  nome: string;
  texto: string;
  /** posição no carro já normalizado (4,5 de comprimento, frente para +z, pneus no chão) */
  p: [number, number, number];
  /** para onde o ponto "olha": some quando a câmera está do outro lado */
  n?: [number, number, number];
  /** câmera e alvo ao escolher o ponto por fora */
  cam?: [number, number, number];
  alvo?: [number, number, number];
  grupo: Grupo;
  dentro?: boolean;
};

export type Modelo3D = {
  arquivo: string;
  peso: string;
  capa: string;
  /** giro em y para deixar a frente em +z */
  giro: number;
  /** materiais: lataria (troca de cor), pneus (acha o chão), teto interno (escurece) */
  lataria: string;
  pneu: RegExp;
  forro?: string;
  ajustes?: [string, number, number?, number?][];
  corInicial: string;
  /** olho do motorista e do banco de trás, quando há cabine */
  olhos?: { id: string; nome: string; p: [number, number, number]; olhar: [number, number, number] }[];
  credito: { titulo: string; autor: string; url: string; licenca: "CC BY 4.0" };
  aviso: string;
};

export type Ficha = {
  id: string;
  nome: string;
  versao: string;
  blocos: Bloco[];
  pontos: Ponto3D[];
  modelo: Modelo3D | null;
  semModelo?: string;
  /** números do comparativo; null = a fonte não informa */
  cmp: {
    potencia: number;
    potenciaE: number | null;
    torque: number;
    zeroCem: number;
    cidade: number;
    estrada: number;
    portaMalas: number;
    tanque: number;
    peso: number;
    entreEixos: number;
  };
  fontesCmp: IdFonte[];
};

export const CORES = [
  { nome: "Prata", hex: "#8f9399" },
  { nome: "Grafite", hex: "#55595f" },
  { nome: "Branco", hex: "#e9eaec" },
  { nome: "Preto", hex: "#141518" },
  { nome: "Vermelho", hex: "#8e1b1f" },
] as const;

const M = "/modelos/platinum/3d";

export const FICHAS: Ficha[] = [
  {
    id: "sentra",
    nome: "Nissan Sentra",
    versao: "Advance 2.0 CVT · 2023",
    blocos: [
      {
        grupo: "motor",
        titulo: "Motor e desempenho",
        linhas: [
          { rotulo: "Motor", valor: "2.0 16V, 4 cilindros, injeção direta, só gasolina", fonte: "nissan" },
          { rotulo: "Potência", valor: "151 cv a 6.000 rpm", fonte: "nissan" },
          { rotulo: "Torque", valor: "20,0 kgfm a 4.000 rpm", fonte: "nissan" },
          { rotulo: "Câmbio", valor: "Automático CVT, 8 marchas simuladas", fonte: "nissan" },
          { rotulo: "0 a 100 km/h", valor: "9,4 s", fonte: "nissan", nota: "dado do fabricante" },
          { rotulo: "Velocidade máxima", valor: "200 km/h", fonte: "nissan" },
        ],
      },
      {
        grupo: "consumo",
        titulo: "Consumo (etiqueta Inmetro)",
        linhas: [
          { rotulo: "Cidade, gasolina", valor: "11,0 km/l", fonte: "pbev2023" },
          { rotulo: "Estrada, gasolina", valor: "13,9 km/l", fonte: "pbev2023" },
          { rotulo: "Tanque", valor: "47 litros", fonte: "nissan" },
        ],
      },
      {
        grupo: "medidas",
        titulo: "Rodas e medidas",
        linhas: [
          { rotulo: "Rodas e pneus", valor: "Liga leve 17″, pneus 215/50 R17", fonte: "nissan", ponto: "rodas" },
          { rotulo: "Comprimento", valor: "4.646 mm", fonte: "nissan" },
          { rotulo: "Largura", valor: "1.816 mm, sem retrovisores", fonte: "nissan" },
          { rotulo: "Altura", valor: "1.456 mm", fonte: "nissan" },
          { rotulo: "Entre-eixos", valor: "2.707 mm", fonte: "nissan" },
          { rotulo: "Porta-malas", valor: "466 litros", fonte: "nissan" },
          { rotulo: "Peso", valor: "1.381 kg", fonte: "nissan" },
        ],
      },
      {
        grupo: "luzes",
        titulo: "Faróis",
        linhas: [{ rotulo: "Iluminação", valor: "Faróis full-LED e faróis de neblina em LED", fonte: "autopapo", ponto: "farois" }],
      },
      {
        grupo: "cabine",
        titulo: "Cabine",
        linhas: [
          {
            rotulo: "Multimídia",
            valor: "Central flutuante com Android Auto e Apple CarPlay (com fio)",
            fonte: "autopapo",
            ponto: "multimidia",
          },
          {
            rotulo: "Bancos",
            valor: "Couro; motorista com ajuste elétrico; dianteiros aquecidos",
            fonte: "autopapo",
            ponto: "bancos",
          },
          { rotulo: "Painel", valor: "Partida sem chave (botão Start/Stop)", fonte: "autopapo", ponto: "painel" },
          { rotulo: "Ar-condicionado", valor: "Digital, de duas zonas", fonte: "autopapo", ponto: "painel" },
          { rotulo: "Segurança", valor: "6 airbags; alerta de colisão com frenagem de emergência", fonte: "autopapo" },
          { rotulo: "Câmera de ré", valor: "De série", fonte: "autopapo" },
        ],
      },
    ],
    pontos: [
      {
        id: "rodas",
        nome: "Rodas",
        texto: "Liga leve 17″ no carro anunciado. O modelo 3D, da geração anterior, usa calotas.",
        p: [0.92, 0.36, 1.38],
        n: [1, 0, 0.2],
        cam: [3.4, 0.75, 2.9],
        alvo: [0.8, 0.36, 1.3],
        grupo: "medidas",
      },
      {
        id: "motor",
        nome: "Motor",
        texto: "2.0 de 151 cv com câmbio CVT: de 0 a 100 km/h em 9,4 s, segundo a Nissan.",
        p: [0, 0.92, 1.62],
        n: [0, 1, 0.5],
        cam: [1.9, 2.7, 4.9],
        alvo: [0, 0.75, 1.4],
        grupo: "motor",
      },
      {
        id: "farois",
        nome: "Faróis",
        texto: "Full-LED, com neblina em LED, no Sentra 2023.",
        p: [0.6, 0.78, 2.04],
        n: [0.3, 0, 1],
        cam: [2.4, 1.05, 4.7],
        alvo: [0.5, 0.7, 1.9],
        grupo: "luzes",
      },
      {
        id: "cabine",
        nome: "Entrar no carro",
        texto: "Sente no banco do motorista e olhe em volta.",
        p: [0.8, 1.08, -0.2],
        n: [1, 0.3, 0],
        grupo: "cabine",
      },
      {
        id: "painel",
        nome: "Painel",
        texto: "Volante, quadro de instrumentos, partida por botão e ar digital de duas zonas.",
        p: [0.33, 0.93, 0.8],
        grupo: "cabine",
        dentro: true,
      },
      {
        id: "multimidia",
        nome: "Multimídia",
        texto: "No 2023 a central é flutuante, com Android Auto e Apple CarPlay. No modelo 3D ela é embutida.",
        p: [0, 0.88, 0.66],
        grupo: "cabine",
        dentro: true,
      },
      {
        id: "bancos",
        nome: "Bancos",
        texto: "Couro, ajuste elétrico para o motorista e aquecimento nos dianteiros.",
        p: [-0.36, 0.74, -0.08],
        grupo: "cabine",
        dentro: true,
      },
    ],
    modelo: {
      arquivo: `${M}/sentra.glb`,
      peso: "3,3 MB",
      capa: `${M}/sentra-capa.webp`,
      giro: 0,
      lataria: "sentrab17_body",
      pneu: /tire/i,
      forro: "sentrab17_int_plastic_white",
      // cromados e calotas do arquivo vêm brancos e foscos: deixa metal polido e prata
      ajustes: [
        ["sentrab17_body", 1, 0.3, 0.55],
        ["sentrab17_chrome", 0.78, 0.18],
        ["steelwheel_16a.004", 0.62, 0.35],
        ["mirror.012", 0.8, 0.08],
      ],
      corInicial: "#8f9399",
      olhos: [
        { id: "motorista", nome: "Motorista", p: [0.34, 1.11, 0.14], olhar: [0.3, 0.98, 1.4] },
        { id: "centro", nome: "Banco de trás", p: [0, 1.12, -0.75], olhar: [0, 0.92, 1.2] },
      ],
      credito: {
        titulo: "2017 Nissan Sentra",
        autor: "5spokehubcap",
        url: "https://sketchfab.com/3d-models/2017-nissan-sentra-cb0d1783b52941c28d193a3e71f8402a",
        licenca: "CC BY 4.0",
      },
      aviso:
        "O modelo 3D é o Sentra da geração anterior (2016 a 2020), o mais próximo com licença livre e cabine completa. O anunciado é o 2023: frente, rodas e multimídia mudam. A ficha ao lado é a do 2023.",
    },
    cmp: {
      potencia: 151,
      potenciaE: null,
      torque: 20,
      zeroCem: 9.4,
      cidade: 11,
      estrada: 13.9,
      portaMalas: 466,
      tanque: 47,
      peso: 1381,
      entreEixos: 2707,
    },
    fontesCmp: ["nissan", "pbev2023"],
  },
  {
    id: "argo",
    nome: "Fiat Argo",
    versao: "Trekking 1.3 CVT · 2024",
    blocos: [
      {
        grupo: "motor",
        titulo: "Motor e desempenho",
        linhas: [
          { rotulo: "Motor", valor: "1.3 Firefly 8V, 4 cilindros, flex", fonte: "fiatCvt" },
          { rotulo: "Potência", valor: "98 cv (gasolina) · 107 cv (etanol)", fonte: "fiatCvt" },
          { rotulo: "Torque", valor: "13,2 kgfm (gasolina) · 13,7 kgfm (etanol)", fonte: "fiatCvt" },
          { rotulo: "Câmbio", valor: "Automático CVT, 7 marchas simuladas", fonte: "fiatCvt" },
          {
            rotulo: "0 a 100 km/h",
            valor: "12,8 s (gasolina) · 11,8 s (etanol)",
            fonte: "fiatCvt",
            nota: "ficha da linha 2023; a da 2024 não foi publicada",
          },
          { rotulo: "Velocidade máxima", valor: "169 km/h (gasolina) · 173 km/h (etanol)", fonte: "fiatCvt" },
        ],
      },
      {
        grupo: "consumo",
        titulo: "Consumo (etiqueta Inmetro)",
        linhas: [
          { rotulo: "Cidade", valor: "12,7 km/l (gasolina) · 8,9 km/l (etanol)", fonte: "pbev2024" },
          { rotulo: "Estrada", valor: "13,9 km/l (gasolina) · 10,1 km/l (etanol)", fonte: "pbev2024" },
          { rotulo: "Tanque", valor: "47 litros", fonte: "fiatCvt" },
        ],
      },
      {
        grupo: "medidas",
        titulo: "Rodas e medidas",
        linhas: [
          {
            rotulo: "Rodas e pneus",
            valor: "Liga leve 15″, pneus de uso misto 205/60 R15",
            fonte: "garagem360",
            ponto: "rodas",
          },
          { rotulo: "Comprimento", valor: "4.031 mm", fonte: "fiatCvt" },
          { rotulo: "Largura", valor: "1.750 mm, sem retrovisores", fonte: "fiatCvt" },
          { rotulo: "Altura", valor: "1.539 mm, sem as barras de teto", fonte: "fiatCvt" },
          { rotulo: "Entre-eixos", valor: "2.521 mm", fonte: "fiatCvt" },
          { rotulo: "Porta-malas", valor: "300 litros (720 com o banco rebatido)", fonte: "fiatCvt" },
          { rotulo: "Peso", valor: "1.170 kg", fonte: "fiatCvt" },
        ],
      },
      {
        grupo: "luzes",
        titulo: "Faróis",
        linhas: [{ rotulo: "Iluminação", valor: "Faróis de neblina e LED Design nos faróis", fonte: "garagem360", ponto: "farois" }],
      },
      {
        grupo: "cabine",
        titulo: "Cabine",
        linhas: [
          {
            rotulo: "Multimídia",
            valor: "Uconnect 7″ com Android Auto e Apple CarPlay",
            fonte: "garagem360",
            ponto: "cabine",
          },
          { rotulo: "Manobra", valor: "Câmera de ré e sensor de estacionamento traseiro", fonte: "garagem360" },
          { rotulo: "Na versão CVT", valor: "Piloto automático, controle de tração e estabilidade", fonte: "garagem360" },
          { rotulo: "Segurança", valor: "Airbag duplo, ABS com EBD e monitor da pressão dos pneus", fonte: "garagem360" },
        ],
      },
    ],
    pontos: [
      {
        id: "rodas",
        nome: "Rodas",
        texto: "Na Trekking: liga leve 15″ com pneus de uso misto e suspensão elevada.",
        p: [0.98, 0.37, 1.36],
        n: [1, 0, 0.2],
        cam: [3.4, 0.8, 2.9],
        alvo: [0.85, 0.4, 1.3],
        grupo: "medidas",
      },
      {
        id: "motor",
        nome: "Motor",
        texto: "1.3 Firefly flex: 107 cv no etanol, com câmbio CVT.",
        p: [0, 0.98, 1.62],
        n: [0, 1, 0.5],
        cam: [1.9, 2.7, 4.6],
        alvo: [0, 0.8, 1.4],
        grupo: "motor",
      },
      {
        id: "farois",
        nome: "Faróis",
        texto: "LED Design nos faróis e faróis de neblina.",
        p: [0.62, 0.86, 1.98],
        n: [0.3, 0, 1],
        cam: [2.4, 1.1, 4.5],
        alvo: [0.5, 0.8, 1.85],
        grupo: "luzes",
      },
      {
        id: "cabine",
        nome: "Cabine",
        texto: "A cabine deste modelo 3D é simplificada. A de verdade está nas fotos do anúncio.",
        p: [0.82, 1.18, 0.05],
        n: [1, 0.3, 0],
        grupo: "cabine",
      },
    ],
    modelo: {
      arquivo: `${M}/argo.glb`,
      peso: "2,4 MB",
      capa: `${M}/argo-capa.webp`,
      giro: Math.PI / 2,
      lataria: "Lataria_sdr",
      pneu: /Pneu/i,
      corInicial: "#55595f",
      credito: {
        titulo: "FIAT Argo",
        autor: "wjmatos",
        url: "https://sketchfab.com/3d-models/fiat-argo-5fd176af97884d1eabdce909f9a854ed",
        licenca: "CC BY 4.0",
      },
      aviso:
        "O modelo 3D é um Argo da primeira fase (publicado em 2019), o mais próximo com licença livre. A Trekking 2024 muda para-choques e acabamento, e a cabine do modelo é simplificada: o interior real está nas fotos.",
    },
    cmp: {
      potencia: 98,
      potenciaE: 107,
      torque: 13.2,
      zeroCem: 12.8,
      cidade: 12.7,
      estrada: 13.9,
      portaMalas: 300,
      tanque: 47,
      peso: 1170,
      entreEixos: 2521,
    },
    fontesCmp: ["fiatCvt", "pbev2024"],
  },
  {
    id: "kwid",
    nome: "Renault Kwid",
    versao: "Intense 1.0 manual",
    blocos: [
      {
        grupo: "motor",
        titulo: "Motor e desempenho",
        linhas: [
          { rotulo: "Motor", valor: "1.0 SCe 12V, 3 cilindros, flex", fonte: "renault2025" },
          { rotulo: "Potência", valor: "68 cv (gasolina) · 71 cv (etanol)", fonte: "renault2025" },
          { rotulo: "Torque", valor: "9,4 kgfm (gasolina) · 10,0 kgfm (etanol)", fonte: "renault2025" },
          { rotulo: "Câmbio", valor: "Manual de 5 marchas", fonte: "renault2025" },
          { rotulo: "0 a 100 km/h", valor: "14,0 s (gasolina) · 13,5 s (etanol)", fonte: "renault2025" },
          {
            rotulo: "Velocidade máxima",
            valor: "159 km/h (gasolina) · 160 km/h (etanol)",
            fonte: "renault2024",
            nota: "catálogo de 2024; o de 2025 não informa",
          },
        ],
      },
      {
        grupo: "consumo",
        titulo: "Consumo (etiqueta Inmetro)",
        linhas: [
          { rotulo: "Cidade", valor: "14,6 km/l (gasolina) · 10,4 km/l (etanol)", fonte: "pbev2025" },
          { rotulo: "Estrada", valor: "15,5 km/l (gasolina) · 10,8 km/l (etanol)", fonte: "pbev2025" },
          { rotulo: "Tanque", valor: "38 litros", fonte: "renault2025" },
        ],
      },
      {
        grupo: "medidas",
        titulo: "Medidas",
        linhas: [
          { rotulo: "Comprimento", valor: "3.731 mm", fonte: "renault2025" },
          { rotulo: "Largura", valor: "1.579 mm, sem retrovisores", fonte: "renault2025" },
          { rotulo: "Altura", valor: "1.481 mm, sem as barras de teto", fonte: "renault2025" },
          { rotulo: "Entre-eixos", valor: "2.423 mm", fonte: "renault2025" },
          { rotulo: "Porta-malas", valor: "290 litros (até 1.100 com o banco rebatido)", fonte: "renault2025" },
          { rotulo: "Peso", valor: "820 kg", fonte: "renault2025" },
        ],
      },
      {
        grupo: "luzes",
        titulo: "Luzes",
        linhas: [{ rotulo: "Iluminação", valor: "Lanternas de LED e luzes diurnas (DRL) em LED", fonte: "renault2025" }],
      },
      {
        grupo: "cabine",
        titulo: "Cabine",
        linhas: [
          { rotulo: "Multimídia", valor: "Evolution 8″ com Android Auto e Apple CarPlay", fonte: "renault2025" },
          { rotulo: "Conforto", valor: "Ar-condicionado, direção elétrica e retrovisores elétricos", fonte: "renault2025" },
          { rotulo: "Segurança", valor: "4 airbags, controle de estabilidade e assistente de rampa", fonte: "renault2025" },
          { rotulo: "Câmera de ré", valor: "De série", fonte: "renault2025" },
        ],
      },
    ],
    pontos: [],
    modelo: null,
    semModelo:
      "Não achamos um Kwid em 3D fiel com licença livre (o único gratuito parece de brinquedo). Aqui ficam a foto real do anúncio e a ficha oficial.",
    cmp: {
      potencia: 68,
      potenciaE: 71,
      torque: 9.4,
      zeroCem: 14,
      cidade: 14.6,
      estrada: 15.5,
      portaMalas: 290,
      tanque: 38,
      peso: 820,
      entreEixos: 2423,
    },
    fontesCmp: ["renault2025", "pbev2025"],
  },
];

/** Linhas do comparativo. menor = vence o menor número; neutro = sem vencedor. Todos na gasolina, para comparar igual com igual. */
export const COMPARAR: {
  chave: keyof Ficha["cmp"];
  rotulo: string;
  unidade: string;
  casas: number;
  menor?: boolean;
  /** sem "vencedor": número que não é melhor nem pior */
  neutro?: boolean;
}[] = [
  { chave: "potencia", rotulo: "Potência na gasolina", unidade: "cv", casas: 0 },
  { chave: "torque", rotulo: "Torque na gasolina", unidade: "kgfm", casas: 1 },
  { chave: "zeroCem", rotulo: "0 a 100 km/h, gasolina", unidade: "s", casas: 1, menor: true },
  { chave: "cidade", rotulo: "Consumo na cidade, gasolina", unidade: "km/l", casas: 1 },
  { chave: "estrada", rotulo: "Consumo na estrada, gasolina", unidade: "km/l", casas: 1 },
  { chave: "portaMalas", rotulo: "Porta-malas", unidade: "l", casas: 0 },
  { chave: "entreEixos", rotulo: "Entre-eixos", unidade: "mm", casas: 0, neutro: true },
  { chave: "peso", rotulo: "Peso", unidade: "kg", casas: 0, neutro: true },
];
