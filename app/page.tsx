import { Suspense } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import About from "./components/About";
import Services from "./components/Services";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import PageLoader from "./components/PageLoader";
import Experience from "./components/Experience";
import CaseGsec from "./components/CaseGsec";
import SitesNegocios, { type VitrineCard } from "./components/SitesNegocios";
import { EXEMPLOS } from "./_modelo/exemplos";
import { INTERATIVOS } from "./_vitrine/exemplos";
import MotionBoot from "./components/motion/MotionBoot";
import PedrasBoot from "./components/pedras/PedrasBoot";

/*
 * Vitrine da home: os interativos e 1 exemplo, 6 cartões no total (o leque foi desenhado para 6). Os dados saem daqui (componente de servidor) para o
 * objeto completo dos exemplos não ir para o JavaScript do navegador. As miniaturas
 * (vitrine.webp, 480x600) saem do hero.webp ou da própria página de cada exemplo.
 */
const VITRINE_SLUGS = ["barbearia"] as const;
const VITRINE: VitrineCard[] = [
  ...INTERATIVOS.map((e) => ({
    href: `/exemplos/${e.slug}`,
    nome: e.nome,
    segmento: e.segmento,
    thumb: `/modelos/${e.slug}/vitrine.webp`,
    premium: true,
  })),
  ...VITRINE_SLUGS.flatMap((slug) => {
    const site = EXEMPLOS.find((e) => e.slug === slug);
    return site
      ? [
          {
            href: `/exemplos/${slug}`,
            nome: site.nome,
            segmento: slug,
            thumb: `/modelos/${slug}/vitrine.webp`,
          },
        ]
      : [];
  }),
];
/** Mesmo total mostrado na vitrine da página de vendas (os exemplos + a Casa Latão + os interativos). */
const TOTAL_EXEMPLOS = EXEMPLOS.length + 1 + INTERATIVOS.length;

/*
 * Cada seção abaixo da dobra fica no seu próprio <Suspense>: o HTML vem pronto do servidor
 * do mesmo jeito, mas o React "liga" (hidrata) uma seção por vez e devolve o controle ao
 * navegador entre elas, em vez de travar a página numa tarefa longa só. Não cria elemento no DOM.
 */
export default function Home() {
  return (
    <>
      <PageLoader />
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <div className="scroll-progress" aria-hidden="true" />
      <Header />

      <main id="conteudo" className="relative z-10">
        <Hero />
        <Suspense>
          <About />
        </Suspense>
        <Suspense>
          <SitesNegocios cards={VITRINE} total={TOTAL_EXEMPLOS} />
        </Suspense>
        <Suspense>
          <Experience />
        </Suspense>
        <Suspense>
          <CaseGsec />
        </Suspense>
        <Suspense>
          <Services />
        </Suspense>
        <Suspense>
          <Contact />
        </Suspense>
      </main>

      <Suspense>
        <Footer />
      </Suspense>

      {/* Movimentos de rolagem (GSAP + Lenis): baixados só depois da abertura, sem movimento reduzido */}
      <MotionBoot />
      {/* Pedras 3D (three.js): também só depois da abertura; sem elas ficam as fotos paradas */}
      <PedrasBoot />
    </>
  );
}
