/**
 * Ponte mínima entre os componentes e o módulo de movimento (carregado depois, sob demanda).
 * Com a rolagem suave ligada, pular para uma posição precisa passar por ela; sem ela
 * (movimento reduzido, JS ainda carregando), vale a rolagem nativa.
 */
type Scroller = (y: number) => void;

let scroller: Scroller | null = null;

export function setScroller(fn: Scroller | null) {
  scroller = fn;
}

export function scrollToY(y: number) {
  if (scroller) scroller(y);
  else window.scrollTo({ top: y, behavior: "instant" });
}
