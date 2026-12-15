import type { Metadata } from "next";
import { SITE_URL } from "../../seo";
import SiteTattoo from "../../_premium-tattoo/SiteTattoo";
import { EDUARDO_PEDDE } from "../../_premium-tattoo/dados";

/** Prévia privada do site Premium para o tatuador Eduardo Pedde (@gigatattoo). Fora do sitemap e do Google. */
const TITULO = "Prévia do site · Eduardo Pedde Tattoo";
const DESCRICAO = "Uma prévia de como poderia ficar um site Premium para Eduardo Pedde, tatuagem realista em Porto Alegre, feita por Gabriel de Souza.";
const URL_PAGINA = `${SITE_URL}/demo/eduardo-pedde-t7kx`;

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
    images: [{ url: "/modelos/tattoo/olho.webp", width: 1800, height: 2400 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function EduardoPeddePage() {
  return <SiteTattoo d={EDUARDO_PEDDE} />;
}
