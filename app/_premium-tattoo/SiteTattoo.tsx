import Image from "next/image";
import Link from "next/link";
import { Anton, Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import type { TattooDados } from "./dados";
import Acervo from "./Acervo";
import Comparador from "./Comparador";
import EfeitosTattoo from "./EfeitosTattoo";
import Orcamento from "./Orcamento";
import "./tattoo.css";

/**
 * Site Premium de tatuador de realismo: tinta, osso e um raio elétrico.
 * O topo é escuro e o visitante "acende" o trabalho com uma lanterna que segue o mouse ou o dedo.
 */
const display = Anton({ subsets: ["latin"], weight: "400", variable: "--tt-display", display: "swap" });
const serifa = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--tt-serifa",
  display: "swap",
});
const texto = Inter_Tight({ subsets: ["latin"], variable: "--tt-texto", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--tt-mono", display: "swap" });

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;
const FAIXA = ["Realismo", "Preto e cinza", "Linha fina", "Cicatrizadas", "Lapidando tua ideia"];

function Raio({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M13.5 1.5 4 13.6h6.4L9.3 22.5 20 9.8h-6.6l.1-8.3Z" />
    </svg>
  );
}

function Seta() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export default function SiteTattoo({ d }: { d: TattooDados }) {
  const zap = `https://wa.me/${d.whatsapp}?text=${encodeURIComponent(`Oi, ${d.primeiro}! Vim pelo site e quero um orçamento ⚡`)}`;

  return (
    <div className={`tt ${display.variable} ${serifa.variable} ${texto.variable} ${mono.variable}`}>
      <EfeitosTattoo />
      <span className="tt-cursor" aria-hidden="true">
        <span className="tt-caneta">
          <svg viewBox="0 -16 24 116" width="24" height="116">
            <defs>
              <linearGradient id="tt-caneta-corpo" x1="0" x2="1">
                <stop offset="0" stopColor="#fbf7ef" />
                <stop offset="0.35" stopColor="#d9d2c4" />
                <stop offset="1" stopColor="#8a8478" />
              </linearGradient>
            </defs>
            <path d="M12 -1 C12 -8 17 -11 21 -16" fill="none" stroke="#ece6da" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="8" y="-2" width="8" height="5" rx="1.5" fill="#2a2a2a" stroke="#ece6da" strokeOpacity="0.5" />
            <rect x="4.5" y="2" width="15" height="46" rx="6" fill="url(#tt-caneta-corpo)" stroke="#0a0a0a" strokeOpacity="0.5" />
            <rect x="5" y="39" width="14" height="3" fill="#d9ff3d" />
            <rect x="6" y="48" width="12" height="22" rx="2.5" fill="#151515" stroke="#ece6da" strokeOpacity="0.45" />
            <path d="M6.6 53h10.8M6.6 57h10.8M6.6 61h10.8M6.6 65h10.8" stroke="#ece6da" strokeOpacity="0.28" strokeWidth="0.8" />
            <path d="M7 70h10l-3.6 15h-2.8z" fill="#d9ff3d" fillOpacity="0.85" />
            <path d="M12 85v15" stroke="#d8d8d8" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </span>
      </span>
      <div className="tt-grao" aria-hidden="true" />

      <header className="tt-topo">
        <a href="#inicio" className="tt-marca" aria-label={`${d.nome}, início`}>
          <Raio className="tt-marca-raio" />
          <span>
            {d.nome}
            <small>@{d.usuario}</small>
          </span>
        </a>
        <nav className="tt-nav" aria-label="Seções">
          <a href="#processo">Processo</a>
          <a href="#acervo">Trabalhos</a>
          <a href="#orcamento">Orçamento</a>
        </nav>
        <a href={zap} {...externo} className="tt-btn tt-btn-raio tt-topo-btn">
          Orçamento <Raio className="tt-ico" />
        </a>
        <span className="tt-progresso" aria-hidden="true" />
      </header>

      <main>
        {/* 1. Lanterna */}
        <section id="inicio" className="tt-hero" aria-labelledby="tt-titulo">
          <div className="tt-hero-foto" aria-hidden="true">
            <Image src={d.hero.src} alt="" width={d.hero.w} height={d.hero.h} priority sizes="(min-width: 900px) 66vw, 100vw" />
            <span className="tt-hero-sombra" />
          </div>
          <div className="tt-hero-texto">
            <p className="tt-rotulo tt-entra" style={{ "--i": 0 } as React.CSSProperties}>
              <span className="tt-ponto" /> {d.nome} · Tatuagem realista · {d.cidade}
            </p>
            <h1 id="tt-titulo" className="tt-hero-titulo">
              <span className="tt-entra" style={{ "--i": 1 } as React.CSSProperties}>
                Lapidando
              </span>
              <em className="tt-entra" style={{ "--i": 2 } as React.CSSProperties}>
                tua ideia.
              </em>
            </h1>
            <p className="tt-hero-sub tt-entra" style={{ "--i": 3 } as React.CSSProperties}>
              Realismo em preto e cinza, do estudo no papel à pele cicatrizada. Cada peça é desenhada pra ti, pro teu corpo e pra
              luz que ela vai ter.
            </p>
            <div className="tt-hero-acoes tt-entra" style={{ "--i": 4 } as React.CSSProperties}>
              <a href="#orcamento" className="tt-btn tt-btn-raio">
                Montar meu orçamento <Seta />
              </a>
              <a href="#acervo" className="tt-btn tt-btn-linha">
                Ver trabalhos
              </a>
            </div>
          </div>
          <p className="tt-hero-dica" aria-hidden="true">
            <span className="tt-hero-dica-anel" /> Passa a luz pra ver o detalhe
          </p>
          <p className="tt-hero-vertical" aria-hidden="true">
            Realismo · {d.cidade}
          </p>
        </section>

        {/* 2. Faixa */}
        <div className="tt-faixa" aria-hidden="true">
          <div className="tt-faixa-trilho">
            {[0, 1].map((n) => (
              <span key={n}>
                {FAIXA.map((f) => (
                  <span key={f}>
                    {f}
                    <Raio className="tt-faixa-raio" />
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* 3. Do papel à pele */}
        <section className="tt-sec tt-papel" aria-labelledby="tt-papel-titulo">
          <div className="tt-papel-texto" data-rv>
            <p className="tt-num">01 / Antes da agulha</p>
            <h2 id="tt-papel-titulo" className="tt-titulo">
              Primeiro o lápis.
              <em>Depois a pele.</em>
            </h2>
            <p className="tt-corpo">
              Realismo não nasce na máquina: nasce no estudo. Sombra, contraste e encaixe são resolvidos no papel antes da primeira
              linha. Arrasta a barra e vê o desenho virar tatuagem.
            </p>
            <p className="tt-nota">Imagem ilustrativa. No site final entra um estudo e a peça pronta do {d.primeiro}.</p>
          </div>
          <div data-rv>
            <Comparador esboco={d.esboco} pele={d.pele} />
          </div>
        </section>

        {/* 4. Processo */}
        <section id="processo" className="tt-sec tt-processo" aria-labelledby="tt-processo-titulo">
          <div className="tt-cabeca" data-rv>
            <p className="tt-num">02 / Como funciona</p>
            <h2 id="tt-processo-titulo" className="tt-titulo">
              Quatro etapas,
              <em>nenhuma pulada.</em>
            </h2>
          </div>
          <ol className="tt-etapas">
            {d.etapas.map((e, i) => (
              <li key={e.titulo} className="tt-etapa" data-rv style={{ "--i": i } as React.CSSProperties}>
                <div className="tt-etapa-foto">
                  <Image src={e.foto.src} alt={e.foto.alt} width={e.foto.w} height={e.foto.h} sizes="(min-width: 1100px) 24vw, (min-width: 640px) 46vw, 92vw" />
                  <span className="tt-etapa-n">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3>{e.titulo}</h3>
                <p>{e.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 5. Manifesto */}
        <section className="tt-manifesto" aria-label="Manifesto">
          <Image src="/modelos/tattoo/sessao.webp" alt="" width={2000} height={1126} sizes="100vw" className="tt-manifesto-foto" aria-hidden="true" />
          <blockquote data-rv>
            <p>
              Tatuagem realista é <em>luz e sombra</em> que vão morar na tua pele <em>pra sempre.</em>
            </p>
            <footer>Por isso cada detalhe é lapidado.</footer>
          </blockquote>
        </section>

        {/* 6. Acervo */}
        <section id="acervo" className="tt-sec tt-acervo-sec" aria-labelledby="tt-acervo-titulo">
          <div className="tt-cabeca tt-cabeca-lado" data-rv>
            <div>
              <p className="tt-num">03 / Acervo</p>
              <h2 id="tt-acervo-titulo" className="tt-titulo">
                Trabalhos
                <em>na pele.</em>
              </h2>
            </div>
            <p className="tt-corpo">
              Os mesmos destaques do Instagram, num lugar só: realismo, linha fina, as cicatrizadas e os desenhos disponíveis pra
              tatuar.
            </p>
          </div>
          <div data-rv>
            <Acervo grupos={d.grupos} pecas={d.acervo} />
          </div>
          <p className="tt-nota tt-nota-centro">
            Fotos ilustrativas de banco de imagens. No site final entram os trabalhos do {d.primeiro}, direto do portfólio.
          </p>
        </section>

        {/* 7. Orçamento */}
        <section id="orcamento" className="tt-sec tt-orc-sec" aria-labelledby="tt-orc-titulo">
          <div className="tt-cabeca" data-rv>
            <p className="tt-num">04 / Orçamento</p>
            <h2 id="tt-orc-titulo" className="tt-titulo">
              Monta teu pedido.
              <em>Leva 30 segundos.</em>
            </h2>
            <p className="tt-corpo">
              Escolhe as opções, conta a ideia e o site escreve a mensagem por ti. Ela chega no WhatsApp do {d.primeiro} com tudo que
              ele precisa pra te responder.
            </p>
          </div>
          <div data-rv>
            <Orcamento primeiro={d.primeiro} whatsapp={d.whatsapp} estilos={d.estilos} locais={d.locais} />
          </div>
        </section>
      </main>

      <footer className="tt-rodape">
        <a href={zap} {...externo} className="tt-rodape-grande">
          <span>Bora tatuar?</span>
          <Raio className="tt-rodape-raio" />
        </a>
        <div className="tt-rodape-grade">
          <div>
            <p className="tt-num">Onde</p>
            <p>{d.cidade}</p>
          </div>
          <div>
            <p className="tt-num">WhatsApp</p>
            <a href={zap} {...externo}>
              {d.whatsappTexto}
            </a>
          </div>
          <div>
            <p className="tt-num">Instagram</p>
            <a href={d.instagram} {...externo}>
              @{d.usuario}
            </a>
          </div>
        </div>
        <p className="tt-assina">
          <span>{d.nome} · Tatuagem realista</span>
          <span>
            Prévia feita por{" "}
            <Link href="/sites-para-negocios">Souzzagabe</Link> · fotos ilustrativas (Unsplash)
          </span>
        </p>
      </footer>
    </div>
  );
}
