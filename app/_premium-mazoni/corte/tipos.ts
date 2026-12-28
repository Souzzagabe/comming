import type { CorteControle as ControleDoPalco, CorteEstado, Navalha, Peca, PecaContexto, Pente } from "../palco/tipos";

export type { CorteEstado, Navalha, Peca, PecaContexto, Pente };

/** Onde o desenho aparece na tela: centro e largura em fração da tela (0..1, y para baixo). */
export interface ZonaDesenho {
  cx: number;
  cy: number;
  largura: number;
}

/** O contrato do palco mais um extra opcional para a página. */
export interface CorteControle extends ControleDoPalco {
  /** muda o lugar do desenho para abrir espaço ao texto; null volta ao padrão */
  zona(z: ZonaDesenho | null): void;
}
