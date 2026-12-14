import Image from "next/image";
import Link from "next/link";
import { Archivo } from "next/font/google";
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, MapPin, Star } from "lucide-react";
import { WHATSAPP_GABRIEL } from "../../_modelo/exemplos";
import Efeitos from "./Efeitos";
import "./premium.css";

/**
 * Exemplo do pacote Site Premium (R$ 899). Página feita sob medida, sem o modelo dos outros
 * exemplos: paleta Grafite Pista (#15181C), Azul Raia (#1747A6) e Verde Placar (#B5F23D),
 * fonte larga e animações próprias. Empresa fictícia.
 */
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--vp-font", display: "swap" });

const wa = (texto: string) => `https://wa.me/${WHATSAPP_GABRIEL}?text=${encodeURIComponent(texto)}`;
const WA_AULA = wa("Olá! Vi o site de exemplo do Volt Studio e quero agendar a aula experimental grátis.");
const WA_PREMIUM = wa(
  'Olá, Gabriel! Vi o site Premium de exemplo "Volt Studio" e quero um site Premium (R$ 899) para o meu negócio.',
);
const ENDERECO = "Moinhos de Vento, Porto Alegre - RS";
const MAPA = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ENDERECO)}`;
const externo = { target: "_blank", rel: "noopener noreferrer" } as const;

const MODALIDADES = [
  {
    nome: "Musculação",
    texto: "Ficha montada para o seu objetivo e revisada todo mês. Professor na sala o tempo todo, não só na hora da ficha.",
    itens: ["Ficha nova a cada 4 semanas", "Equipamentos novos", "Livre de 6h às 22h"],
    preco: "R$ 149",
    sufixo: "/mês",
    foto: { src: "/modelos/premium/deadlift.webp", w: 1400, h: 933, alt: "Pessoa levantando uma barra com anilhas pretas" },
    tom: "grafite",
  },
  {
    nome: "Funcional",
    texto: "Aulas de 50 minutos em turmas de até 8 pessoas. Cordas, kettlebell, salto e corrida, sempre em blocos.",
    itens: ["Turmas de até 8 alunos", "Treino diferente toda semana", "12 horários por dia"],
    preco: "R$ 129",
    sufixo: "/mês",
    foto: { src: "/modelos/premium/cordas.webp", w: 1400, h: 935, alt: "Atleta treinando com cordas navais" },
    tom: "azul",
  },
  {
    nome: "Personal",
    texto: "Uma hora só sua, com plano pensado para a sua rotina, suas dores e o seu prazo. Em casa ou no studio.",
    itens: ["Plano individual", "Ajuste de carga em tempo real", "Relatório mensal"],
    preco: "R$ 90",
    sufixo: "/aula",
    prefixo: "a partir de",
    foto: { src: "/modelos/premium/coach.webp", w: 1400, h: 933, alt: "Professor corrigindo o movimento de uma aluna" },
    tom: "grafite",
  },
  {
    nome: "Avaliação física",
    texto: "40 minutos para medir força, mobilidade e composição corporal. É o ponto de partida do seu placar.",
    itens: ["Bioimpedância", "Testes de força e mobilidade", "Metas para 12 semanas"],
    preco: "R$ 60",
    sufixo: "",
    foto: { src: "/modelos/premium/avaliacao.webp", w: 1400, h: 788, alt: "Professor mostrando os resultados de uma avaliação no tablet" },
    tom: "lima",
  },
] as const;

const PASSOS = [
  {
    nome: "Avaliação",
    texto: "Medimos força, mobilidade e composição corporal. Sem julgamento, só números.",
    visual: "medidas",
  },
  {
    nome: "Plano",
    texto: "Seu treino da semana montado em blocos, com cargas e descanso certos para você.",
    visual: "semana",
  },
  {
    nome: "Treino",
    texto: "Professor do seu lado em cada bloco, corrigindo o movimento na hora.",
    visual: "blocos",
  },
  {
    nome: "Evolução",
    texto: "A cada 4 semanas, nova avaliação. Você vê no placar o quanto mudou.",
    visual: "grafico",
  },
] as const;

const PLANOS = [
  {
    nome: "Funcional",
    mensal: "129",
    anual: "109",
    itens: ["Aulas em turma de até 8", "12 horários por dia", "Avaliação a cada 4 semanas"],
  },
  {
    nome: "Livre",
    mensal: "189",
    anual: "159",
    destaque: true,
    itens: ["Musculação + Funcional", "App com treino e placar", "Avaliação a cada 4 semanas", "1 aula de personal por mês"],
  },
  {
    nome: "Musculação",
    mensal: "149",
    anual: "125",
    itens: ["Livre de 6h às 22h", "Ficha nova todo mês", "Professor na sala"],
  },
] as const;

const DEPOIMENTOS = [
  { nome: "Bruna S.", tempo: "aluna há 1 ano", texto: "Turma pequena faz toda a diferença. O professor corrige cada movimento e eu finalmente parei de sentir dor nas costas." },
  { nome: "Eduardo L.", tempo: "aluno há 8 meses", texto: "Treino diferente toda semana, nunca fica chato. Ver o placar subindo no app virou o meu combustível." },
  { nome: "Camila R.", tempo: "aluna há 5 meses", texto: "Agendei a aula grátis pelo site numa terça e fechei o plano no mesmo dia. Melhor decisão do ano." },
  { nome: "Rafael T.", tempo: "aluno há 2 anos", texto: "Já passei por cinco academias. Aqui é a primeira em que alguém sabe o meu nome e o meu objetivo." },
] as const;

const GALERIA = [
  { src: "/modelos/premium/costas.webp", w: 1200, h: 801, alt: "Atleta segurando a barra acima da cabeça", classe: "vp-g1" },
  { src: "/modelos/premium/atleta.webp", w: 1400, h: 2100, alt: "Atleta concentrada antes de levantar a barra", classe: "vp-g2" },
  { src: "/modelos/premium/kettlebell.webp", w: 1400, h: 1120, alt: "Aluno levantando um kettlebell verde", classe: "vp-g3" },
  { src: "/modelos/premium/raia.webp", w: 1600, h: 1067, alt: "Corredora na pista azul", classe: "vp-g4" },
  { src: "/modelos/premium/anilhas-azuis.webp", w: 1400, h: 933, alt: "Barra com anilhas azuis no chão do studio", classe: "vp-g5" },
  { src: "/modelos/premium/barra.webp", w: 1400, h: 933, alt: "Aluno pegando a barra para o levantamento", classe: "vp-g6" },
] as const;

const MANIFESTO =
  "Aqui ninguém treina no automático. Cada aula tem começo, meio e fim, um professor que sabe o seu nome e um placar que mostra, semana a semana, o quanto você evoluiu.";
const DESTAQUES_MANIFESTO = new Set(["automático.", "placar"]);

const FAIXA = ["Funcional", "Musculação", "Personal", "Avaliação", "Turmas de até 8"];

function Relampago({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.5L13.5 2Z" fill="currentColor" />
    </svg>
  );
}

function Marca() {
  return (
    <span className="vp-marca">
      <span className="vp-marca-icone">
        <Relampago />
      </span>
      Volt<span className="vp-marca-fina">Studio</span>
    </span>
  );
}

/** Tela de exemplo do app do aluno, só ilustrativa. */
function CartaoApp() {
  return (
    <div className="vp-app" aria-hidden="true">
      <div className="vp-app-topo">
        <span className="vp-app-rotulo">Treino de hoje</span>
        <span className="vp-app-chip">Qua · 18h</span>
      </div>
      <p className="vp-app-titulo">Funcional</p>
      <p className="vp-app-sub">Bloco 3 de 4 · Força e potência</p>
      <div className="vp-app-barra">
        <span />
      </div>
      <div className="vp-app-pct">
        <span>Progresso</span>
        <strong className="vp-app-num" />
      </div>
      <ul className="vp-app-lista">
        <li className="vp-ok">
          <span className="vp-app-check">
            <Check size={12} strokeWidth={3} />
          </span>
          Aquecimento <em>8 min</em>
        </li>
        <li className="vp-ok">
          <span className="vp-app-check">
            <Check size={12} strokeWidth={3} />
          </span>
          Agachamento <em>4 × 10</em>
        </li>
        <li className="vp-vai">
          <span className="vp-app-check">
            <Check size={12} strokeWidth={3} />
          </span>
          Remada curvada <em>4 × 12</em>
        </li>
        <li>
          <span className="vp-app-check" />
          Prancha <em>3 × 40s</em>
        </li>
      </ul>
      <div className="vp-app-metricas">
        <span>
          <small>Carga</small>+12%
        </span>
        <span>
          <small>FC média</small>142
        </span>
        <span>
          <small>Semana</small>3/4
        </span>
      </div>
      <span className="vp-app-botao">
        Iniciar bloco <ArrowRight size={16} strokeWidth={2.5} />
      </span>
    </div>
  );
}

function Selo() {
  const texto = "Aula experimental grátis · Agende já · ";
  return (
    <a href={WA_AULA} {...externo} className="vp-selo" data-cursor="Agendar" aria-label="Agendar aula experimental grátis pelo WhatsApp">
      <svg viewBox="0 0 120 120" className="vp-selo-texto" aria-hidden="true">
        <defs>
          <path id="vp-circulo" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
        </defs>
        <text>
          <textPath href="#vp-circulo" textLength="284" lengthAdjust="spacing">
            {texto}
          </textPath>
        </text>
      </svg>
      <span className="vp-selo-centro" aria-hidden="true">
        <ArrowUpRight size={26} strokeWidth={2.5} />
      </span>
    </a>
  );
}

function Visual({ tipo }: { tipo: (typeof PASSOS)[number]["visual"] }) {
  if (tipo === "medidas") {
    const linhas = [
      ["Força", 72],
      ["Mobilidade", 54],
      ["Resistência", 63],
      ["Equilíbrio", 81],
    ] as const;
    return (
      <div className="vp-vis vp-vis-medidas" aria-hidden="true">
        {linhas.map(([n, v]) => (
          <div key={n}>
            <span>{n}</span>
            <i style={{ "--v": `${v}%` } as React.CSSProperties} />
            <b>{v}</b>
          </div>
        ))}
      </div>
    );
  }
  if (tipo === "semana") {
    const dias = ["S", "T", "Q", "Q", "S", "S", "D"];
    const ativos = [0, 2, 3, 5];
    return (
      <div className="vp-vis vp-vis-semana" aria-hidden="true">
        {dias.map((d, i) => (
          <span key={i} className={ativos.includes(i) ? "vp-dia-on" : undefined}>
            {d}
          </span>
        ))}
      </div>
    );
  }
  if (tipo === "blocos") {
    return (
      <div className="vp-vis vp-vis-blocos" aria-hidden="true">
        {["Mobilidade", "Força", "Potência", "Core"].map((b, i) => (
          <span key={b} className={i < 3 ? "vp-bloco-on" : undefined}>
            <small>0{i + 1}</small>
            {b}
          </span>
        ))}
      </div>
    );
  }
  return (
    <svg className="vp-vis vp-vis-grafico" viewBox="0 0 300 120" aria-hidden="true">
      <path className="vp-grade" d="M0 30H300M0 60H300M0 90H300" />
      <path className="vp-linha-grafico" d="M0 104 C40 100 50 86 80 84 S130 70 150 62 S200 52 220 38 S270 22 300 12" />
      <circle cx="300" cy="12" r="5" />
    </svg>
  );
}

export default function SitePremium() {
  const palavras = MANIFESTO.split(" ");

  return (
    <div className={`vp ${archivo.variable}`}>
      <Efeitos />

      {/* abertura */}
      <div className="vp-intro" aria-hidden="true">
        <div className="vp-intro-centro">
          <span className="vp-intro-icone">
            <Relampago />
          </span>
          <span className="vp-intro-barra">
            <span />
          </span>
        </div>
      </div>
      <div className="vp-progresso" aria-hidden="true" />
      <div className="vp-cursor" aria-hidden="true">
        <span />
      </div>

      <div className="vp-faixa-exemplo" role="note">
        <span>
          <strong>Site Premium de exemplo</strong> · empresa fictícia, criado por Gabriel de Souza.
        </span>
        <a href={WA_PREMIUM} {...externo}>
          Quero um Premium · R$ 899
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      </div>

      <header className="vp-topo">
        <div className="vp-wrap vp-topo-linha">
          <a href="#inicio" aria-label="Volt Studio, início">
            <Marca />
          </a>
          <nav aria-label="Seções" className="vp-nav">
            <a href="#modalidades">Modalidades</a>
            <a href="#metodo">Método</a>
            <a href="#planos">Planos</a>
            <a href="#contato">Contato</a>
          </nav>
          <a href={WA_AULA} {...externo} className="vp-botao vp-botao-lima vp-botao-pequeno" data-ima>
            Aula grátis
          </a>
        </div>
      </header>

      <main id="inicio">
        {/* hero */}
        <section className="vp-hero" aria-labelledby="vp-titulo">
          <div className="vp-hero-foto">
            <Image
              src="/modelos/premium/hero.webp"
              alt=""
              width={2200}
              height={1467}
              priority
              sizes="100vw"
            />
          </div>
          <div className="vp-hero-luz" aria-hidden="true" />
          <div className="vp-wrap vp-hero-grade">
            <div className="vp-hero-texto">
              <p className="vp-sobre-titulo vp-entra" style={{ "--i": 0 } as React.CSSProperties}>
                <span className="vp-ponto" /> Studio de treino · Moinhos de Vento
              </p>
              <h1 id="vp-titulo" className="vp-h1">
                <span className="vp-linha" style={{ "--i": 0 } as React.CSSProperties}>
                  <span>Cada treino</span>
                </span>
                <span className="vp-linha" style={{ "--i": 1 } as React.CSSProperties}>
                  <span>conta no</span>
                </span>
                <span className="vp-linha" style={{ "--i": 2 } as React.CSSProperties}>
                  <span className="vp-lima">placar.</span>
                </span>
              </h1>
              <p className="vp-hero-sub vp-entra" style={{ "--i": 4 } as React.CSSProperties}>
                Turmas de até 8 pessoas, professor do seu lado e um app que mostra a sua evolução bloco a bloco.
                A primeira aula é por nossa conta.
              </p>
              <div className="vp-hero-acoes vp-entra" style={{ "--i": 5 } as React.CSSProperties}>
                <a href={WA_AULA} {...externo} className="vp-botao vp-botao-lima" data-ima>
                  Agendar aula grátis
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
                <a href="#modalidades" className="vp-botao vp-botao-linha">
                  Ver modalidades
                </a>
              </div>
              <p className="vp-hero-nota vp-entra" style={{ "--i": 6 } as React.CSSProperties}>
                <span className="vp-estrelas" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
                  ))}
                </span>
                <strong>4,9</strong> no Google · 213 avaliações
              </p>
            </div>
            <div className="vp-hero-lado">
              <CartaoApp />
              <Selo />
            </div>
          </div>
          <a href="#numeros" className="vp-rolar" aria-label="Rolar para o conteúdo">
            <span />
          </a>
        </section>

        {/* faixa que corre */}
        <div className="vp-corre" aria-hidden="true">
          <div className="vp-corre-trilho" data-corre="1">
            {[0, 1].map((c) => (
              <div key={c} className="vp-corre-grupo">
                {FAIXA.map((t) => (
                  <span key={t}>
                    {t}
                    <Relampago className="vp-corre-raio" />
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div className="vp-corre-trilho vp-corre-cheio" data-corre="-1">
            {[0, 1].map((c) => (
              <div key={c} className="vp-corre-grupo">
                {FAIXA.map((t) => (
                  <span key={t}>
                    {t}
                    <Relampago className="vp-corre-raio" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* números */}
        <section id="numeros" className="vp-numeros" aria-label="Volt Studio em números">
          <div className="vp-wrap vp-numeros-grade">
            {[
              { valor: "4,9", alvo: 4.9, casas: 1, rotulo: "nota no Google, com 213 avaliações" },
              { valor: "8", alvo: 8, casas: 0, rotulo: "alunos por turma, no máximo" },
              { valor: "16", alvo: 16, casas: 0, rotulo: "horas abertos por dia, de segunda a sexta" },
              { valor: "92", alvo: 92, casas: 0, sufixo: "%", rotulo: "dos alunos renovam o plano depois de 3 meses" },
            ].map((n, i) => (
              <div key={n.rotulo} className="vp-numero" data-rv style={{ "--d": i } as React.CSSProperties}>
                <strong>
                  <span data-conta={n.alvo} data-casas={n.casas}>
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
        <section className="vp-manifesto" aria-label="Manifesto">
          <div className="vp-wrap">
            <p className="vp-rotulo">
              <span className="vp-ponto" /> O jeito Volt
            </p>
            <p className="vp-manifesto-texto" data-manifesto style={{ "--n": palavras.length } as React.CSSProperties}>
              {palavras.map((p, i) => (
                <span
                  key={i}
                  className={DESTAQUES_MANIFESTO.has(p) ? "vp-mp vp-mp-lima" : "vp-mp"}
                  style={{ "--i": i } as React.CSSProperties}
                >
                  {p}{" "}
                </span>
              ))}
            </p>
          </div>
        </section>

        {/* modalidades */}
        <section id="modalidades" className="vp-modalidades" aria-labelledby="vp-mod-titulo">
          <div className="vp-wrap">
            <div className="vp-cabeca">
              <p className="vp-rotulo">
                <span className="vp-ponto" /> Modalidades
              </p>
              <h2 id="vp-mod-titulo" className="vp-h2" data-rv>
                Escolha como <span className="vp-lima">treinar.</span>
              </h2>
            </div>
            <div className="vp-pilha">
              {MODALIDADES.map((m, i) => (
                <article
                  key={m.nome}
                  className={`vp-mod vp-mod-${m.tom}`}
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <div className="vp-mod-texto">
                    <span className="vp-mod-num">0{i + 1}</span>
                    <h3>{m.nome}</h3>
                    <p>{m.texto}</p>
                    <ul>
                      {m.itens.map((it) => (
                        <li key={it}>
                          <Check size={16} strokeWidth={3} aria-hidden="true" />
                          {it}
                        </li>
                      ))}
                    </ul>
                    <div className="vp-mod-rodape">
                      <p className="vp-mod-preco">
                        {"prefixo" in m && <small>{m.prefixo}</small>}
                        {m.preco}
                        <small>{m.sufixo}</small>
                      </p>
                      <a href={WA_AULA} {...externo} className="vp-mod-link">
                        Agendar
                        <ArrowUpRight size={18} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                  <div className="vp-mod-foto">
                    <Image src={m.foto.src} alt={m.foto.alt} width={m.foto.w} height={m.foto.h} sizes="(min-width: 900px) 45vw, 100vw" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* método: rola de lado no computador */}
        <section id="metodo" className="vp-metodo" aria-labelledby="vp-met-titulo" data-lado>
          <div className="vp-metodo-fixo">
            <div className="vp-wrap vp-metodo-cabeca">
              <p className="vp-rotulo vp-rotulo-claro">
                <span className="vp-ponto" /> Método Volt
              </p>
              <h2 id="vp-met-titulo" className="vp-h2">
                Quatro passos. <span className="vp-lima">Um placar.</span>
              </h2>
              <div className="vp-metodo-barra" aria-hidden="true">
                <span />
              </div>
            </div>
            <ol className="vp-metodo-trilho" data-lado-trilho>
              {PASSOS.map((p, i) => (
                <li key={p.nome} className="vp-passo">
                  <span className="vp-passo-num">0{i + 1}</span>
                  <div>
                    <h3>{p.nome}</h3>
                    <p>{p.texto}</p>
                  </div>
                  <Visual tipo={p.visual} />
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* galeria */}
        <section className="vp-galeria" aria-labelledby="vp-gal-titulo">
          <div className="vp-wrap">
            <div className="vp-cabeca vp-cabeca-linha">
              <h2 id="vp-gal-titulo" className="vp-h2" data-rv>
                Por dentro <span className="vp-contorno">do studio</span>
              </h2>
              <p className="vp-cabeca-texto" data-rv>
                400 m² no Moinhos de Vento, com pista de corrida, área de peso livre e sala de funcional.
              </p>
            </div>
            <div className="vp-galeria-grade">
              {GALERIA.map((g) => (
                <figure key={g.src} className={`vp-foto ${g.classe}`} data-rv="corte" data-cursor="">
                  <Image src={g.src} alt={g.alt} width={g.w} height={g.h} sizes="(min-width: 900px) 40vw, 100vw" />
                </figure>
              ))}
            </div>
            <p className="vp-credito">Fotos ilustrativas de bancos de imagem.</p>
          </div>
        </section>

        {/* planos */}
        <section id="planos" className="vp-planos" aria-labelledby="vp-pla-titulo">
          <div className="vp-wrap">
            <div className="vp-cabeca vp-cabeca-centro">
              <p className="vp-rotulo">
                <span className="vp-ponto" /> Planos
              </p>
              <h2 id="vp-pla-titulo" className="vp-h2" data-rv>
                Sem taxa de <span className="vp-lima">matrícula.</span>
              </h2>
              <fieldset className="vp-periodo">
                <legend className="vp-oculto">Período do plano</legend>
                <input type="radio" name="vp-periodo" id="vp-mensal" defaultChecked />
                <label htmlFor="vp-mensal">Mensal</label>
                <input type="radio" name="vp-periodo" id="vp-anual" />
                <label htmlFor="vp-anual">
                  Anual <span className="vp-periodo-tag">-15%</span>
                </label>
                <span className="vp-periodo-fundo" aria-hidden="true" />
              </fieldset>
            </div>
            <div className="vp-planos-grade">
              {PLANOS.map((p, i) => (
                <article
                  key={p.nome}
                  className={`vp-plano${"destaque" in p ? " vp-plano-destaque" : ""}`}
                  data-rv
                  data-luz
                  style={{ "--d": i } as React.CSSProperties}
                >
                  {"destaque" in p && <span className="vp-plano-tag">Mais escolhido</span>}
                  <h3>{p.nome}</h3>
                  <p className="vp-plano-preco">
                    <small>R$</small>
                    <span className="vp-mensal">{p.mensal}</span>
                    <span className="vp-anual">{p.anual}</span>
                    <small>/mês</small>
                  </p>
                  <p className="vp-plano-obs">
                    <span className="vp-mensal">Sem fidelidade</span>
                    <span className="vp-anual">No plano de 12 meses</span>
                  </p>
                  <ul>
                    {p.itens.map((it) => (
                      <li key={it}>
                        <Check size={16} strokeWidth={3} aria-hidden="true" />
                        {it}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={WA_AULA}
                    {...externo}
                    className={`vp-botao ${"destaque" in p ? "vp-botao-lima" : "vp-botao-linha"}`}
                    {...("destaque" in p ? { "data-ima": "" } : {})}
                  >
                    Começar com aula grátis
                  </a>
                </article>
              ))}
            </div>
            <p className="vp-planos-nota">Personal a partir de R$ 90 por aula · Avaliação física R$ 60 · Aula experimental grátis</p>
          </div>
        </section>

        {/* depoimentos */}
        <section className="vp-depoimentos" aria-labelledby="vp-dep-titulo">
          <div className="vp-wrap">
            <div className="vp-cabeca vp-cabeca-linha">
              <div>
                <p className="vp-rotulo">
                  <span className="vp-ponto" /> Depoimentos ilustrativos
                </p>
                <h2 id="vp-dep-titulo" className="vp-h2" data-rv>
                  Quem treina, <span className="vp-lima">fala.</span>
                </h2>
              </div>
              <div className="vp-setas">
                <button type="button" data-carrossel="-1" aria-label="Depoimento anterior">
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>
                <button type="button" data-carrossel="1" aria-label="Próximo depoimento">
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
          <ul className="vp-carrossel" data-carrossel-lista>
            {DEPOIMENTOS.map((d) => (
              <li key={d.nome} className="vp-dep" data-luz>
                <span className="vp-estrelas" aria-label="5 estrelas">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} size={16} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                  ))}
                </span>
                <blockquote>“{d.texto}”</blockquote>
                <p>
                  <strong>{d.nome}</strong> · {d.tempo}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* chamada final */}
        <section id="contato" className="vp-final" aria-labelledby="vp-fim-titulo">
          <div className="vp-wrap">
            <h2 id="vp-fim-titulo" className="vp-final-titulo" data-rv>
              A primeira aula é <span className="vp-lima">por nossa conta.</span>
            </h2>
            <div className="vp-final-grade">
              <a href={WA_AULA} {...externo} className="vp-botao vp-botao-lima vp-botao-grande" data-ima>
                Agendar pelo WhatsApp
                <ArrowRight size={22} aria-hidden="true" />
              </a>
              <dl className="vp-info">
                <div>
                  <dt>Horários</dt>
                  <dd>
                    Segunda a sexta, 6h às 22h
                    <br />
                    Sábado, 8h às 13h
                  </dd>
                </div>
                <div>
                  <dt>Endereço</dt>
                  <dd>
                    {ENDERECO}
                    <br />
                    <a href={MAPA} {...externo} className="vp-link">
                      <MapPin size={15} aria-hidden="true" /> Como chegar
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Instagram</dt>
                  <dd>
                    <a href="https://instagram.com/souzzagabe" {...externo} className="vp-link">
                      @souzzagabe
                    </a>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer className="vp-rodape">
        <div className="vp-wrap">
          <p className="vp-rodape-gigante" aria-hidden="true">
            Volt
          </p>
          <div className="vp-rodape-linha">
            <Marca />
            <span>© 2026 Volt Studio · empresa fictícia</span>
            <Link href="/sites-para-negocios" className="vp-link">
              Site feito por Souzzagabe <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
