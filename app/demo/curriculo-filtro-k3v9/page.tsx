import type { Metadata } from "next";
import { SITE_URL } from "../../seo";
import PaginaCurriculo from "../../_curriculo-filtro/PaginaCurriculo";

/** Prévia privada da página de vendas do kit "Currículo que Passa no Filtro". Fora do sitemap e do Google. */
const TITULO = "Currículo que Passa no Filtro · modelos ATS + 20 prompts de IA";
const DESCRICAO =
  "3 modelos de currículo no formato que os sistemas de triagem conseguem ler, 20 prompts para adaptar a cada vaga e o bônus Kit Entrevista.";
const URL_PAGINA = `${SITE_URL}/demo/curriculo-filtro-k3v9`;

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: URL_PAGINA },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    url: URL_PAGINA,
    siteName: "Currículo que Passa no Filtro",
    type: "website",
    locale: "pt_BR",
    images: [{ url: "/modelos/curriculo/previa-modelo-2.png", width: 640, height: 905 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function CurriculoFiltroPage() {
  return <PaginaCurriculo />;
}
