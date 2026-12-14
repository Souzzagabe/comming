import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteNegocio from "../../_modelo/SiteNegocio";
import { DEMOS, demoPorSlug } from "../../_modelo/demos";
import { SITE_URL } from "../../seo";

/** Prévias privadas: só abre quem recebeu o link. Fora do sitemap e do Google. */
type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return DEMOS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = demoPorSlug(slug);
  if (!site) return {};
  const titulo = `Prévia do site · ${site.nome}`;
  const descricao = `Uma prévia de como poderia ficar um site para ${site.nome}, feita por Gabriel de Souza.`;
  const url = `${SITE_URL}/demo/${site.slug}`;
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: url },
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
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

export default async function DemoPage({ params }: Props) {
  const { slug } = await params;
  const site = demoPorSlug(slug);
  if (!site) notFound();
  return <SiteNegocio site={site} />;
}
