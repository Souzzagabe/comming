import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteNegocio from "../../_modelo/SiteNegocio";
import { EXEMPLOS } from "../../_modelo/exemplos";
import { NOME_SEGMENTO } from "../../_modelo/segmentos";
import { SITE_URL } from "../../seo";

type Props = { params: Promise<{ segmento: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return EXEMPLOS.map((s) => ({ segmento: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { segmento } = await params;
  const site = EXEMPLOS.find((s) => s.slug === segmento);
  if (!site) return {};
  const titulo = `${site.nome}: site de exemplo de ${NOME_SEGMENTO[site.segmento].toLowerCase()} | Souzzagabe`;
  const descricao = `Exemplo de site para ${NOME_SEGMENTO[site.segmento].toLowerCase()} feito por Gabriel de Souza. Empresa fictícia. Sites a partir de R$ 399 para todo o Brasil.`;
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
  const site = EXEMPLOS.find((s) => s.slug === segmento);
  if (!site) notFound();
  return <SiteNegocio site={site} />;
}
