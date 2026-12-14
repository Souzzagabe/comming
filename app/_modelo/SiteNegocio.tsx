import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowRight,
  Briefcase,
  CakeSlice,
  Calculator,
  CalendarCheck,
  Car,
  ChefHat,
  Clock,
  Coffee,
  Dumbbell,
  ExternalLink,
  Heart,
  HeartPulse,
  House,
  Instagram,
  KeyRound,
  Leaf,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Scale,
  Scissors,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  TrendingUp,
  UtensilsCrossed,
  Wrench,
  Zap,
} from "lucide-react";
import EfeitosPremium from "./EfeitosPremium";
import { dmSans, grotesk, oswald, playfair } from "./fontes";
import { TEMAS, TEXTOS } from "./segmentos";
import { WHATSAPP_GABRIEL } from "./exemplos";
import type { IconeId, SiteNegocio as Site } from "./tipos";
import "./modelo.css";

const ICONES: Record<IconeId, typeof Star> = {
  calendario: CalendarCheck,
  estrela: Star,
  tesoura: Scissors,
  mapa: MapPin,
  folha: Leaf,
  escudo: ShieldCheck,
  coracao: Heart,
  relogio: Clock,
  brilho: Sparkles,
  talheres: UtensilsCrossed,
  chef: ChefHat,
  cafe: Coffee,
  bolo: CakeSlice,
  pata: PawPrint,
  sorriso: Smile,
  saude: HeartPulse,
  haltere: Dumbbell,
  raio: Zap,
  balanca: Scale,
  pasta: Briefcase,
  chave: Wrench,
  carro: Car,
  casa: House,
  chaves: KeyRound,
  calculadora: Calculator,
  grafico: TrendingUp,
};

const FONTES = { oswald, playfair, grotesk };

const wa = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

function Estrelas({ tamanho = 16 }: { tamanho?: number }) {
  return (
    <span className="sn-estrelas" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={tamanho} fill="currentColor" strokeWidth={0} />
      ))}
    </span>
  );
}

/** Faixa no topo: deixa claro que é exemplo ou prévia e leva ao Gabriel. */
function Faixa({ site }: { site: Site }) {
  if (site.tipo === "cliente") return null;
  const exemplo = site.tipo === "exemplo";
  const premium = exemplo && site.premium;
  const texto = premium
    ? `Olá, Gabriel! Vi o site Premium de exemplo "${site.nome}" e quero um site Premium (R$ 899) para o meu negócio.`
    : exemplo
      ? `Olá, Gabriel! Vi o site de exemplo "${site.nome}" e quero um site assim para o meu negócio.`
      : `Olá, Gabriel! Vi a prévia do site para ${site.nome} e quero saber mais.`;
  return (
    <div className="sn-faixa" role="note">
      <div className="sn-wrap">
        <span>
          {exemplo ? (
            <>
              <strong>{premium ? "Site Premium de exemplo" : "Site de exemplo"}</strong> · empresa fictícia, criado
              por Gabriel de Souza.
            </>
          ) : (
            <>
              <strong>Prévia de site para {site.nome}</strong> · feita por Gabriel de Souza. Fotos e textos são
              ilustrativos.
            </>
          )}
        </span>
        <a href={wa(WHATSAPP_GABRIEL, texto)} target="_blank" rel="noopener noreferrer">
          {premium ? "Quero um Premium · R$ 899" : exemplo ? "Quero um assim · a partir de R$ 399" : "Quero este site"}
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

/** Premium: cada palavra do título sobe de dentro de uma máscara; a última ganha um degradê com brilho. */
function TituloAnimado({ texto }: { texto: string }) {
  const palavras = texto.split(" ");
  return (
    <h1>
      {palavras.map((p, i) => (
        <span key={i}>
          <span className="snp-mascara">
            <span
              className={`snp-palavra ${i === palavras.length - 1 ? "snp-ultima" : ""}`}
              style={{ "--w": i } as CSSProperties}
            >
              {p}
            </span>
          </span>
          {i < palavras.length - 1 ? " " : null}
        </span>
      ))}
    </h1>
  );
}

/** Premium: faixa inclinada que passa com os serviços (decorativa, o conteúdo está na página). */
function FaixaAnimada({ itens }: { itens: string[] }) {
  const grupo = (copia: boolean) => (
    <div className="snp-faixa-grupo" aria-hidden={copia || undefined}>
      {itens.map((t) => (
        <span key={t} className="snp-faixa-item">
          {t}
          <span className="snp-faixa-ponto" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="snp-faixa" aria-hidden="true">
      <div className="snp-faixa-trilho">
        {grupo(false)}
        {grupo(true)}
      </div>
    </div>
  );
}

export default function SiteNegocio({ site }: { site: Site }) {
  const tema = { ...TEMAS[site.segmento], ...site.tema };
  const premium = Boolean(site.premium);
  const ima = premium ? " snp-ima" : "";
  const textos = TEXTOS[site.segmento];
  const fonteTitulo = FONTES[tema.fonteTitulo];
  const estilo = {
    "--sn-fundo": tema.fundo,
    "--sn-superficie": tema.superficie,
    "--sn-texto": tema.texto,
    "--sn-suave": tema.suave,
    "--sn-destaque": tema.destaque,
    "--sn-destaque-2": tema.destaque2 ?? tema.destaque,
    "--sn-texto-destaque": tema.textoNoDestaque,
    "--sn-borda": tema.borda,
    "--sn-font-titulo": `var(--sn-font-${tema.fonteTitulo})`,
    colorScheme: tema.escuro ? "dark" : "light",
  } as CSSProperties;

  const digitos = (site.telefone ?? "").replace(/\D/g, "");
  const tel = digitos ? `tel:+55${digitos}` : undefined;
  const msgCliente = textos.mensagem;
  const contato = site.whatsapp ? wa(site.whatsapp, msgCliente) : tel;
  const rotuloContato = site.whatsapp ? textos.acaoLonga : textos.acaoTelefone;
  const IconeContato = site.whatsapp ? MessageCircle : Phone;
  const externo = site.whatsapp ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const temPreco = site.servicos.some((s) => s.preco);
  const mapa = site.endereco
    ? `https://maps.google.com/maps?q=${encodeURIComponent(site.endereco)}&z=16&output=embed`
    : undefined;

  const nav = [
    ["#servicos", textos.servicosRotulo],
    ["#sobre", "Sobre"],
    ["#galeria", "Fotos"],
    ["#contato", "Contato"],
  ];

  return (
    <div
      className={`sn ${dmSans.variable} ${fonteTitulo.variable} sn-tema-${tema.fonteTitulo} ${tema.escuro ? "sn-tema-escuro" : ""} ${premium ? "sn-premium" : ""}`}
      style={estilo}
    >
      {premium && (
        <>
          <EfeitosPremium />
          <div className="snp-progresso" aria-hidden="true" />
        </>
      )}
      <Faixa site={site} />

      <header className="sn-topo">
        <div className="sn-wrap">
          <a href="#inicio" className="sn-marca">
            {site.nome}
          </a>
          <nav className="sn-nav" aria-label="Seções">
            {nav.map(([href, rotulo]) => (
              <a key={href} href={href}>
                {rotulo}
              </a>
            ))}
          </nav>
          {contato && (
            <a href={contato} {...externo} className="sn-botao sn-botao-cheio sn-botao-pequeno">
              <IconeContato size={16} aria-hidden="true" />
              {textos.acao}
            </a>
          )}
        </div>
      </header>

      <main id="inicio">
        {/* hero */}
        <section className="sn-hero">
          {premium && (
            <>
              <div className="snp-aurora" aria-hidden="true" />
              <div className="snp-luz" aria-hidden="true" />
              <span className="snp-orbe snp-orbe-1" aria-hidden="true" />
              <span className="snp-orbe snp-orbe-2" aria-hidden="true" />
              <span className="snp-orbe snp-orbe-3" aria-hidden="true" />
            </>
          )}
          <div className="sn-wrap">
            <div>
              <span className="sn-chamada">
                <MapPin size={14} aria-hidden="true" />
                {site.chamada}
              </span>
              {premium ? <TituloAnimado texto={site.titulo} /> : <h1>{site.titulo}</h1>}
              <p className="sn-sub">{site.subtitulo}</p>
              <div className="sn-acoes">
                {contato && (
                  <a href={contato} {...externo} className={`sn-botao sn-botao-cheio${ima}`}>
                    <IconeContato size={18} aria-hidden="true" />
                    {rotuloContato}
                  </a>
                )}
                <a href="#servicos" className="sn-botao sn-botao-linha">
                  {textos.verServicos}
                </a>
              </div>
              {site.google && (
                <p className="sn-nota">
                  <Estrelas />
                  <span>
                    <strong>{site.google.nota}</strong> no Google · {site.google.avaliacoes} avaliações
                  </span>
                </p>
              )}
            </div>
            <div className="sn-hero-foto">
              <Image
                src={site.fotos.hero.src}
                alt={site.fotos.hero.alt}
                width={site.fotos.hero.largura}
                height={site.fotos.hero.altura}
                priority
                sizes="(min-width: 900px) 34rem, 100vw"
              />
              {site.bairro && (
                <div className="sn-hero-selo">
                  <MapPin size={18} aria-hidden="true" style={{ color: "var(--sn-destaque)" }} />
                  <span>
                    {site.bairro}
                    <br />
                    <span style={{ color: "var(--sn-suave)" }}>{site.cidade}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {premium && <FaixaAnimada itens={[...site.servicos.map((s) => s.nome), ...site.diferenciais.map((d) => d.titulo)]} />}

        {/* diferenciais */}
        <section className="sn-secao-alt" aria-label="Diferenciais" style={{ paddingBlock: "2.5rem" }}>
          <div className="sn-wrap sn-difs">
            {site.diferenciais.map((d) => {
              const Icone = ICONES[d.icone];
              return (
                <div key={d.titulo} className="sn-dif">
                  <span className="sn-icone">
                    <Icone size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>{d.titulo}</h3>
                    <p>{d.texto}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* serviços */}
        <section id="servicos" className="sn-secao">
          <div className="sn-wrap">
            <div className="sn-cabeca">
              <span className="sn-chamada">{textos.servicosRotulo}</span>
              <h2>{textos.servicosTitulo}</h2>
            </div>
            <div className="sn-servicos">
              {site.servicos.map((s, i) => (
                <article key={s.nome} className="sn-servico">
                  {premium && (
                    <span className="snp-numero" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  )}
                  <h3>{s.nome}</h3>
                  <p>{s.descricao}</p>
                  <div className="sn-servico-rodape">
                    {s.duracao ? (
                      <span>
                        <Clock size={14} aria-hidden="true" />
                        {s.duracao}
                      </span>
                    ) : (
                      <span />
                    )}
                    <strong>{s.preco ?? "Consulte"}</strong>
                  </div>
                </article>
              ))}
            </div>
            {!temPreco && contato && (
              <p className="sn-aviso">Valores e horários disponíveis: chame a gente e responderemos rapidinho.</p>
            )}
          </div>
        </section>

        {/* sobre */}
        <section id="sobre" className="sn-secao sn-secao-alt">
          <div className="sn-wrap sn-sobre">
            <div className="sn-sobre-foto">
              <Image
                src={site.fotos.sobre.src}
                alt={site.fotos.sobre.alt}
                width={site.fotos.sobre.largura}
                height={site.fotos.sobre.altura}
                sizes="(min-width: 900px) 30rem, 100vw"
              />
            </div>
            <div>
              <span className="sn-chamada">Quem somos</span>
              <h2 style={{ marginTop: "0.75rem", fontSize: "clamp(2rem, 4.5vw, 3rem)", fontWeight: 600 }}>
                {site.sobre.titulo}
              </h2>
              <div className="sn-texto">
                {site.sobre.paragrafos.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              {site.instagram && (
                <div className="sn-acoes">
                  <a
                    href={`https://instagram.com/${site.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sn-botao sn-botao-linha"
                  >
                    <Instagram size={18} aria-hidden="true" />@{site.instagram}
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* galeria */}
        <section id="galeria" className="sn-secao">
          <div className="sn-wrap">
            <div className="sn-cabeca">
              <span className="sn-chamada">Fotos</span>
              <h2>{textos.galeriaTitulo}</h2>
            </div>
            <div className={`sn-galeria ${site.fotos.galeria.length === 4 ? "sn-galeria-4" : ""}`}>
              {site.fotos.galeria.map((f) => (
                <figure key={f.src}>
                  <Image
                    src={f.src}
                    alt={f.alt}
                    width={f.largura}
                    height={f.altura}
                    sizes="(min-width: 900px) 24rem, 50vw"
                  />
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* avaliações */}
        {(site.avaliacoes?.length || site.google) && (
          <section className="sn-secao sn-secao-alt" aria-labelledby="sn-avaliacoes">
            <div className="sn-wrap">
              <div className="sn-cabeca">
                <span className="sn-chamada">Avaliações</span>
                <h2 id="sn-avaliacoes">{textos.avaliacoesTitulo}</h2>
                {site.tipo === "exemplo" && site.avaliacoes?.length ? <p>Depoimentos ilustrativos.</p> : null}
              </div>
              {site.avaliacoes?.length ? (
                <div className="sn-avals">
                  {site.avaliacoes.map((a) => (
                    <figure key={a.nome} className="sn-aval">
                      <Estrelas tamanho={14} />
                      <blockquote>“{a.texto}”</blockquote>
                      <figcaption>{a.nome}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                site.google && (
                  <div className="sn-google">
                    <div className="sn-google-nota">
                      <strong>{site.google.nota}</strong>
                      <div>
                        <Estrelas tamanho={20} />
                        <p>Nota média de {site.google.avaliacoes} avaliações de clientes no Google.</p>
                      </div>
                    </div>
                    {site.google.url && (
                      <a
                        href={site.google.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sn-botao sn-botao-linha"
                      >
                        Ver as avaliações no Google
                        <ExternalLink size={16} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )
              )}
            </div>
          </section>
        )}

        {/* contato */}
        <section id="contato" className="sn-secao">
          <div className="sn-wrap">
            <div className="sn-cabeca">
              <span className="sn-chamada">Contato</span>
              <h2>{textos.contatoTitulo}</h2>
            </div>
            <div className="sn-contato">
              <div className="sn-infos">
                {site.endereco && (
                  <div className="sn-info">
                    <span className="sn-icone">
                      <MapPin size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <small>Endereço</small>
                      {site.endereco}
                      <br />
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.endereco)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "var(--sn-destaque)", fontWeight: 600, fontSize: "0.9rem" }}
                      >
                        Como chegar →
                      </a>
                    </div>
                  </div>
                )}
                {(site.telefone || site.whatsapp) && (
                  <div className="sn-info">
                    <span className="sn-icone">
                      <IconeContato size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <small>{site.whatsapp ? "WhatsApp" : "Telefone"}</small>
                      <a href={contato} {...externo}>
                        {site.telefone ?? "Chamar no WhatsApp"}
                      </a>
                    </div>
                  </div>
                )}
                <div className="sn-info">
                  <span className="sn-icone">
                    <Clock size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <small>Horários</small>
                    {site.horarios?.length ? (
                      <div className="sn-horarios">
                        {site.horarios.map((h) => (
                          <div key={h.dias}>
                            <span>{h.dias}</span>
                            <span style={{ color: "var(--sn-suave)" }}>{h.horas}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <>Consulte os horários {site.whatsapp ? "pelo WhatsApp" : "por telefone"}.</>
                    )}
                  </div>
                </div>
                {site.instagram && (
                  <div className="sn-info">
                    <span className="sn-icone">
                      <Instagram size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <small>Instagram</small>
                      <a href={`https://instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer">
                        @{site.instagram}
                      </a>
                    </div>
                  </div>
                )}
              </div>
              {mapa && (
                <div className="sn-mapa">
                  <iframe
                    src={mapa}
                    title={`Mapa: ${site.nome}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* chamada final */}
        {contato && (
          <section className="sn-secao sn-secao-alt sn-final">
            <div className="sn-wrap">
              <h2>{textos.finalTitulo}</h2>
              <p>{site.whatsapp ? textos.finalWhatsapp : textos.finalTelefone}</p>
              <div className="sn-acoes">
                <a href={contato} {...externo} className={`sn-botao sn-botao-cheio${ima}`}>
                  <IconeContato size={18} aria-hidden="true" />
                  {rotuloContato}
                </a>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="sn-rodape">
        <div className="sn-wrap">
          <span>
            © {new Date().getFullYear()} {site.nome} · {site.cidade}
          </span>
          <span>
            Site feito por <Link href="/sites-para-negocios">Souzzagabe</Link>
          </span>
        </div>
      </footer>

      {site.whatsapp && contato && (
        <a href={contato} {...externo} className="sn-flutuante" aria-label={`Falar com ${site.nome} no WhatsApp`}>
          <MessageCircle size={26} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
