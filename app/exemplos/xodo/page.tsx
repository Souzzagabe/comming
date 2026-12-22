import type { Metadata } from "next";
import { Figtree, Shrikhand } from "next/font/google";
import { SITE_URL } from "../../seo";
import { Assinatura, Faixa } from "../../_vitrine/Faixa";
import Lata from "./Lata";
import Caixa from "./Caixa";
import "./xodo.css";

const titulo = Shrikhand({ subsets: ["latin"], weight: "400", variable: "--xd-titulo", display: "swap" });
const texto = Figtree({ subsets: ["latin"], variable: "--xd-texto", display: "swap" });

const TITULO = "Xodó: exemplo de site com produto em 3D para marca de bebida | Souzzagabe";
const DESCRICAO =
  "Exemplo de Site Premium para lançar produto: uma lata em 3D que gira na mão do cliente e troca de sabor ao rolar, por Gabriel de Souza. Empresa fictícia.";
const URL_PAGINA = `${SITE_URL}/exemplos/xodo`;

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
    images: [{ url: "/modelos/xodo/capa.webp", width: 1440, height: 900 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function XodoPage() {
  return (
    <div className={`xd ${titulo.variable} ${texto.variable}`}>
      <Faixa nome="Xodó" />
      <main>
        <Lata />
        <Caixa />
      </main>
      <Assinatura nome="Xodó" />
    </div>
  );
}
