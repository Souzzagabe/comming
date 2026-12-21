import Image from "next/image";
import Link from "next/link";
import { Archivo, Cormorant_Garamond, IBM_Plex_Mono } from "next/font/google";
import type { AutoDados, Carro } from "./dados";
import Encomenda from "./Encomenda";
import Garagem3D from "./Garagem3D";
import MovimentoAuto from "./MovimentoAuto";
import Showroom from "./Showroom";
import "./auto.css";
import "./garagem.css";

/**
 * Site Premium de curadoria automotiva: grafite, platina e um fio de ouro.
 * Gestos do ramo: o traço do teto do carro (tirado do logo) se desenha no topo, o conta-giros troca de
 * marcha conforme a rolagem, a vitrine desliza como um showroom, o hodômetro gira até a quilometragem real
 * e o pedido sai por um botão de partida.
 */
const larga = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  variable: "--ps-larga",
  display: "swap",
});
const serifa = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500"],
  style: ["italic"],
  variable: "--ps-serifa",
  display: "swap",
});
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--ps-mono", display: "swap", preload: false });

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;
const css = (v: Record<string, string | number>) => v as React.CSSProperties;

const FRASE =
  "Nos nossos anúncios a ficha vem completa: ano, motor, quilometragem, procedência, laudo cautelar, manual e chave reserva. Sem letra miúda.";

function Seta() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function IconeContato({ whatsapp }: { whatsapp: boolean }) {
  if (whatsapp) {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" />
    </svg>
  );
}

/** Hodômetro: cada dígito é uma fita de 0 a 9. Sem JavaScript ela já para no número certo. */
function Hodometro({ km }: { km: number | null }) {
  if (km === null) {
    return (
      <p className="ps-odo ps-odo-vazio">
        <span className="ps-odo-rotulo">Hodômetro</span>
        <span className="ps-odo-aviso">km a confirmar</span>
      </p>
    );
  }
  const digitos = String(km).padStart(6, "0").split("");
  return (
    <p className="ps-odo">
      <span className="ps-odo-rotulo" aria-hidden="true">
        Hodômetro
      </span>
      <span className="ps-odo-visor" aria-hidden="true">
        {digitos.map((d, i) => (
          <span key={i} className="ps-odo-col">
            <span className="ps-odo-fita" data-d={d} style={css({ "--d": Number(d) })}>
              {"0123456789".split("").map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        ))}
        <span className="ps-odo-km">km</span>
      </span>
    </p>
  );
}

/** Conta-giros: 0 a 8 mil rpm em 240°, faixa final em ouro. */
function ContaGiros() {
  const marcas = Array.from({ length: 33 }, (_, i) => i);
  return (
    <svg viewBox="0 0 400 400" className="ps-giros" aria-hidden="true">
      <defs>
        <linearGradient id="ps-aro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f5f7" />
          <stop offset="0.45" stopColor="#7d838c" />
          <stop offset="0.7" stopColor="#d9dce0" />
          <stop offset="1" stopColor="#5d636b" />
        </linearGradient>
        <radialGradient id="ps-fundo-giros" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#1d2025" />
          <stop offset="1" stopColor="#0b0c0e" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#ps-fundo-giros)" stroke="url(#ps-aro)" strokeWidth="6" />
      <circle cx="200" cy="200" r="176" fill="none" stroke="rgb(231 233 236 / 0.08)" />
      {marcas.map((i) => {
        const ang = -120 + i * 7.5;
        const grande = i % 4 === 0;
        const ouro = i >= 26;
        return (
          <line
            key={i}
            x1="200"
            y1={grande ? 34 : 40}
            x2="200"
            y2="56"
            stroke={ouro ? "#d1a654" : grande ? "#e7e9ec" : "rgb(231 233 236 / 0.45)"}
            strokeWidth={grande ? 3 : 1.4}
            transform={`rotate(${ang} 200 200)`}
          />
        );
      })}
      {Array.from({ length: 9 }, (_, n) => {
        const ang = ((-120 + n * 30) * Math.PI) / 180;
        const x = 200 + Math.sin(ang) * 120;
        const y = 200 - Math.cos(ang) * 120;
        return (
          <text key={n} x={x} y={y + 7} textAnchor="middle" className={n >= 7 ? "ps-giros-num ps-giros-ouro" : "ps-giros-num"}>
            {n}
          </text>
        );
      })}
      <text x="200" y="262" textAnchor="middle" className="ps-giros-legenda">
        × 1000 rpm
      </text>
      <g className="ps-agulha" transform="rotate(-30 200 200)">
        <path d="M197 214 L200 44 L203 214 Z" fill="#d1a654" />
        <path d="M200 44 L200 214" stroke="#fff3d6" strokeWidth="0.8" opacity="0.6" />
      </g>
      <circle cx="200" cy="200" r="16" fill="#15171a" stroke="url(#ps-aro)" strokeWidth="3" />
    </svg>
  );
}

function Cartao({ c, contato, whatsapp }: { c: Carro; contato: string; whatsapp: string | null }) {
  const href = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(
        `Olá, Platinum! Vi no site o ${c.marca} ${c.modelo} ${c.versao} ${c.ano} (${c.preco}). Ainda está disponível?`,
      )}`
    : contato;
  return (
    <article className="ps-cartao" aria-labelledby={`ps-carro-${c.id}`}>
      <div className="ps-cartao-foto">
        <Image src={c.foto.src} alt={c.foto.alt} width={c.foto.w} height={c.foto.h} sizes="(min-width: 900px) 46vw, 88vw" />
        <span className="ps-brilho" aria-hidden="true" />
        <span className="ps-cartao-ano">{c.ano}</span>
        <button type="button" className="ps-explorar" data-explorar={c.id} aria-haspopup="dialog">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12a9 4 0 1 0 18 0 9 4 0 1 0-18 0" />
            <path d="M12 8.5v7M8.5 12h7" />
          </svg>
          Explorar o carro
          <span className="ps-sr-so"> {c.modelo}: por fora, por dentro e procedência</span>
        </button>
      </div>
      <div className="ps-cartao-corpo">
        <p className="ps-cartao-marca">{c.marca}</p>
        <h3 id={`ps-carro-${c.id}`} className="ps-cartao-nome">
          {c.modelo} <em>{c.versao}</em>
        </h3>
        <ul className="ps-selos" aria-label="Destaques">
          {c.selos.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <dl className="ps-ficha">
          <div>
            <dt>Motor</dt>
            <dd>{c.motor}</dd>
          </div>
          <div>
            <dt>Câmbio</dt>
            <dd>{c.cambio}</dd>
          </div>
          <div>
            <dt>Onde</dt>
            <dd>{c.local}</dd>
          </div>
        </dl>
        <Hodometro km={c.km} />
        <ul className="ps-itens">
          {c.itens.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        <div className="ps-cartao-pe">
          <p className="ps-preco">
            <span>Anunciado por</span>
            {c.preco}
          </p>
          <a href={href} {...externo} className="ps-btn ps-btn-linha">
            Tenho interesse <Seta />
          </a>
        </div>
      </div>
    </article>
  );
}

export default function SiteAuto({ d }: { d: AutoDados }) {
  const contato = d.whatsapp
    ? `https://wa.me/${d.whatsapp}?text=${encodeURIComponent("Olá, Platinum! Vim pelo site e quero falar sobre um carro.")}`
    : d.direct;
  const rotuloContato = d.whatsapp ? "Chamar no WhatsApp" : "Chamar no Direct";
  const palavras = FRASE.split(" ");

  return (
    <div className={`ps ${larga.variable} ${serifa.variable} ${mono.variable}`}>
      <MovimentoAuto />
      <a href="#conteudo" className="ps-pular">
        Pular para o conteúdo
      </a>

      <header className="ps-topo">
        <a href="#inicio" className="ps-marca" aria-label={`${d.nome}, voltar ao início`}>
          <Image src={d.logo.src} alt="" width={44} height={44} className="ps-marca-logo" />
          <span className="ps-marca-nome">
            Platinum
            <small>Selection</small>
          </span>
        </a>
        <nav className="ps-nav" aria-label="Seções">
          <a href="#curadoria">Curadoria</a>
          <a href="#selecao">Seleção</a>
          <a href="#tempo-real">Em 3D</a>
          <a href="#encomenda">Encomendar</a>
        </nav>
        <a href={contato} {...externo} className="ps-btn ps-btn-ouro ps-topo-btn">
          Falar com a Platinum
        </a>
        <span className="ps-progresso" aria-hidden="true" />
      </header>

      <main id="conteudo">
        {/* 1. Topo: o traço do teto do carro se desenha e a medalha gira */}
        <section id="inicio" className="ps-hero" aria-labelledby="ps-titulo">
          <svg className="ps-risco" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="ps-prata" x1="0" x2="1">
                <stop offset="0" stopColor="#5f656d" stopOpacity="0" />
                <stop offset="0.25" stopColor="#c8ccd1" />
                <stop offset="0.6" stopColor="#ffffff" />
                <stop offset="1" stopColor="#8b9098" />
              </linearGradient>
              <linearGradient id="ps-ouro" x1="0" x2="1">
                <stop offset="0" stopColor="#9b742c" />
                <stop offset="0.5" stopColor="#f1d79b" />
                <stop offset="1" stopColor="#b8862f" />
              </linearGradient>
            </defs>
            <path
              className="ps-risco-prata"
              pathLength="1"
              d="M-20 318 C 170 246 360 214 520 206 C 610 160 700 104 820 98 C 900 94 965 110 1020 130"
              fill="none"
              stroke="url(#ps-prata)"
              strokeWidth="2.2"
            />
            <path
              className="ps-risco-ouro"
              pathLength="1"
              d="M560 224 C 760 176 960 156 1080 200 C 1135 220 1170 248 1190 280"
              fill="none"
              stroke="url(#ps-ouro)"
              strokeWidth="3"
            />
          </svg>
          <span className="ps-farol" aria-hidden="true" />

          <div className="ps-hero-texto">
            <p className="ps-rotulo ps-entra" style={css({ "--i": 0 })}>
              <span className="ps-ponto" /> {d.nome} ·{" "}
              <span style={{ whiteSpace: "nowrap" }}>{d.cidade}</span>
            </p>
            <h1 id="ps-titulo" className="ps-hero-titulo">
              <span className="ps-cromado">Curadoria</span>
              <em>automotiva.</em>
            </h1>
            <p className="ps-hero-sub ps-entra" style={css({ "--i": 1 })}>
              Seleção de veículos e oportunidades, com atendimento de pessoa para pessoa. A gente filtra o mercado para você só
              olhar o que vale a pena.
            </p>
            <div className="ps-hero-acoes ps-entra" style={css({ "--i": 2 })}>
              <a href="#selecao" className="ps-btn ps-btn-ouro">
                Ver a seleção <Seta />
              </a>
              <a href="#encomenda" className="ps-btn ps-btn-linha">
                Encomendar um carro
              </a>
            </div>
          </div>

          <div className="ps-medalha ps-entra" style={css({ "--i": 1 })}>
            <Image src={d.logo.src} alt={d.logo.alt} width={d.logo.w} height={d.logo.h} priority sizes="(min-width: 900px) 34vw, 70vw" />
            <span className="ps-reflexo" aria-hidden="true" />
          </div>

          <p className="ps-hero-dica" aria-hidden="true">
            <span className="ps-hero-dica-linha" /> Role para dar a partida
          </p>
        </section>

        {/* 2. Três marchas: o conta-giros sobe e troca de marcha com a rolagem */}
        <section id="curadoria" className="ps-marchas" aria-labelledby="ps-marchas-titulo">
          <div className="ps-marchas-grade">
            <div className="ps-marchas-painel">
              <ContaGiros />
              <p className="ps-marcha-visor" aria-hidden="true">
                <span>Marcha</span>
                <strong className="ps-marcha-n">1</strong>
              </p>
            </div>
            <div className="ps-marchas-texto">
              <p className="ps-num" data-rv>
                01 / O que fazemos
              </p>
              <h2 id="ps-marchas-titulo" className="ps-titulo" data-rv>
                Três marchas,
                <em>um carro certo.</em>
              </h2>
              <ol className="ps-marchas-lista">
                {d.marchas.map((m, i) => (
                  <li key={m.titulo} className="ps-marcha" data-rv>
                    <span className="ps-marcha-ord">{i + 1}ª</span>
                    <h3>{m.titulo}</h3>
                    <p>{m.texto}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 3. Vitrine: desliza de lado como um showroom */}
        <section id="selecao" className="ps-vitrine" aria-labelledby="ps-vitrine-titulo">
          <div className="ps-vitrine-cabeca">
            <div data-rv>
              <p className="ps-num">02 / Seleção atual</p>
              <h2 id="ps-vitrine-titulo" className="ps-titulo">
                Na vitrine
                <em>agora.</em>
              </h2>
            </div>
            <p className="ps-corpo" data-rv>
              Carros que já passaram pelo nosso filtro. Ficha aberta, preço na vitrine e a quilometragem que o anúncio informa.
              <span className="ps-explorar-dica"> Toque em “Explorar o carro” para girar, entrar na cabine e ver cada detalhe.</span>
            </p>
          </div>
          <div className="ps-janela">
            <div className="ps-trilho">
              {d.carros.map((c) => (
                <Cartao key={c.id} c={c} contato={d.direct} whatsapp={d.whatsapp} />
              ))}
              <aside className="ps-cartao ps-cartao-fim" aria-label="Não achou o seu?">
                <p className="ps-num">Não achou?</p>
                <p className="ps-cartao-fim-titulo">
                  A gente <em>encontra</em> para você.
                </p>
                <a href="#encomenda" className="ps-btn ps-btn-ouro">
                  Encomendar <Seta />
                </a>
              </aside>
            </div>
          </div>
          <p className="ps-nota ps-nota-vitrine">
            Exemplo com os anúncios do Instagram da Platinum ({d.carros.map((c) => `${c.modelo}, ${c.anunciado}`).join("; ")}).
            Disponibilidade e preço a confirmar. No site final, a vitrine é atualizada por vocês.
          </p>
        </section>

        {/* 3b. Garagem em tempo real: carro em 3D, ficha oficial e comparativo */}
        <Garagem3D fotos={Object.fromEntries(d.carros.map((c) => [c.id, c.foto]))} />

        {/* 4. Frase que acende palavra por palavra */}
        <section className="ps-frase-sec" aria-label="Transparência">
          <p className="ps-frase">
            {palavras.map((p, i) => (
              <span key={i} className="ps-p">
                {p}{" "}
              </span>
            ))}
          </p>
        </section>

        {/* 5. Paixão por máquinas: números do feed contam até o valor */}
        <section className="ps-numeros" aria-labelledby="ps-numeros-titulo">
          <div className="ps-numeros-cabeca" data-rv>
            <p className="ps-num">04 / Paixão por máquinas</p>
            <h2 id="ps-numeros-titulo" className="ps-titulo">
              Antes de vender carro,
              <em>a gente ama carro.</em>
            </h2>
            <p className="ps-corpo">
              No nosso Instagram também falamos de lançamentos e de máquinas que fazem história. Alguns números que já passaram
              pelo feed:
            </p>
          </div>
          <ul className="ps-fileira ps-fileira-a" aria-label="Números do feed">
            {d.numeros.map((n) => (
              <li key={n.legenda} className="ps-dado">
                <strong>
                  <span className="ps-conta" data-valor={n.valor} data-casas={n.casas ?? 0}>
                    {n.valor.toLocaleString("pt-BR", { minimumFractionDigits: n.casas ?? 0 })}
                  </span>
                  <small>{n.unidade}</small>
                </strong>
                <span>{n.legenda}</span>
              </li>
            ))}
          </ul>
          <p className="ps-fileira ps-fileira-b" aria-hidden="true">
            <span>Curadoria</span>
            <span className="ps-losango" />
            <span>Seleção</span>
            <span className="ps-losango" />
            <span>Oportunidades</span>
            <span className="ps-losango" />
            <span>Negócios</span>
            <span className="ps-losango" />
            <span>Experiências</span>
            <span className="ps-losango" />
            <span>Curadoria</span>
          </p>
        </section>

        {/* 6. Encomenda: o pedido sai por um botão de partida */}
        <section id="encomenda" className="ps-encomenda" aria-labelledby="ps-encomenda-titulo">
          <div className="ps-encomenda-cabeca" data-rv>
            <p className="ps-num">05 / Encomende o seu</p>
            <h2 id="ps-encomenda-titulo" className="ps-titulo">
              Diga o que procura.
              <em>A gente vai atrás.</em>
            </h2>
            <p className="ps-corpo">
              Escolha as opções e o site escreve o pedido por você.{" "}
              {d.whatsapp
                ? "Ele chega no nosso WhatsApp com tudo o que precisamos para responder."
                : "Ele é copiado e o nosso Direct abre: é só colar e enviar."}
            </p>
          </div>
          <div data-rv>
            <Encomenda tipos={d.tipos} faixas={d.faixas} whatsapp={d.whatsapp} direct={d.direct} />
          </div>
        </section>

        {/* 7. Quem atende */}
        <section className="ps-atende" aria-labelledby="ps-atende-titulo">
          <div className="ps-atende-foto" data-rv aria-hidden="true">
            <span className="ps-monograma">PV</span>
          </div>
          <div className="ps-atende-texto" data-rv>
            <p className="ps-num">06 / Quem atende</p>
            <h2 id="ps-atende-titulo" className="ps-titulo ps-titulo-menor">
              {d.atendente.nome}
              <em>{d.atendente.papel}</em>
            </h2>
            <blockquote className="ps-citacao">
              <p>“{d.atendente.frase}”</p>
            </blockquote>
            <p className="ps-corpo">
              Atendimento direto com quem entende do assunto: do primeiro contato ao negócio fechado, você fala sempre com a
              mesma pessoa.
            </p>
            <p className="ps-nota">Texto de exemplo. No site final entram a foto e a apresentação do Pablo.</p>
          </div>
        </section>
      </main>

      <footer className="ps-rodape">
        <a href={contato} {...externo} className="ps-rodape-grande">
          <span>Seu próximo carro</span>
          <em>começa numa conversa.</em>
        </a>
        <div className="ps-rodape-grade">
          <div>
            <p className="ps-num">Onde</p>
            <p>{d.cidade}</p>
          </div>
          <div>
            <p className="ps-num">Contato</p>
            <a href={contato} {...externo}>
              {rotuloContato}
            </a>
          </div>
          <div>
            <p className="ps-num">Instagram</p>
            <a href={d.instagram} {...externo}>
              @{d.usuario}
            </a>
          </div>
        </div>
        <p className="ps-assina">
          <span>{d.nome} · Curadoria automotiva</span>
          <span>
            Prévia feita por <Link href="/sites-para-negocios">Souzzagabe</Link> · fotos e dados do Instagram da Platinum,
            usados só nesta prévia
          </span>
        </p>
      </footer>

      <a href={contato} {...externo} className="ps-flutuante" aria-label={rotuloContato}>
        <IconeContato whatsapp={Boolean(d.whatsapp)} />
      </a>

      <Showroom carros={d.carros} whatsapp={d.whatsapp} direct={d.direct} />
    </div>
  );
}
