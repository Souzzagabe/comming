import type { Metadata } from "next";
import { Mona_Sans } from "next/font/google";
import { preload } from "react-dom";
import { SITE_URL } from "../../seo";
import { Assinatura, Faixa } from "../../_vitrine/Faixa";
import Colecao from "./Colecao";
import Fim from "./Fim";
import { INICIAL, itensDe } from "./dados";
import { foto } from "./fotos";
import Provador from "./Provador";
import "./aprumo.css";

const texto = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--ap-texto", display: "swap" });

const TITULO = "Aprumo: exemplo de site com provador de roupas para loja | Souzzagabe";
const DESCRICAO =
  "Exemplo de Site Premium para loja de roupas: o cliente arrasta a peça da arara até a pessoa, troca a cor, vê de perto e manda o look no WhatsApp, por Gabriel de Souza. Empresa fictícia.";
const URL_PAGINA = `${SITE_URL}/exemplos/aprumo`;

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
    images: [{ url: "/modelos/aprumo/capa.webp", width: 1440, height: 900 }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

export default function AprumoPage() {
  // a pessoa é a primeira coisa que se vê: as fotos dela entram antes do resto
  preload(foto("dora"), { as: "image", fetchPriority: "high" });
  itensDe(INICIAL).forEach((i) => preload(foto("dora", i), { as: "image" }));
  return (
    <div className={`ap ${texto.variable}`}>
      <Faixa nome="Aprumo" />
      <main>
        <Provador />
        <Colecao />
        <section className="ap-loja" aria-labelledby="ap-loja-t">
          <h2 id="ap-loja-t">Roupa boa cai reta, como o fio de prumo</h2>
          <dl>
            <div>
              <dt>Prove na loja também</dt>
              <dd>Rua de Exemplo, 214. O look que você montou aqui já fica separado no cabide.</dd>
            </div>
            <div>
              <dt>Horário</dt>
              <dd>Segunda a sexta, das 10h às 19h. Sábado, das 10h às 16h.</dd>
            </div>
            <div>
              <dt>Barra e ajuste</dt>
              <dd>Marcamos no corpo e entregamos pronto na mesma semana.</dd>
            </div>
            <div>
              <dt>Trocas</dt>
              <dd>Não serviu? Traga com a etiqueta e escolha outra peça ou outro tamanho.</dd>
            </div>
          </dl>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ap-dupla" src="/modelos/aprumo/dupla.webp" alt="" width={711} height={1200} loading="lazy" decoding="async" />
        </section>
        <Fim />
      </main>
      <Assinatura nome="Aprumo" />
    </div>
  );
}
