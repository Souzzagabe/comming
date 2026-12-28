// Fotos e videos reais do Studio Mazoni, tratados em cor, corte e nitidez. Gerado por mazoni/agentes/fotos/gera_ts.py.
// Previa fechada: rosto de cliente e da equipe so vai a publico com autorizacao.

export interface Foto {
  src: string;
  srcM?: string;
  w: number;
  h: number;
  alt: string;
  /** object-position para recortes */
  foco?: string;
}

export interface Video {
  mp4: string;
  poster: string;
  w: number;
  h: number;
  alt: string;
}

export const FOTOS: Record<string, Foto> = {
  'corte-1': {
    src: '/modelos/mazoni/fotos/corte-1.webp',
    srcM: '/modelos/mazoni/fotos/corte-1-m.webp',
    w: 1080,
    h: 1351,
    alt: 'Barbeiro de luva preta acertando o contorno da testa de um cliente com degradê baixo e barba cheia',
    foco: '45% 40%',
  },
  'corte-2': {
    src: '/modelos/mazoni/fotos/corte-2.webp',
    srcM: '/modelos/mazoni/fotos/corte-2-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Desenho raspado atrás da orelha, com curvas finas e sombreado, em cabelo escuro bem curto',
    foco: '55% 40%',
  },
  'corte-3': {
    src: '/modelos/mazoni/fotos/corte-3.webp',
    srcM: '/modelos/mazoni/fotos/corte-3-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Cabelo raspado em degradê e barba cheia com o contorno marcado na navalha, visto de perfil',
    foco: '55% 40%',
  },
  'corte-4': {
    src: '/modelos/mazoni/fotos/corte-4.webp',
    srcM: '/modelos/mazoni/fotos/corte-4-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Léo Mazoni com corte texturizado, degradê na lateral e barba cheia alinhada, sob o LED do salão',
    foco: '45% 40%',
  },
  'corte-5': {
    src: '/modelos/mazoni/fotos/corte-5.webp',
    srcM: '/modelos/mazoni/fotos/corte-5-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Cabelo curto platinado, quase branco, com textura repicada, em close visto de cima',
    foco: '50% 70%',
  },
  'corte-6': {
    src: '/modelos/mazoni/fotos/corte-6.webp',
    srcM: '/modelos/mazoni/fotos/corte-6-m.webp',
    w: 1080,
    h: 1351,
    alt: 'Corte texturizado com degradê na lateral e barba longa alinhada, cliente com a capa do Studio Mazoni',
    foco: '45% 40%',
  },
  'corte-7': {
    src: '/modelos/mazoni/fotos/corte-7.webp',
    srcM: '/modelos/mazoni/fotos/corte-7-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Cabelo penteado para trás com bastante volume e degradê médio, em close na lateral',
    foco: '50% 45%',
  },
  'corte-8': {
    src: '/modelos/mazoni/fotos/corte-8.webp',
    srcM: '/modelos/mazoni/fotos/corte-8-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Cabelo castanho com risca aparente e degradê baixo em volta da orelha, em close',
    foco: '50% 45%',
  },
  'leo': {
    src: '/modelos/mazoni/fotos/leo.webp',
    srcM: '/modelos/mazoni/fotos/leo-m.webp',
    w: 960,
    h: 1200,
    alt: 'Léo Mazoni, de barba e uniforme preto com o logo do Studio Mazoni bordado em dourado',
    foco: '50% 25%',
  },
  'deryck': {
    src: '/modelos/mazoni/fotos/deryck.webp',
    srcM: '/modelos/mazoni/fotos/deryck-m.webp',
    w: 680,
    h: 850,
    alt: 'Deryck, de camiseta preta e tatuagem no pescoço, sentado na cadeira da barbearia',
    foco: '50% 30%',
  },
  'gustavo': {
    src: '/modelos/mazoni/fotos/gustavo.webp',
    srcM: '/modelos/mazoni/fotos/gustavo-m.webp',
    w: 680,
    h: 850,
    alt: 'Gustavo sorrindo de braços cruzados, com o uniforme preto do Studio Mazoni',
    foco: '50% 25%',
  },
  'leo-rindo': {
    src: '/modelos/mazoni/fotos/leo-rindo.webp',
    srcM: '/modelos/mazoni/fotos/leo-rindo-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Léo e um cliente rindo juntos no meio do corte, com metade da cabeça já raspada',
    foco: '50% 30%',
  },
  'leo-balcao': {
    src: '/modelos/mazoni/fotos/leo-balcao.webp',
    srcM: '/modelos/mazoni/fotos/leo-balcao-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Léo de perfil, sorrindo, de luva preta, encostado na bancada de madeira',
    foco: '50% 30%',
  },
  'leo-sofa': {
    src: '/modelos/mazoni/fotos/leo-sofa.webp',
    srcM: '/modelos/mazoni/fotos/leo-sofa-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Léo sentado no sofá preto de capitonê, de uniforme, olhando o celular',
    foco: '50% 30%',
  },
  'leo-navalha': {
    src: '/modelos/mazoni/fotos/leo-navalha.webp',
    srcM: '/modelos/mazoni/fotos/leo-navalha-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Léo fazendo o contorno da barba de um cliente com a navalha',
    foco: '55% 45%',
  },
  'maquina': {
    src: '/modelos/mazoni/fotos/maquina.webp',
    srcM: '/modelos/mazoni/fotos/maquina-m.webp',
    w: 960,
    h: 466,
    alt: 'Mão de luva preta segurando a máquina de corte dourada',
    foco: '55% 50%',
  },
  'fachada': {
    src: '/modelos/mazoni/fotos/fachada.webp',
    srcM: '/modelos/mazoni/fotos/fachada-m.webp',
    w: 1080,
    h: 1197,
    alt: 'Fachada do Studio Mazoni Barber, com a placa preta e o LED em zigue-zague visto pelo vidro',
    foco: '45% 40%',
  },
  'fachada-fechada': {
    src: '/modelos/mazoni/fotos/fachada-fechada.webp',
    srcM: '/modelos/mazoni/fotos/fachada-fechada-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Placa do Studio Mazoni Barber acima da porta de enrolar preta fechada',
    foco: '45% 25%',
  },
  'espaco-1': {
    src: '/modelos/mazoni/fotos/espaco-1.webp',
    srcM: '/modelos/mazoni/fotos/espaco-1-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Salão do Studio Mazoni com teto preto, LED branco em zigue-zague, fila de cadeiras pretas e bancada de madeira',
    foco: '55% 45%',
  },
  'espaco-2': {
    src: '/modelos/mazoni/fotos/espaco-2.webp',
    srcM: '/modelos/mazoni/fotos/espaco-2-m.webp',
    w: 1080,
    h: 721,
    alt: 'Mesa de sinuca com o logo do Studio Mazoni no pano preto, sofás de capitonê e piso escuro com veios claros',
    foco: '60% 35%',
  },
  'espaco-3': {
    src: '/modelos/mazoni/fotos/espaco-3.webp',
    srcM: '/modelos/mazoni/fotos/espaco-3-m.webp',
    w: 1080,
    h: 1350,
    alt: 'Caneca de chope na quina da mesa de sinuca do Studio Mazoni',
    foco: '50% 50%',
  },
};

export const VIDEOS: Record<string, Video> = {
  'chope': {
    mp4: '/modelos/mazoni/video/chope.mp4',
    poster: '/modelos/mazoni/video/chope.webp',
    w: 720,
    h: 720,
    alt: 'Caneca de chope na quina da mesa de sinuca, com o logo do Studio Mazoni no pano preto ao fundo',
  },
};
