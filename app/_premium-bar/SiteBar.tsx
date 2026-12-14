import Image from "next/image";
import Link from "next/link";
import { Cormorant_Garamond, Manrope, Oswald } from "next/font/google";
import { ArrowRight, ArrowUpRight, MapPin, Phone, Star } from "lucide-react";
import type { BarDados } from "./dados";
import EfeitosBar from "./EfeitosBar";
import "./bar.css";

/**
 * Site Premium de bar e restaurante: verde garrafa, latão e marfim, serifa clássica e
 * animações discretas. Serve o exemplo público e as prévias privadas de bares reais.
 */
const serifa = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--bv-serifa",
  display: "swap",
});
const texto = Manrope({ subsets: ["latin"], variable: "--bv-texto", display: "swap" });
const display = Oswald({ subsets: ["latin"], weight: ["500", "600"], variable: "--bv-display", display: "swap" });

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;
const ROMANOS = ["I", "II", "III", "IV", "V", "VI"];

function Monograma({ letras, grande }: { letras: string; grande?: boolean }) {
  return (
    <span className={`bv-mono${grande ? " bv-mono-grande" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="30" />
        <circle cx="32" cy="32" r="26.5" />
      </svg>
      <span>{letras}</span>
    </span>
  );
}

/** Logo da casa (prévias de bares reais) ou monograma (exemplo). */
function Marca({ d, grande }: { d: BarDados; grande?: boolean }) {
  if (d.logo) {
    return (
      <span className={`bv-logo${grande ? " bv-logo-grande" : ""}`} aria-hidden="true">
        <Image src={d.logo.src} alt="" width={d.logo.w} height={d.logo.h} priority={grande} />
      </span>
    );
  }
  return <Monograma letras={d.monograma} grande={grande} />;
}

/** Selo giratório do hero: logo ao centro e a frase da casa em volta. */
function Selo({ d }: { d: BarDados }) {
  if (!d.logo || !d.selo) return null;
  return (
    <div className="bv-selo bv-entra" style={{ "--i": 3 } as React.CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 200 200" className="bv-selo-anel">
        <defs>
          <path id="bv-selo-curva" d="M100 100m-84 0a84 84 0 1 1 168 0a84 84 0 1 1-168 0" />
        </defs>
        <text>
          <textPath href="#bv-selo-curva" textLength="520">
            {d.selo.toUpperCase()}
          </textPath>
        </text>
      </svg>
      <span className="bv-selo-logo">
        <Image src={d.logo.src} alt="" width={d.logo.w} height={d.logo.h} sizes="160px" />
      </span>
    </div>
  );
}

function Losango() {
  return (
    <svg className="bv-losango" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M5 0 10 5 5 10 0 5Z" />
    </svg>
  );
}

export default function SiteBar({ d }: { d: BarDados }) {
  const palavras = d.manifesto.split(" ");
  const destaques = new Set(d.manifestoDestaques);
  const mapa = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    d.tipo === "demo" ? `${d.nome}, ${d.local.endereco}` : d.local.endereco,
  )}`;
  const reservaAttrs = d.reserva.externo ? externo : {};
  const semana = JSON.stringify(d.semana);

  return (
    <div className={`bv${d.tema ? ` bv-t-${d.tema}` : ""} ${serifa.variable} ${texto.variable} ${display.variable}`}>
      <EfeitosBar />

      {/* abertura */}
      <div className="bv-intro" aria-hidden="true">
        <Marca d={d} grande />
      </div>
      <div className="bv-progresso" aria-hidden="true" />

      <div className="bv-faixa-topo" role="note">
        <span>{d.faixaTopo.texto}</span>
        <a href={d.faixaTopo.href} {...externo}>
          {d.faixaTopo.botao}
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      </div>

      <header className="bv-topo">
        <div className="bv-wrap bv-topo-linha">
          <a href="#inicio" className={`bv-marca${d.logo ? " bv-marca-logo" : ""}`} aria-label={`${d.nome}, início`}>
            <Marca d={d} />
            {!d.logo && <span>{d.nome}</span>}
          </a>
          <nav aria-label="Seções" className="bv-nav">
            <a href="#casa">A casa</a>
            <a href="#cardapio">Cardápio</a>
            <a href="#eventos">Eventos</a>
            <a href="#visite">Visite</a>
          </nav>
          <a href={d.reserva.href} {...reservaAttrs} className="bv-botao bv-botao-linha bv-botao-pequeno">
            {d.reserva.rotulo}
          </a>
        </div>
      </header>

      <main id="inicio">
        {/* hero */}
        <section className="bv-hero" aria-labelledby="bv-titulo">
          <div className="bv-hero-foto">
            <Image src="/modelos/premium-bar/hero.webp" alt="" width={2200} height={1467} priority sizes="100vw" />
          </div>
          <div className="bv-hero-veu" aria-hidden="true" />
          <div className="bv-wrap bv-hero-conteudo">
            <p className="bv-sobre bv-entra" style={{ "--i": 0 } as React.CSSProperties}>
              <span className="bv-fio" aria-hidden="true" />
              {d.hero.sobre}
            </p>
            <h1 id="bv-titulo" className="bv-h1">
              {d.hero.linhas.map((l, i) => (
                <span key={l} className="bv-linha" style={{ "--i": i } as React.CSSProperties}>
                  <span>{l}</span>
                </span>
              ))}
              <span className="bv-linha" style={{ "--i": d.hero.linhas.length } as React.CSSProperties}>
                <em>{d.hero.destaque}</em>
              </span>
            </h1>
            <p className="bv-hero-sub bv-entra" style={{ "--i": 4 } as React.CSSProperties}>
              {d.hero.sub}
            </p>
            <div className="bv-hero-acoes bv-entra" style={{ "--i": 5 } as React.CSSProperties}>
              <a href={d.reserva.href} {...reservaAttrs} className="bv-botao bv-botao-ouro">
                {d.reserva.rotulo}
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <a href="#cardapio" className="bv-link-seta">
                Ver o cardápio <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
            <Selo d={d} />
          </div>
          <div className="bv-wrap bv-hero-rodape bv-entra" style={{ "--i": 6 } as React.CSSProperties}>
            <p className="bv-hero-nota">
              <span className="bv-estrelas" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={13} fill="currentColor" strokeWidth={0} />
                ))}
              </span>
              <strong>{d.nota.valor}</strong> {d.nota.fonte} · {d.nota.total} avaliações
            </p>
            <p className="bv-hoje" data-hoje={semana}>
              <span className="bv-hoje-ponto" aria-hidden="true" />
              <span data-hoje-texto>
                {d.horariosTexto[0].dia}, {d.horariosTexto[0].hora}
              </span>
            </p>
          </div>
        </section>

        {/* faixa */}
        <div className="bv-faixa" aria-hidden="true">
          <div className="bv-faixa-trilho">
            {[0, 1].map((c) => (
              <div key={c} className="bv-faixa-grupo">
                {d.faixa.map((t) => (
                  <span key={t}>
                    {t}
                    <Losango />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* números */}
        <section className="bv-numeros" aria-label={`${d.nome} em números`}>
          <div className="bv-wrap bv-numeros-grade">
            {d.numeros.map((n, i) => (
              <div key={n.rotulo} className="bv-numero" data-rv style={{ "--d": i } as React.CSSProperties}>
                <strong>
                  <span data-conta={n.alvo} data-casas={n.casas} data-milhar={n.milhar ? "" : undefined}>
                    {n.valor}
                  </span>
                  {n.sufixo}
                </strong>
                <span>{n.rotulo}</span>
              </div>
            ))}
          </div>
        </section>

        {/* manifesto */}
        <section className="bv-manifesto" aria-label="Sobre a casa">
          <div className="bv-wrap bv-estreito">
            <Losango />
            <p className="bv-manifesto-texto" data-manifesto style={{ "--n": palavras.length } as React.CSSProperties}>
              {palavras.map((p, i) => (
                <span key={i} className={destaques.has(p) ? "bv-mp bv-mp-ouro" : "bv-mp"} style={{ "--i": i } as React.CSSProperties}>
                  {p}{" "}
                </span>
              ))}
            </p>
          </div>
        </section>

        {/* a casa */}
        <section id="casa" className="bv-casa" aria-labelledby="bv-casa-titulo">
          <div className="bv-wrap">
            <div className="bv-cabeca">
              <p className="bv-rotulo">A casa</p>
              <h2 id="bv-casa-titulo" className="bv-h2" data-rv>
                Quatro motivos para <em>ficar mais um pouco.</em>
              </h2>
            </div>
            <div className="bv-casa-lista">
              {d.casa.map((c, i) => (
                <article key={c.titulo} className={`bv-casa-item${i % 2 ? " bv-casa-inverso" : ""}`}>
                  <figure className="bv-casa-foto" data-rv="corte">
                    <Image src={c.foto.src} alt={c.foto.alt} width={c.foto.w} height={c.foto.h} sizes="(min-width: 900px) 50vw, 100vw" />
                  </figure>
                  <div className="bv-casa-texto" data-rv>
                    <span className="bv-romano">{ROMANOS[i]}</span>
                    <h3>{c.titulo}</h3>
                    <p>{c.texto}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* cardápio */}
        <section id="cardapio" className="bv-cardapio" aria-labelledby="bv-card-titulo">
          <div className="bv-wrap">
            <div className="bv-cabeca bv-cabeca-centro">
              <p className="bv-rotulo">Cardápio</p>
              <h2 id="bv-card-titulo" className="bv-h2" data-rv>
                Da cozinha <em>ao balcão.</em>
              </h2>
            </div>
            <div className="bv-abas">
              {d.cardapio.map((a, i) => (
                <input
                  key={a.aba}
                  type="radio"
                  name="bv-aba"
                  id={`bv-aba-${i}`}
                  className="bv-aba-radio"
                  defaultChecked={i === 0}
                />
              ))}
              <div className="bv-abas-botoes" role="presentation">
                {d.cardapio.map((a, i) => (
                  <label key={a.aba} htmlFor={`bv-aba-${i}`} className={`bv-aba bv-aba-${i}`}>
                    {a.aba}
                  </label>
                ))}
              </div>
              {d.cardapio.map((a, i) => (
                <ul key={a.aba} className={`bv-menu bv-menu-${i}`} aria-label={a.aba}>
                  {a.itens.map((it) => (
                    <li key={it.nome}>
                      <div className="bv-menu-linha">
                        <h3>{it.nome}</h3>
                        <span className="bv-menu-pontos" aria-hidden="true" />
                        {it.tag && <span className="bv-tag">{it.tag}</span>}
                      </div>
                      <p>{it.texto}</p>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
            <p className="bv-nota-pequena">{d.cardapioNota}</p>
          </div>
        </section>

        {/* eventos */}
        <section id="eventos" className="bv-noite" aria-labelledby="bv-noite-titulo">
          <div className="bv-noite-foto">
            <Image src={d.noite.foto.src} alt={d.noite.foto.alt} width={d.noite.foto.w} height={d.noite.foto.h} sizes="100vw" />
          </div>
          <div className="bv-noite-veu" aria-hidden="true" />
          <div className="bv-wrap bv-noite-conteudo">
            <p className="bv-rotulo">{d.noite.rotulo}</p>
            <h2 id="bv-noite-titulo" className="bv-h2" data-rv>
              {d.noite.titulo} <em>{d.noite.destaque}</em>
            </h2>
            {d.agenda && (
              <ul className="bv-agenda" data-rv aria-label="Programação da semana">
                {d.agenda.map((a) => (
                  <li key={a.dia}>
                    <span>{a.dia}</span>
                    {a.texto}
                  </li>
                ))}
              </ul>
            )}
            <p className="bv-noite-texto" data-rv>
              {d.noite.texto}
            </p>
            <a href={d.reserva.href} {...reservaAttrs} className="bv-botao bv-botao-ouro" data-rv>
              {d.tipo === "demo" ? "Ligar e reservar" : "Falar sobre o meu evento"}
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* galeria e comodidades */}
        <section className="bv-galeria" aria-labelledby="bv-gal-titulo">
          <div className="bv-wrap">
            <div className="bv-cabeca bv-cabeca-linha">
              <div>
                <p className="bv-rotulo">O espaço</p>
                <h2 id="bv-gal-titulo" className="bv-h2" data-rv>
                  Feito para <em>reunir.</em>
                </h2>
              </div>
              <ul className="bv-comodidades" data-rv>
                {d.comodidades.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <div className="bv-galeria-grade">
              {d.galeria.map((g) => (
                <figure key={g.src} className={`bv-foto ${g.classe}`} data-rv="corte">
                  <Image src={g.src} alt={g.alt} width={g.w} height={g.h} sizes="(min-width: 900px) 40vw, 100vw" />
                </figure>
              ))}
            </div>
            <p className="bv-nota-pequena">{d.creditoFotos}</p>
          </div>
        </section>

        {/* avaliações */}
        <section className="bv-avaliacoes" aria-labelledby="bv-ava-titulo">
          <div className="bv-wrap">
            <div className="bv-ava-topo">
              <p className="bv-ava-nota" data-rv>
                <strong>{d.nota.valor}</strong>
                <span>
                  <span className="bv-estrelas" aria-label="Nota em estrelas">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star key={i} size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                    ))}
                  </span>
                  {d.nota.total} avaliações {d.nota.fonte}
                </span>
              </p>
              <h2 id="bv-ava-titulo" className="bv-h2" data-rv>
                Quem vem, <em>volta.</em>
              </h2>
            </div>
            <ul className="bv-ava-lista">
              {d.avaliacoes.itens.map((a, i) => (
                <li key={a.texto} data-rv data-luz style={{ "--d": i } as React.CSSProperties}>
                  <span className="bv-aspas" aria-hidden="true">
                    “
                  </span>
                  <blockquote>{a.texto}</blockquote>
                  {a.autor && <p>{a.autor}</p>}
                </li>
              ))}
            </ul>
            <p className="bv-nota-pequena">{d.avaliacoes.rotulo}</p>
          </div>
        </section>

        {/* visite */}
        <section id="visite" className="bv-final" aria-labelledby="bv-fim-titulo">
          <div className="bv-wrap bv-final-grade">
            <div>
              <p className="bv-rotulo">Visite</p>
              <h2 id="bv-fim-titulo" className="bv-final-titulo" data-rv>
                Sua mesa <em>está esperando.</em>
              </h2>
              <div className="bv-final-acoes" data-rv>
                <a href={d.reserva.href} {...reservaAttrs} className="bv-botao bv-botao-ouro">
                  {d.reserva.rotulo}
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
                <a href={mapa} {...externo} className="bv-botao bv-botao-linha">
                  <MapPin size={16} aria-hidden="true" /> Como chegar
                </a>
              </div>
            </div>
            <dl className="bv-info" data-rv>
              <div>
                <dt>Endereço</dt>
                <dd>
                  {d.local.endereco}
                  {d.local.referencia && <small>{d.local.referencia}</small>}
                </dd>
              </div>
              <div>
                <dt>Horários</dt>
                <dd>
                  <table className="bv-horarios">
                    <tbody>
                      {d.horariosTexto.map((h) => (
                        <tr key={h.dia}>
                          <th scope="row">{h.dia}</th>
                          <td>{h.hora}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </dd>
              </div>
              {d.telefone && (
                <div>
                  <dt>Telefone</dt>
                  <dd>
                    <a href={d.telefone.href} className="bv-link">
                      <Phone size={15} aria-hidden="true" /> {d.telefone.texto}
                    </a>
                    {d.telefone2 && (
                      <a href={d.telefone2.href} className="bv-link">
                        <Phone size={15} aria-hidden="true" /> {d.telefone2.texto}
                      </a>
                    )}
                  </dd>
                </div>
              )}
              {d.instagram && (
                <div>
                  <dt>Instagram</dt>
                  <dd>
                    <a href={d.instagram.href} {...externo} className="bv-link">
                      {d.instagram.usuario} <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </section>
      </main>

      <footer className="bv-rodape">
        <div className="bv-wrap">
          <p className="bv-rodape-gigante" aria-hidden="true">
            {d.assinatura}
          </p>
          <div className="bv-rodape-linha">
            <span className={`bv-marca${d.logo ? " bv-marca-logo" : ""}`}>
              <Marca d={d} />
              <span>{d.nome}</span>
            </span>
            <span>{d.tipo === "demo" ? "Prévia de site · fotos e textos ilustrativos" : "© 2026 · empresa fictícia"}</span>
            <Link href="/sites-para-negocios" className="bv-link">
              {d.tipo === "demo" ? "Prévia criada por Souzzagabe" : "Site feito por Souzzagabe"} <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
