import type { Metadata } from "next";
import { SITE_URL } from "../../seo";
import SiteAuto from "../../_premium-auto/SiteAuto";
import { PLATINUM_SELECTION } from "../../_premium-auto/dados";

/** Prévia privada do site Premium para a Platinum Selection (@platinumselection). Fora do sitemap e do Google. */
const TITULO = "Prévia do site · Platinum Selection";
const DESCRICAO =
  "Uma prévia de como poderia ficar um site Premium para a Platinum Selection, curadoria automotiva em Porto Alegre, feita por Gabriel de Souza.";
const URL_PAGINA = `${SITE_URL}/demo/platinum-selection-rkih`;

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
    images: [{ url: "/modelos/platinum/logo.webp", width: 720, height: 720 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function PlatinumSelectionPage() {
  return <SiteAuto d={PLATINUM_SELECTION} />;
}
