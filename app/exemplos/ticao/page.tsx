import type { Metadata } from "next";
import Image from "next/image";
import { Reenie_Beanie, Ultra, Zilla_Slab } from "next/font/google";
import { SITE_URL } from "../../seo";
import { Assinatura, Faixa } from "../../_vitrine/Faixa";
import Mesa from "./Mesa";
import Papel from "./Papel";
import Ponto from "./Ponto";
import "./ticao.css";

const titulo = Ultra({ subsets: ["latin"], weight: "400", variable: "--tc-titulo", display: "swap" });
const mao = Reenie_Beanie({ subsets: ["latin"], weight: "400", variable: "--tc-mao", display: "swap" });
const texto = Zilla_Slab({ subsets: ["latin"], weight: ["500", "700"], variable: "--tc-texto", display: "swap" });

const TITULO = "Tição: exemplo de site com papel que pega fogo para churrascaria | Souzzagabe";
const DESCRICAO =
  "Exemplo de Site Premium para churrascaria e parrilla: o cliente põe fogo no papel e descobre a carne na brasa, por Gabriel de Souza. Empresa fictícia.";
const URL_PAGINA = `${SITE_URL}/exemplos/ticao`;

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
    images: [{ url: "/modelos/ticao/capa.webp", width: 1440, height: 900 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

const CORTES = [
  ["Ancho", "400 g, miolo do contrafilé, bem marmoreado", "R$ 98"],
  ["Chorizo", "400 g, capa de gordura tostada", "R$ 92"],
  ["Asado de tira", "600 g, costela cortada no osso", "R$ 104"],
  ["T-bone", "700 g, para dois, dois cortes num osso só", "R$ 156"],
  ["Provoleta", "queijo na chapa com orégano", "R$ 42"],
];

export default function TicaoPage() {
  return (
    <div className={`tc ${titulo.variable} ${mao.variable} ${texto.variable}`}>
      <Faixa nome="Tição" />
      <main>
        <Papel />
        <Ponto />
        <section className="tc-cortes" aria-labelledby="tc-cortes-t">
          <figure>
            <Image src="/modelos/premium-bar/corte.webp" alt="Carne assada fatiada, rosada por dentro" fill sizes="(max-width: 860px) 100vw, 45vw" />
          </figure>
          <div>
            <h2 id="tc-cortes-t">Na brasa hoje</h2>
            <ul>
              {CORTES.map(([n, d, p]) => (
                <li key={n}>
                  <h3>{n}</h3>
                  <b>{p}</b>
                  <p>{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <Mesa />
      </main>
      <Assinatura nome="Tição" />
    </div>
  );
}
