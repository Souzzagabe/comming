import { Hubot_Sans, Mona_Sans } from "next/font/google";
import localFont from "next/font/local";

/** Títulos: um eixo de largura só. Estreita (75) nas manchetes, larga (125) nas etiquetas, como STUDIO e BARBER no logo. */
export const titulo = Hubot_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--mz-f-titulo", display: "swap" });
/** Texto corrido e números da tabela. */
export const texto = Mona_Sans({ subsets: ["latin"], variable: "--mz-f-texto", display: "swap" });
/**
 * Só os dígitos da Mona Sans (OFL, 6 KB, eixos de peso e largura), na frente da Hubot nos títulos:
 * a Hubot só tem zero cortado e "5,0" virava outra coisa. Sem fonte reserva, senão ela tomaria as letras.
 */
export const numeros = localFont({
  src: "./digitos-mona.woff2",
  weight: "200 900",
  variable: "--mz-f-num",
  display: "swap",
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+30-39" },
    { prop: "font-stretch", value: "75% 125%" },
  ],
});
