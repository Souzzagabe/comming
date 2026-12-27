import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Gift, MessageCircle } from "lucide-react";
import { EXEMPLOS, WHATSAPP_GABRIEL } from "../_modelo/exemplos";
import { NOME_SEGMENTO } from "../_modelo/segmentos";
import { PROMO_NATAL, type ChavePromo } from "../_modelo/promocao";
import { PromoFaixa, PromoGarantia, PromoPrazo } from "../components/PromoNatal";
import { INTERATIVOS } from "../_vitrine/exemplos";
import { SITE_URL } from "../seo";

const URL = `${SITE_URL}/sites-para-negocios`;
const TITULO = "Criação de sites para pequenas empresas | a partir de R$ 399, todo o Brasil";
const DESCRICAO =
  "Landing page por R$ 399, site institucional por R$ 499, site Premium com animações por R$ 899 e sistemas sob medida com orçamento online para restaurantes, clínicas, barbearias, salões, pet shops, academias, oficinas e outros pequenos negócios de todo o Brasil, com atendimento online. Pronto em poucos dias, com WhatsApp, mapa e avaliações do Google.";

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: URL },
  keywords: [
    "criação de sites para pequenas empresas",
    "criação de sites Porto Alegre",
    "site para pequenas empresas",
    "landing page barata",
    "landing page Porto Alegre",
    "site para barbearia",
    "site para clínica de estética",
    "site para salão de beleza",
    "site para restaurante",
    "site para pet shop",
    "site para dentista",
    "site para academia",
    "site para advogado",
    "site para oficina mecânica",
    "site para imobiliária",
    "site para contabilidade",
    "site barato e profissional",
    "site com animações",
    "site premium para empresa",
    "sistema de orçamento online",
    "sistema web sob medida",
  ],
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    url: URL,
    siteName: "Souzzagabe",
    type: "website",
    locale: "pt_BR",
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRICAO },
};

const wa = (texto: string) => `https://wa.me/${WHATSAPP_GABRIEL}?text=${encodeURIComponent(texto)}`;
const WA_GERAL = wa("Olá, Gabriel! Vi a página de sites para negócios e quero um site para a minha empresa.");

/**
 * Prévias Premium feitas para negócios reais (links /demo/..., com noindex). Entraram na vitrine por
 * decisão do Gabriel (22/12/2026). Sem o logo do Boteco Vitória: a miniatura usa foto ilustrativa.
 */
const DESTAQUES = [
  {
    href: "/demo/platinum-selection-rkih",
    ramo: "Consultoria automotiva",
    nome: "Platinum Selection",
    foto: { src: "/modelos/platinum/sentra.webp", w: 1600, h: 900, alt: "Sedã prata em um showroom claro" },
  },
  {
    href: "/demo/boteco-vitoria-r8nq",
    ramo: "Boteco",
    nome: "Boteco Vitória",
    foto: { src: "/modelos/premium-bar/chope.webp", w: 1400, h: 2100, alt: "Chope dourado sendo servido na torneira" },
  },
  {
    href: "/demo/eduardo-pedde-t7kx",
    ramo: "Estúdio de tatuagem",
    nome: "Eduardo Pedde Tattoo",
    foto: { src: "/modelos/tattoo/olho.webp", w: 1800, h: 2400, alt: "Tatuagem realista de um olho em preto e cinza" },
  },
];

const PACOTES = [
  {
    nome: "Página Pronta",
    tipo: "Landing page",
    preco: "R$ 399",
    promo: "landing" as ChavePromo | undefined,
    nota: "pagamento único",
    destaque: false,
    itens: [
      "1 página com tudo o que o cliente procura",
      "Serviços, fotos, avaliações, mapa e horários",
      "Botão direto para o seu WhatsApp",
      "Rápida e bonita no celular",
      "Pronta em até 3 dias úteis",
      "1 rodada de ajustes",
    ],
  },
  {
    nome: "Site Completo",
    tipo: "Site institucional",
    preco: "R$ 499",
    promo: "institucional" as ChavePromo | undefined,
    nota: "pagamento único",
    destaque: true,
    itens: [
      "Até 4 páginas (início, serviços, sobre e contato)",
      "Formulário de contato que chega no seu e-mail",
      "Galeria de fotos maior",
      "Botão de WhatsApp, mapa e avaliações",
      "Pronto em até 5 dias úteis",
      "2 rodadas de ajustes",
    ],
  },
  {
    nome: "Site no Ar",
    tipo: "Manutenção (opcional)",
    preco: "R$ 49",
    promo: undefined as ChavePromo | undefined,
    nota: "por mês, cancele quando quiser",
    destaque: false,
    itens: [
      "Hospedagem rápida inclusa",
      "Cadeado de segurança (https)",
      "Até 2 alterações por mês",
      "Suporte pelo WhatsApp",
      "Sem fidelidade",
    ],
  },
];

const PREMIUM = {
  nome: "Site Premium",
  tipo: "Site com animações",
  preco: "R$ 899",
  itens: [
    "Visual exclusivo, criado do zero para a sua marca",
    "Título que surge palavra por palavra e fotos que se revelam",
    "Efeitos ao rolar a página e ao passar o mouse",
    "Faixas em movimento, botões interativos e barra de progresso",
    "Tudo do Site Completo: até 4 páginas, formulário e galeria",
    "Leve no celular e sem exagero para quem prefere menos movimento",
    "Pronto em até 10 dias úteis",
    "3 rodadas de ajustes",
  ],
};

const SISTEMA = {
  nome: "Sistema sob Medida",
  tipo: "Site com sistema e banco de dados",
  itens: [
    "Orçamento online: seu cliente escolhe o que precisa e recebe o valor na hora",
    "Painel com login para você e a sua equipe consultarem e aprovarem orçamentos",
    "Banco de dados com clientes, pedidos e histórico, tudo guardado com segurança",
    "Cadastro de produtos, serviços e preços que você mesmo atualiza",
    "Relatórios e exportação para Excel ou PDF",
    "Agendamento, controle de estoque ou pagamento online, se o seu negócio precisar",
  ],
};

const INCLUSO = [
  "Funciona bem no celular, no tablet e no computador",
  "Carrega rápido, mesmo no 4G",
  "Preparado para o Google: título, descrição e dados do negócio",
  "Mapa com o seu endereço e botão para traçar a rota",
  "Link do Instagram e avaliações do Google",
  "Seu domínio próprio (.com.br), no seu nome",
];

const PASSOS = [
  {
    titulo: "Você vê uma prévia grátis",
    texto: "Monto uma prévia com o nome e o estilo do seu negócio. Se não gostar, não paga nada.",
  },
  {
    titulo: "Você manda fotos e informações",
    texto: "Serviços, preços, horários e as fotos que quiser (pode ser do Instagram). Eu cuido dos textos.",
  },
  {
    titulo: "Seu site entra no ar",
    texto: "Em poucos dias, com o seu domínio. Você ajusta o que quiser antes de publicar.",
  },
];

const PERGUNTAS = [
  {
    p: "Preciso pagar mensalidade?",
    r: "Não. A mensalidade de R$ 49 é opcional: inclui hospedagem, cadeado de segurança e alterações. Sem ela, você recebe os arquivos do site e hospeda onde preferir.",
  },
  {
    p: "O domínio (www.seunegocio.com.br) fica no meu nome?",
    r: "Sim. Você registra no Registro.br, no seu nome ou da sua empresa, por cerca de R$ 40 por ano. Eu te ajudo no passo a passo.",
  },
  {
    p: "Em quanto tempo fica pronto?",
    r: "A landing page fica pronta em até 3 dias úteis, o site institucional em até 5 e o Premium em até 10, contando a partir do dia em que recebo as fotos e as informações.",
  },
  {
    p: "O que muda no site Premium?",
    r: "O Premium tem visual exclusivo e animações: o título surge palavra por palavra, as fotos se revelam, há faixas em movimento e efeitos ao rolar e ao passar o mouse. Cores, fontes e efeitos são escolhidos para a sua marca, então nenhum Premium fica igual a outro. Ele continua leve no celular e fica mais calmo para quem desliga as animações no aparelho.",
  },
  {
    p: "Não tenho fotos boas. E agora?",
    r: "Posso usar as fotos do seu Instagram ou do Google, com a sua autorização, ou fotos de banco de imagens de uso livre até você ter as suas.",
  },
  {
    p: "Como é o pagamento?",
    r: "Por Pix: 50% para começar e 50% na entrega, antes de o site ir para o ar.",
  },
  {
    p: "Quanto custa um sistema sob medida?",
    r: "Depende do que ele precisa fazer. Você me conta como funciona hoje (orçamentos, pedidos, agenda, planilhas) e eu mando um orçamento grátis, com preço e prazo fechados antes de começar.",
  },
  {
    p: "Atende a minha cidade?",
    r: "Sim. Atendo negócios de todo o Brasil. Tudo é feito pelo WhatsApp e pela internet: você vê a prévia, manda as informações e aprova o site sem sair do seu negócio.",
  },
  {
    p: "Atende só os segmentos dos exemplos?",
    r: "Não. Os exemplos mostram alguns estilos, mas faço para qualquer pequeno negócio: loja, consultório, escola, estúdio, prestador de serviço e outros. O visual é pensado para o seu ramo.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Criação de sites para pequenas empresas",
  serviceType: "Criação de sites",
  url: URL,
  description: DESCRICAO,
  areaServed: [
    { "@type": "City", name: "Porto Alegre" },
    { "@type": "Country", name: "Brasil" },
  ],
  provider: { "@type": "Person", name: "Gabriel de Souza", url: SITE_URL },
  offers: [
    { "@type": "Offer", name: "Landing page", price: "399", priceCurrency: "BRL" },
    { "@type": "Offer", name: "Site institucional", price: "499", priceCurrency: "BRL" },
    { "@type": "Offer", name: "Site Premium com animações", price: "899", priceCurrency: "BRL" },
    { "@type": "Offer", name: "Sistema web sob medida com orçamento online e banco de dados" },
    {
      "@type": "Offer",
      name: "Manutenção mensal",
      priceSpecification: { "@type": "UnitPriceSpecification", price: "49", priceCurrency: "BRL", unitCode: "MON" },
    },
  ],
};

/** Preço com o "De" riscado, o "Por" grande e o aviso de quando o preço sobe. */
function PrecoNatal({ chave, nota }: { chave: ChavePromo; nota: string }) {
  const p = PROMO_NATAL.precos[chave];
  return (
    <div className="mt-5">
      <p className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-muted)]">
        <span>
          De <s className="decoration-[#ff4d63] decoration-2">{p.de}</s>
        </span>
        <span className="rounded-full bg-[#c8102e] px-2 py-0.5 text-xs font-bold text-white">{p.off}</span>
      </p>
      <p className="mt-1 text-4xl font-bold tracking-tight">
        <span className="text-lg font-semibold text-[var(--color-muted)]">por </span>
        {p.por}
        <span className="ml-2 text-sm font-normal text-[var(--color-muted)]">{nota}</span>
      </p>
      <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
        <Gift size={14} aria-hidden="true" className="mt-px flex-none" />
        <span>
          {PROMO_NATAL.nome} até {PROMO_NATAL.fimCurto}. A partir de {PROMO_NATAL.inicioPrecoNovo}:{" "}
          <span className="whitespace-nowrap">{p.de}</span>
        </span>
      </p>
    </div>
  );
}

const textoPromo = (nome: string, chave?: ChavePromo) =>
  chave
    ? `Olá, Gabriel! Quero o pacote ${nome} na ${PROMO_NATAL.nome} (${PROMO_NATAL.precos[chave].por}).`
    : `Olá, Gabriel! Tenho interesse no pacote ${nome}.`;

const botaoAmarelo =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-bold text-black transition-[background-color,transform] hover:bg-[var(--color-primary-light)] active:scale-[0.98]";
const botaoLinha =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[var(--color-border)] px-6 py-3 text-sm font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)]";
const rotulo = "text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]";
const h2 = "heading-flat mt-3 text-3xl font-bold tracking-tight sm:text-4xl";

export default function SitesParaNegociosPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-black/85 backdrop-blur">
        <div className="mx-auto flex min-h-16 w-[min(72rem,100%-2.5rem)] items-center justify-between gap-4">
          <Link href="/" className="text-2xl font-bold tracking-[-0.09em]">
            souzzagabe<span className="text-[var(--color-primary)]">.</span>
          </Link>
          <a href={WA_GERAL} target="_blank" rel="noopener noreferrer" className={`${botaoAmarelo} min-h-10 px-4`}>
            <MessageCircle size={16} aria-hidden="true" />
            Pedir orçamento
          </a>
        </div>
        <PromoFaixa />
      </header>

      <main className="mx-auto w-[min(72rem,100%-2.5rem)]">
        {/* topo */}
        <section className="py-16 sm:py-24">
          <p className={rotulo}>Todo o Brasil · sites a partir de R$ 399</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            Sites para pequenos negócios de todo o Brasil
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-[var(--color-muted)]">
            Seu cliente procura no Google e no Instagram antes de marcar. Um site bonito, rápido e com o botão do
            WhatsApp faz ele escolher você. Pronto em poucos dias, por um preço que cabe no bolso.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={WA_GERAL} target="_blank" rel="noopener noreferrer" className={botaoAmarelo}>
              <MessageCircle size={18} aria-hidden="true" />
              Quero uma prévia grátis
            </a>
            <a href="#exemplos" className={botaoLinha}>
              Ver exemplos
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>

          {/* promoção de Natal */}
          <a
            href="#precos"
            className="group mt-10 block overflow-hidden rounded-3xl border-2 border-[var(--color-primary)] bg-[linear-gradient(135deg,#7a0a1c_0%,#c8102e_55%,#e0283f_100%)] p-6 text-white shadow-[0_0_60px_-20px_#c8102e] sm:p-8"
          >
            <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-primary)]">
              <Gift size={16} aria-hidden="true" />
              {PROMO_NATAL.nome}
              <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[0.7rem] tracking-[0.08em] text-white">
                <PromoPrazo />
              </span>
            </p>
            <p className="mt-3 text-2xl font-bold leading-tight sm:text-4xl">
              Seu site com {PROMO_NATAL.desconto} até {PROMO_NATAL.fimCurto}
            </p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["Landing page", "landing"],
                  ["Site institucional", "institucional"],
                  ["Site Premium", "premium"],
                ] as const
              ).map(([nome, chave]) => (
                <li key={chave} className="rounded-2xl bg-black/25 px-4 py-3">
                  <span className="block text-sm text-white/80">{nome}</span>
                  <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
                    <s className="text-sm text-white/70 decoration-white/80">{PROMO_NATAL.precos[chave].de}</s>
                    <strong className="text-2xl font-black text-[var(--color-primary)]">
                      {PROMO_NATAL.precos[chave].por}
                    </strong>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-white/85">
              <span>
                A partir de {PROMO_NATAL.inicioPrecoNovo}, os preços sobem. Garanta o valor de Natal fechando até{" "}
                {PROMO_NATAL.fimCurto}.
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                Ver preços de Natal
                <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
              </span>
            </p>
          </a>
        </section>

        {/* exemplos */}
        <section id="exemplos" className="scroll-mt-20 border-t border-[var(--color-border)] py-16 sm:py-20">
          <p className={rotulo}>Exemplos</p>
          <h2 className={h2}>Veja como pode ficar o seu</h2>
          <div className="mt-10">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-[var(--color-primary)] px-2.5 py-0.5 text-xs font-bold text-black">
                Novo
              </span>
              Sites para mexer
            </p>
            <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted)]">
              O cliente toca, arrasta e brinca com a sua marca. São empresas fictícias; o efeito a gente cria para o seu
              negócio.
            </p>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {INTERATIVOS.map((e) => (
                <Link
                  key={e.slug}
                  href={`/exemplos/${e.slug}`}
                  className="group overflow-hidden rounded-3xl border border-[var(--color-primary)]/60 bg-[var(--color-surface)] transition-colors hover:border-[var(--color-primary)] md:last:odd:col-span-2"
                >
                  <div className="relative aspect-[8/5] overflow-hidden md:group-last:group-odd:aspect-video">
                    <Image
                      src={`/modelos/${e.slug}/capa.webp`}
                      alt={e.alt}
                      width={1440}
                      height={900}
                      sizes="(min-width: 768px) 50vw, 100vw"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 p-5">
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">{e.ramo}</p>
                      <p className="mt-1 text-lg font-semibold">{e.nome}</p>
                      <p className="mt-1 text-sm text-[var(--color-muted)]">{e.efeito}</p>
                    </div>
                    <ArrowRight
                      size={20}
                      aria-hidden="true"
                      className="shrink-0 text-[var(--color-primary)] transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-14">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-[var(--color-primary)] px-2.5 py-0.5 text-xs font-bold text-black">
                Destaque
              </span>
              Sites <span className="premium-brilho">Premium</span>
            </p>
            <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted)]">
              Prévias Premium que fiz para negócios de Porto Alegre, com animações e visual próprio. Abra e veja no
              celular.
            </p>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {DESTAQUES.map((d) => (
                <Link
                  key={d.href}
                  href={d.href}
                  className="group overflow-hidden rounded-3xl border border-[var(--color-primary)]/60 bg-[var(--color-surface)] transition-colors hover:border-[var(--color-primary)]"
                >
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Image
                      src={d.foto.src}
                      alt={d.foto.alt}
                      width={d.foto.w}
                      height={d.foto.h}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-[var(--color-primary)] px-3 py-1 text-xs font-semibold text-black">
                      Premium
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 p-5">
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">{d.ramo}</p>
                      <p className="mt-1 text-lg font-semibold">{d.nome}</p>
                    </div>
                    <ArrowRight
                      size={20}
                      aria-hidden="true"
                      className="text-[var(--color-primary)] transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
          <p className="mt-14 max-w-2xl text-[var(--color-muted)]">
            Mais {EXEMPLOS.length + 1} sites de exemplo, de empresas fictícias, em ramos diferentes. Clique para abrir e navegar como se fosse o seu cliente.
          </p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {EXEMPLOS.map((s) => (
              <Link
                key={s.slug}
                href={`/exemplos/${s.slug}`}
                className="group overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors hover:border-[var(--color-primary)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={s.fotos.hero.src}
                    alt={s.fotos.hero.alt}
                    width={s.fotos.hero.largura}
                    height={s.fotos.hero.altura}
                    sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 p-5">
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
                      {NOME_SEGMENTO[s.segmento]}
                    </p>
                    <p className="mt-1 text-lg font-semibold">{s.nome}</p>
                  </div>
                  <ArrowRight
                    size={20}
                    aria-hidden="true"
                    className="text-[var(--color-primary)] transition-transform group-hover:translate-x-1"
                  />
                </div>
              </Link>
            ))}
            <Link
              href="/exemplos/premium-bar"
              className="group overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors hover:border-[var(--color-primary)]"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src="/modelos/premium-bar/hero.webp"
                  alt="Balcão de bar com garrafas e taças sob luz baixa"
                  width={2200}
                  height={1467}
                  sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-4 top-4 rounded-full bg-[var(--color-primary)] px-3 py-1 text-xs font-semibold text-black">
                  Premium
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 p-5">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">Bar e restaurante</p>
                  <p className="mt-1 text-lg font-semibold">Casa Latão</p>
                </div>
                <ArrowRight
                  size={20}
                  aria-hidden="true"
                  className="text-[var(--color-primary)] transition-transform group-hover:translate-x-1"
                />
              </div>
            </Link>
          </div>
        </section>

        {/* pacotes */}
        <section id="precos" className="scroll-mt-20 border-t border-[var(--color-border)] py-16 sm:py-20">
          <p className={rotulo}>Preços · {PROMO_NATAL.nome}</p>
          <h2 className={h2}>Preço fechado, sem surpresa</h2>
          <p className="mt-4 max-w-2xl text-[var(--color-muted)]">
            Feche até {PROMO_NATAL.fimCurto} e pague o preço de Natal. A partir de {PROMO_NATAL.inicioPrecoNovo}, vale o
            preço cheio.
          </p>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PACOTES.map((p) => (
              <div
                key={p.nome}
                className={`flex flex-col rounded-3xl border p-7 ${
                  p.destaque
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)]/[0.06]"
                    : "border-[var(--color-border)] bg-[var(--color-surface)]"
                }`}
              >
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">{p.tipo}</p>
                <h3 className="mt-1 text-xl font-bold">{p.nome}</h3>
                {p.promo ? (
                  <PrecoNatal chave={p.promo} nota={p.nota} />
                ) : (
                  <p className="mt-5 text-4xl font-bold tracking-tight">
                    {p.preco}
                    <span className="ml-2 text-sm font-normal text-[var(--color-muted)]">{p.nota}</span>
                  </p>
                )}
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {p.itens.map((i) => (
                    <li key={i} className="flex gap-2.5">
                      <Check size={18} aria-hidden="true" className="mt-0.5 flex-none text-[var(--color-primary)]" />
                      {i}
                    </li>
                  ))}
                </ul>
                <a
                  href={wa(p.promo ? textoPromo(p.nome, p.promo) : `Olá, Gabriel! Tenho interesse no pacote ${p.nome} (${p.preco}).`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-8 ${p.destaque ? botaoAmarelo : botaoLinha}`}
                >
                  Quero este
                </a>
              </div>
            ))}
          </div>
          <div className="premium-card mt-5">
            <div className="premium-card-inner grid gap-8 p-7 lg:grid-cols-[1fr_1.4fr] lg:p-9">
              <div className="relative flex flex-col">
                <p className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
                  {PREMIUM.tipo}
                  <span className="rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.1em] text-black">
                    Novo
                  </span>
                </p>
                <h3 className="mt-1 text-xl font-bold">
                  Site <span className="premium-brilho">Premium</span>
                </h3>
                <PrecoNatal chave="premium" nota="pagamento único" />
                <p className="mt-3 max-w-sm text-sm text-[var(--color-muted)]">
                  Para quem quer chamar atenção: um site com movimento e uma identidade só sua, que não parece modelo
                  pronto.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a
                    href={wa(textoPromo(PREMIUM.nome, "premium"))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={botaoAmarelo}
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    Quero o Premium
                  </a>
                  <Link href="/exemplos/premium" className={botaoLinha}>
                    Ver exemplo Premium
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link href="/exemplos/premium-bar" className={botaoLinha}>
                    Exemplo para bar e restaurante
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <ul className="relative grid content-start gap-3 text-sm sm:grid-cols-2">
                {PREMIUM.itens.map((i) => (
                  <li key={i} className="flex gap-2.5">
                    <Check size={18} aria-hidden="true" className="mt-0.5 flex-none text-[var(--color-primary)]" />
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-5 grid gap-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 lg:grid-cols-[1fr_1.6fr] lg:p-9">
            <div className="flex flex-col">
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">{SISTEMA.tipo}</p>
              <h3 className="mt-1 text-xl font-bold">{SISTEMA.nome}</h3>
              <p className="mt-5 text-4xl font-bold tracking-tight">
                Sob orçamento
              </p>
              <p className="mt-3 max-w-sm text-sm text-[var(--color-muted)]">
                Para quem precisa de mais que um site: um sistema completo para receber pedidos, montar orçamentos e
                organizar o negócio. Orçamento grátis, com preço e prazo fechados antes de começar.
              </p>
              <a
                href={wa(`Olá, Gabriel! Quero um orçamento para um ${SISTEMA.nome}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-8 self-start ${botaoAmarelo}`}
              >
                <MessageCircle size={18} aria-hidden="true" />
                Pedir orçamento grátis
              </a>
            </div>
            <ul className="grid content-start gap-3 text-sm sm:grid-cols-2">
              {SISTEMA.itens.map((i) => (
                <li key={i} className="flex gap-2.5">
                  <Check size={18} aria-hidden="true" className="mt-0.5 flex-none text-[var(--color-primary)]" />
                  {i}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-6 text-sm text-[var(--color-muted)]">
            Domínio .com.br à parte: cerca de R$ 40 por ano, pago direto no Registro.br, no seu nome. Pagamento por
            Pix, 50% para começar e 50% na entrega.
            <PromoGarantia />
          </p>
        </section>

        {/* incluso */}
        <section className="border-t border-[var(--color-border)] py-16 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <p className={rotulo}>Em todo site</p>
              <h2 className={h2}>O que vem incluído</h2>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {INCLUSO.map((i) => (
                <li key={i} className="flex gap-3 rounded-2xl border border-[var(--color-border)] p-4 text-sm">
                  <Check size={18} aria-hidden="true" className="mt-0.5 flex-none text-[var(--color-primary)]" />
                  {i}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* como funciona */}
        <section className="border-t border-[var(--color-border)] py-16 sm:py-20">
          <p className={rotulo}>Como funciona</p>
          <h2 className={h2}>Simples, em 3 passos</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--color-primary)] font-bold text-black">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-lg font-bold">{p.titulo}</h3>
                <p className="mt-2 text-sm text-[var(--color-muted)]">{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* perguntas */}
        <section className="border-t border-[var(--color-border)] py-16 sm:py-20">
          <p className={rotulo}>Dúvidas</p>
          <h2 className={h2}>Perguntas frequentes</h2>
          <div className="mt-10 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {PERGUNTAS.map((q) => (
              <details key={q.p} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q.p}
                  <span
                    aria-hidden="true"
                    className="text-2xl leading-none text-[var(--color-primary)] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl text-sm text-[var(--color-muted)]">{q.r}</p>
              </details>
            ))}
          </div>
        </section>

        {/* quem faz + cta */}
        <section className="border-t border-[var(--color-border)] py-16 sm:py-20">
          <div className="grid items-center gap-10 rounded-3xl bg-[var(--color-primary)] p-8 text-black sm:p-12 lg:grid-cols-[auto_1fr]">
            <Image
              src="/fotosite.png"
              alt="Gabriel de Souza"
              width={160}
              height={160}
              className="h-32 w-32 rounded-full object-cover ring-4 ring-black/10"
            />
            <div>
              <h2 className="heading-flat text-3xl font-bold tracking-tight sm:text-4xl">
                Quem faz o seu site: Gabriel de Souza
              </h2>
              <p className="mt-3 max-w-2xl">
                Desenvolvedor full stack em Porto Alegre, Lead Full Stack na Rezervo e fundador da GSEC. Eu cuido
                do seu site do começo ao fim.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={WA_GERAL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-bold text-[var(--color-primary)] transition-transform active:scale-[0.98]"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  Chamar no WhatsApp
                </a>
                <Link
                  href="/"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-black/30 px-6 py-3 text-sm font-semibold"
                >
                  Ver meu portfólio
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border)]">
        <div className="mx-auto flex w-[min(72rem,100%-2.5rem)] flex-wrap items-center justify-between gap-4 py-8 text-sm text-[var(--color-muted)]">
          <Link href="/" className="inline-flex items-center gap-2 hover:text-[var(--color-primary)]">
            <ArrowLeft size={16} aria-hidden="true" />
            souzzagabe.com.br
          </Link>
          <span>© {new Date().getFullYear()} Gabriel de Souza · Porto Alegre, atendendo todo o Brasil</span>
          <Link href="/politica-de-cookies" className="hover:text-[var(--color-primary)]">
            Política de cookies
          </Link>
        </div>
      </footer>
    </>
  );
}
