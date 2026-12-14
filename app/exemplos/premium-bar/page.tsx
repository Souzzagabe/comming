import type { Metadata } from "next";
import { SITE_URL } from "../../seo";
import SiteBar from "../../_premium-bar/SiteBar";
import { CASA_LATAO } from "../../_premium-bar/dados";

const TITULO = "Casa Latão: exemplo de site Premium para bar e restaurante | Souzzagabe";
const DESCRICAO =
  "Exemplo do pacote Site Premium (R$ 899) para bares, pubs e restaurantes: cardápio, reservas, eventos e animações discretas, por Gabriel de Souza. Empresa fictícia.";
const URL_PAGINA = `${SITE_URL}/exemplos/premium-bar`;

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: URL_PAGINA },
  robots: { index: false, follow: true },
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

export default function PremiumBarPage() {
  return <SiteBar d={CASA_LATAO} />;
}
