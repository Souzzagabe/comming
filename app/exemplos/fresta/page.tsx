import type { Metadata } from "next";
import { Familjen_Grotesk } from "next/font/google";
import { SITE_URL } from "../../seo";
import { Assinatura, Faixa } from "../../_vitrine/Faixa";
import Janela from "./Janela";
import Tipos from "./Tipos";
import "./fresta.css";

const texto = Familjen_Grotesk({ subsets: ["latin"], variable: "--fr-texto", display: "swap" });

const TITULO = "Fresta: exemplo de site com persiana que abre para loja de cortinas | Souzzagabe";
const DESCRICAO =
  "Exemplo de Site Premium para persianas e cortinas: o cliente abre a persiana, muda a hora do dia e vê a luz entrar na sala, por Gabriel de Souza. Empresa fictícia.";
const URL_PAGINA = `${SITE_URL}/exemplos/fresta`;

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
    images: [{ url: "/modelos/fresta/capa.webp", width: 1440, height: 900 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function FrestaPage() {
  return (
    <div className={`fr ${texto.variable}`}>
      <Faixa nome="Fresta" />
      <main>
        <Janela />
        <Tipos />
      </main>
      <Assinatura nome="Fresta" />
    </div>
  );
}
