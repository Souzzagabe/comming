import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteNegocio from "../../_modelo/SiteNegocio";
import { EXEMPLO_PREMIUM, EXEMPLOS } from "../../_modelo/exemplos";
import { NOME_SEGMENTO } from "../../_modelo/segmentos";
import { SITE_URL } from "../../seo";

type Props = { params: Promise<{ segmento: string }> };

export const dynamicParams = false;

/** Os 12 modelos da vitrine e o exemplo do pacote Premium (/exemplos/premium). */
const TODOS = [...EXEMPLOS, EXEMPLO_PREMIUM];

export function generateStaticParams() {
  return TODOS.map((s) => ({ segmento: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { segmento } = await params;
  const site = TODOS.find((s) => s.slug === segmento);
  if (!site) return {};
  const nomeSegmento = NOME_SEGMENTO[site.segmento].toLowerCase();
  const titulo = site.premium
    ? `${site.nome}: exemplo de site Premium com animações | Souzzagabe`
    : `${site.nome}: site de exemplo de ${nomeSegmento} | Souzzagabe`;
  const descricao = site.premium
    ? "Exemplo do pacote Site Premium (R$ 899): visual exclusivo e animações, feito por Gabriel de Souza. Empresa fictícia."
    : `Exemplo de site para ${nomeSegmento} feito por Gabriel de Souza. Empresa fictícia. Sites a partir de R$ 399 para todo o Brasil.`;
  const url = `${SITE_URL}/exemplos/${site.slug}`;
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: url },
    robots: { index: false, follow: true },
    openGraph: {
      title: titulo,
      description: descricao,
      url,
      siteName: "Souzzagabe",
      type: "website",
      locale: "pt_BR",
      images: [{ url: site.fotos.hero.src, width: site.fotos.hero.largura, height: site.fotos.hero.altura }],
    },
    twitter: { card: "summary_large_image", title: titulo, description: descricao },
  };
}

export default async function ExemploPage({ params }: Props) {
  const { segmento } = await params;
  const site = TODOS.find((s) => s.slug === segmento);
  if (!site) notFound();
  return <SiteNegocio site={site} />;
}
