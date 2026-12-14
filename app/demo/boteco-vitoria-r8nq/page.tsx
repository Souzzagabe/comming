import type { Metadata } from "next";
import { SITE_URL } from "../../seo";
import SiteBar from "../../_premium-bar/SiteBar";
import { BOTECO_VITORIA } from "../../_premium-bar/dados";

/** Prévia privada do site Premium para o Boteco Vitória. Fora do sitemap e do Google. */
const TITULO = "Prévia do site · Boteco Vitória";
const DESCRICAO = "Uma prévia de como poderia ficar um site Premium para o Boteco Vitória, feita por Gabriel de Souza.";
const URL_PAGINA = `${SITE_URL}/demo/boteco-vitoria-r8nq`;

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: URL_PAGINA },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    url: URL_PAGINA,
    siteName: "Souzzagabe",
    type: "website",
    locale: "pt_BR",
    images: [{ url: "/modelos/premium-bar/hero.webp", width: 2200, height: 1467 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function BotecoVitoriaPage() {
  return <SiteBar d={BOTECO_VITORIA} />;
}
