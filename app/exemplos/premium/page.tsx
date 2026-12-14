import type { Metadata } from "next";
import { SITE_URL } from "../../seo";
import SitePremium from "./SitePremium";

const TITULO = "Volt Studio: exemplo de site Premium com animações | Souzzagabe";
const DESCRICAO =
  "Exemplo do pacote Site Premium (R$ 899): design sob medida, animações e detalhes feitos à mão, por Gabriel de Souza. Empresa fictícia.";
const URL_PAGINA = `${SITE_URL}/exemplos/premium`;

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
    images: [{ url: "/modelos/premium/hero.webp", width: 2200, height: 1467 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function PremiumPage() {
  return <SitePremium />;
}
