import type { Metadata, Viewport } from "next";
import SiteMazoni from "../../_premium-mazoni/SiteMazoni";
import { enderecoDaPrevia } from "../../../lib/previas";

/** Prévia privada do site Premium para o Studio Mazoni Barber. Fora do sitemap e do Google. */
const TITULO = "Prévia do site · Studio Mazoni Barber, barbearia em Porto Alegre";
const DESCRICAO =
  "Corte, barba e sinuca no Santa Tereza, em Porto Alegre. Monte seu horário, veja o preço e o tempo na hora e marque online. Prévia feita por Gabriel de Souza.";
const URL_PAGINA = enderecoDaPrevia("studiomazoni");
const IMAGEM = { url: "/modelos/mazoni/og.jpg", width: 1200, height: 630, alt: "Studio Mazoni Barber" };

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: URL_PAGINA },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: { title: TITULO, description: DESCRICAO, url: URL_PAGINA, siteName: "Souzzagabe", type: "website", locale: "pt_BR", images: [IMAGEM] },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO, images: [IMAGEM.url] },
};

export const viewport: Viewport = { themeColor: "#0a0a0b", colorScheme: "dark" };

export default function StudioMazoniPage() {
  return <SiteMazoni />;
}
