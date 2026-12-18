import { Suspense } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Marquee from "./components/Marquee";
import About from "./components/About";
import Services from "./components/Services";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import PageLoader from "./components/PageLoader";
import Experience from "./components/Experience";
import CaseGsec from "./components/CaseGsec";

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
    </>
  );
}
