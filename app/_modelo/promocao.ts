/**
 * Promoção de Natal: preços "De / Por" até 31/12/2026.
 * O "De" é o preço que passa a valer em 01/01/2027 (decisão do Gabriel em 22/12/2026),
 * então a partir de janeiro é preciso cobrar e publicar esses valores.
 */
export const PROMO_NATAL = {
  nome: "Promoção de Natal",
  /** Último instante da promoção, horário de Brasília. */
  fim: "2026-12-31T23:59:59-03:00",
  fimCurto: "31/12",
  inicioPrecoNovo: "01/01",
  desconto: "mais de 30% off",
  precos: {
    landing: { de: "R$ 600", por: "R$ 399", off: "-33%" },
    institucional: { de: "R$ 750", por: "R$ 499", off: "-33%" },
    premium: { de: "R$ 1.300", por: "R$ 899", off: "-30%" },
  },
} as const;

export type ChavePromo = keyof typeof PROMO_NATAL.precos;

export const promoAtiva = (agora = Date.now()) => agora <= new Date(PROMO_NATAL.fim).getTime();
