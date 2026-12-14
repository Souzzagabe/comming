import { DM_Sans, Oswald, Playfair_Display, Space_Grotesk } from "next/font/google";

/** Fontes dos sites de negócio. Só carregam nas páginas /exemplos e /demo (e nos sites de cliente). */
export const oswald = Oswald({ subsets: ["latin"], weight: ["500", "600"], variable: "--sn-font-oswald", display: "swap" });

export const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--sn-font-playfair",
  display: "swap",
});

export const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--sn-font-grotesk",
  display: "swap",
});

export const dmSans = DM_Sans({ subsets: ["latin"], variable: "--sn-font-corpo", display: "swap" });
