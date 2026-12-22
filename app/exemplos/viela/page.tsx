import type { Metadata } from "next";
import { Bagel_Fat_One, Barlow_Condensed, Permanent_Marker } from "next/font/google";
import { SITE_URL } from "../../seo";
import { Assinatura, Faixa } from "../../_vitrine/Faixa";
import Muro from "./Muro";
import "./viela.css";

const bolha = Bagel_Fat_One({ subsets: ["latin"], weight: "400", variable: "--vl-bolha", display: "swap" });
const texto = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--vl-texto", display: "swap" });
const marcador = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--vl-marcador", display: "swap" });

const TITULO = "Viela: exemplo de site interativo com grafite para hamburgueria | Souzzagabe";
const DESCRICAO =
  "Exemplo de Site Premium para hamburgueria e marca de rua: um muro que anda de lado e que o cliente picha com spray, por Gabriel de Souza. Empresa fictícia.";
const URL_PAGINA = `${SITE_URL}/exemplos/viela`;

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
    images: [{ url: "/modelos/viela/capa.webp", width: 1440, height: 900 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function VielaPage() {
  return (
    <div className={`vl ${bolha.variable} ${texto.variable} ${marcador.variable}`}>
      <Faixa nome="Viela" />
      <Muro />
      <Assinatura nome="Viela" />
    </div>
  );
}
