"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { ArrowRight, Briefcase, MapPin } from "lucide-react";
import { useI18n } from "@/app/contexts/i18n-context";

type Lang = "pt" | "en";
type Text = Record<Lang, string>;

type Job = {
  company: string;
  /** Site da empresa (opcional): o nome vira link. */
  url?: string;
  /** Cargo atual: destaca o ponto da linha do tempo. */
  current?: boolean;
  role: Text;
  period: Text;
  kind: Text;
  place: Text;
  summary: Text;
  highlights: Text[];
  stack: string[];
};

/** Dados locais: nenhuma chamada externa (LinkedIn, API ou CMS). */
const JOBS: Job[] = [
  {
    company: "GSEC",
    url: "https://gsec.online",
    current: true,
    role: { pt: "Fundador", en: "Founder" },
    period: { pt: "dez. 2026 — presente", en: "Dec 2026 — present" },
    kind: { pt: "Autônomo", en: "Self-employed" },
    place: { pt: "Porto Alegre · Remoto", en: "Porto Alegre · Remote" },
    summary: {
      pt: "Plataforma de segurança para aplicações web e APIs: a pessoa informa o endereço do site e recebe uma vistoria automática, uma nota de 0 a 100 e, para cada falha, uma explicação simples e um prompt pronto para corrigir com IA.",
      en: "Security platform for web apps and APIs: you enter your site's address and get an automated scan, a 0–100 score and, for each issue, a plain explanation plus a ready-to-use AI prompt to fix it.",
    },
    highlights: [
      {
        pt: "Produto e arquitetura: monorepo em TypeScript com Next.js, React e Tailwind, worker separado para as vistorias e PostgreSQL com Drizzle.",
        en: "Product and architecture: TypeScript monorepo with Next.js, React and Tailwind, a separate scan worker and PostgreSQL with Drizzle.",
      },
      {
        pt: "Motor com mais de 20 checagens passivas (cabeçalhos, TLS, cookies, CORS, chaves expostas, Supabase, Firebase, LGPD) e testes ativos que só rodam após a prova de posse do domínio.",
        en: "Engine with 20+ passive checks (headers, TLS, cookies, CORS, exposed keys, Supabase, Firebase, LGPD) and active tests that only run after domain ownership is verified.",
      },
      {
        pt: "Segurança da própria plataforma: proteção contra SSRF, CSP e HSTS, rate limit e containers endurecidos, com mais de 2.400 testes automatizados.",
        en: "Platform hardening: SSRF protection, CSP and HSTS, rate limiting and hardened containers, backed by 2,400+ automated tests.",
      },
      {
        pt: "Coordeno agentes de IA especializados em frontend, backend, QA, design e conteúdo, com revisão de código e aprovação antes de cada release.",
        en: "I coordinate specialized AI agents for frontend, backend, QA, design and content, with code review and approval before every release.",
      },
    ],
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Drizzle", "Docker", "Caddy"],
  },
  {
    company: "Rezervo",
    current: true,
    role: { pt: "Lead Full Stack Developer", en: "Lead Full Stack Developer" },
    period: { pt: "nov. 2026 — presente", en: "Nov 2026 — present" },
    kind: { pt: "Tempo integral", en: "Full-time" },
    place: { pt: "Porto Alegre · Remoto", en: "Porto Alegre · Remote" },
    summary: {
      pt: "Lidero o produto e a tecnologia da Rezervo, administradora de imóveis para aluguel por temporada: o sistema interno que roda a empresa de ponta a ponta e o painel do investidor.",
      en: "I lead product and technology at Rezervo, a short-term rental management company: the internal system that runs the business end to end and the investor portal.",
    },
    highlights: [
      {
        pt: "Operação: agenda de limpezas, check-in próprio, vistorias, chamados de manutenção, estoque e plantões da equipe.",
        en: "Operations: cleaning schedules, self check-in, inspections, maintenance tickets, inventory and team shifts.",
      },
      {
        pt: "Financeiro: repasses aos proprietários, contas a pagar e a receber, nota fiscal, DRE e conciliação bancária e de cartão.",
        en: "Finance: owner payouts, payables and receivables, invoicing, P&L and bank and card reconciliation.",
      },
      {
        pt: "Integrações com Guesty, Stays, Banco Inter, Asaas, HubSpot, Monday, Google Workspace e Pagar.me.",
        en: "Integrations with Guesty, Stays, Banco Inter, Asaas, HubSpot, Monday, Google Workspace and Pagar.me.",
      },
      {
        pt: "Defino prioridades e regras de negócio e aprovo cada entrega, o que permite entregar em semanas o que antes levaria meses.",
        en: "I set priorities and business rules and approve every delivery, shipping in weeks what used to take months.",
      },
    ],
    stack: ["JavaScript", "Vercel Edge Functions", "Cloudflare D1", "APIs REST", "Webhooks"],
  },
  {
    company: "Target.IT",
    role: { pt: "Desenvolvedor Front-end", en: "Front-end Developer" },
    period: { pt: "jan. 2025 — nov. 2026", en: "Jan 2025 — Nov 2026" },
    kind: { pt: "Tempo integral", en: "Full-time" },
    place: { pt: "Porto Alegre · Híbrido", en: "Porto Alegre · Hybrid" },
    summary: {
      pt: "Interfaces modernas, responsivas e de alta performance com React e Angular, em squads ágeis.",
      en: "Modern, responsive, high-performance interfaces with React and Angular, working in agile squads.",
    },
    highlights: [
      {
        pt: "Componentes reutilizáveis e modulares em arquitetura escalável, reduzindo tempo de desenvolvimento e custo de manutenção.",
        en: "Reusable, modular components on a scalable architecture, cutting development time and maintenance cost.",
      },
      {
        pt: "Testes automatizados com Jest para mais cobertura e estabilidade do código.",
        en: "Automated testing with Jest for better coverage and code stability.",
      },
      {
        pt: "Integrações com APIs e automação de processos internos com RPA, eliminando tarefas manuais repetitivas.",
        en: "API integrations and internal process automation with RPA, removing repetitive manual work.",
      },
      {
        pt: "Trabalho com equipes de design, back-end e produto em ciclos Scrum iterativos.",
        en: "Worked with design, back-end and product teams in iterative Scrum cycles.",
      },
    ],
    stack: ["React", "Angular", "Jest", "RPA", "SQL / NoSQL", "Scrum"],
  },
  {
    company: "Genesis Digital",
    role: { pt: "Desenvolvedor Full Stack", en: "Full Stack Developer" },
    period: { pt: "jun. 2024 — jan. 2025", en: "Jun 2024 — Jan 2025" },
    kind: { pt: "Tempo integral", en: "Full-time" },
    place: { pt: "Porto Alegre · Híbrido", en: "Porto Alegre · Hybrid" },
    summary: {
      pt: "Soluções completas, do front-end à integração com o back-end, atendendo demandas reais de clientes.",
      en: "End-to-end solutions, from front-end to back-end integration, serving real client requirements.",
    },
    highlights: [
      {
        pt: "Interfaces interativas e responsivas com React, TypeScript e JavaScript, compatíveis entre dispositivos e navegadores.",
        en: "Interactive, responsive interfaces with React, TypeScript and JavaScript across devices and browsers.",
      },
      {
        pt: "Back-end em Java com orientação a objetos e integração completa com o front-end.",
        en: "Java back-end with object-oriented design, fully integrated with the front-end.",
      },
      {
        pt: "Sistemas dinâmicos em PHP e WordPress com funcionalidades personalizadas.",
        en: "Dynamic systems in PHP and WordPress with custom features.",
      },
      {
        pt: "Tradução de requisitos de negócio em soluções técnicas escaláveis, com integrações a serviços externos.",
        en: "Turned business requirements into scalable technical solutions, including third-party integrations.",
      },
    ],
    stack: ["React", "TypeScript", "Java", "PHP", "WordPress", "Next.js"],
  },
  {
    company: "Lacrei Saúde",
    role: { pt: "Desenvolvedor Front-end", en: "Front-end Developer" },
    period: { pt: "mar. 2024 — jun. 2024", en: "Mar 2024 — Jun 2024" },
    kind: { pt: "Meio período", en: "Part-time" },
    place: { pt: "Remoto", en: "Remote" },
    summary: {
      pt: "Desenvolvimento e manutenção de aplicações web responsivas e performáticas na área da saúde.",
      en: "Built and maintained responsive, performant web applications in the healthcare space.",
    },
    highlights: [
      {
        pt: "Aplicações com React, Next.js, TypeScript e Styled Components, com interfaces consistentes em todos os dispositivos.",
        en: "Applications with React, Next.js, TypeScript and Styled Components, consistent across all devices.",
      },
      {
        pt: "Correção de bugs, testes e validações que reduziram falhas e deixaram as entregas mais seguras.",
        en: "Bug fixing, testing and validation that reduced failures and made releases safer.",
      },
      {
        pt: "Integrações com APIs para um fluxo de dados eficiente entre front-end e back-end.",
        en: "API integrations for efficient data flow between front-end and back-end.",
      },
    ],
    stack: ["React", "Next.js", "TypeScript", "Styled Components"],
  },
];

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** Luz do hover que segue o cursor dentro do card (só mouse). */
function trackPointer(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  el.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

/** Mesma condição do CSS para o modo "trilho horizontal" (telas largas e altas o bastante). */
const PIN_QUERY =
  "(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)";

export default function Experience() {
  const { locale } = useI18n();
  const lang: Lang = locale === "pt" ? "pt" : "en";
  const isPt = lang === "pt";
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  /*
   * Momento 3: em telas largas a seção fica parada e a experiência corre na horizontal
   * enquanto a pessoa rola na vertical. O movimento é 100% CSS (view-timeline); o JS só
   * mede quanto o trilho precisa andar (--exp-shift) quando o tamanho muda, e leva a
   * rolagem até o cartão que recebe foco pelo teclado.
   */
  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!section || !pin || !track) return;
    const supported = typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()");
    if (!supported) return;
    const query = window.matchMedia(PIN_QUERY);

    const measure = () => {
      if (!query.matches) {
        delete section.dataset.pin;
        section.style.removeProperty("--exp-shift");
        return;
      }
      section.dataset.pin = "on";
      const shift = Math.max(0, track.scrollWidth - pin.clientWidth);
      section.style.setProperty("--exp-shift", `${shift}px`);
    };

    // Teclado: ao focar um link dentro de um cartão, rola até o cartão ficar no centro.
    const onFocus = (event: FocusEvent) => {
      if (section.dataset.pin !== "on") return;
      const card = (event.target as HTMLElement).closest<HTMLElement>("[data-exp-card]");
      if (!card) return;
      const shift = Math.max(0, track.scrollWidth - pin.clientWidth);
      const cardBox = card.getBoundingClientRect();
      const trackBox = track.getBoundingClientRect();
      const centered = cardBox.left - trackBox.left - (pin.clientWidth - cardBox.width) / 2;
      const left = Math.min(shift, Math.max(0, centered));
      const pinTop = pin.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: pinTop + left, behavior: "instant" });
    };

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(track);
    resizeObserver.observe(pin);
    query.addEventListener("change", measure);
    track.addEventListener("focusin", onFocus);
    measure();
    return () => {
      resizeObserver.disconnect();
      query.removeEventListener("change", measure);
      track.removeEventListener("focusin", onFocus);
      delete section.dataset.pin;
      section.style.removeProperty("--exp-shift");
    };
  }, []);

  return (
    <section
      id="experiencia"
      ref={sectionRef}
      aria-labelledby="experiencia-title"
      className="exp-section relative bg-[var(--color-background)]"
    >
      <div
        className="absolute inset-x-0 top-0 h-px"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(to right, transparent, var(--color-border) 30%, var(--color-border) 70%, transparent)",
        }}
      />

      <div ref={pinRef} className="exp-pin">
        <div className="exp-sticky relative py-16 sm:py-20 md:py-32">
          {/* nomes das empresas em letras gigantes, correndo ao contrário (decorativo) */}
          <p className="exp-ghost" aria-hidden="true">
            {JOBS.map((job) => job.company).join(" · ")}
          </p>
          <div
            ref={trackRef}
            className="exp-track relative mx-auto max-w-7xl px-4 sm:px-8 md:px-14"
          >
            <div className="exp-intro about-reveal mb-10 sm:mb-14" style={vars({ "--i": 0 })}>
              <div className="mb-5 flex items-center gap-3">
                <div className="h-px w-8 bg-[var(--color-primary)]" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-primary)]">
                  {isPt ? "Experiência" : "Experience"}
                </span>
              </div>
              <h2
                id="experiencia-title"
                className="title-3d max-w-3xl font-black leading-[1.05] tracking-tight text-balance"
                style={{ fontSize: "clamp(2rem, 4.6vw, 3.5rem)" }}
              >
                {isPt ? "Onde já entreguei" : "Where I've shipped"}
              </h2>
              <ArrowRight size={40} className="exp-intro-arrow" aria-hidden="true" />
            </div>

            <ol className="exp-list relative space-y-5 sm:space-y-6">
              {JOBS.map((job, i) => (
                <li
                  key={job.company}
                  data-exp-card
                  className="exp-item about-reveal relative"
                  style={vars({ "--i": i + 1 })}
                >
                  <span
                    className="experience-dot"
                    data-current={job.current ? "true" : "false"}
                    aria-hidden="true"
                  >
                    <span />
                  </span>

                  <article
                    onPointerMove={trackPointer}
                    className="about-card grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,15rem)_1fr] lg:gap-10"
                  >
                    <header className="space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-primary)]">
                        {job.period[lang]}
                      </p>
                      <h3 className="text-lg font-bold text-[var(--color-foreground)]">
                        {job.url ? (
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-[var(--color-primary)] underline-offset-4 transition-colors hover:text-[var(--color-primary)] focus-visible:text-[var(--color-primary)]"
                          >
                            {job.company}
                            <span className="sr-only">
                              {isPt ? " (abre em nova aba)" : " (opens in a new tab)"}
                            </span>
                          </a>
                        ) : (
                          job.company
                        )}
                      </h3>
                      <p className="flex items-center gap-2 text-sm text-[var(--color-foreground)]/80">
                        <Briefcase size={14} aria-hidden="true" />
                        {job.role[lang]}
                      </p>
                      <p className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
                        <MapPin size={13} aria-hidden="true" />
                        {job.place[lang]} · {job.kind[lang]}
                      </p>
                    </header>

                    <div className="min-w-0">
                      <p className="text-sm leading-relaxed text-[var(--color-foreground)] md:text-base">
                        {job.summary[lang]}
                      </p>

                      <ul className="mt-4 space-y-2.5">
                        {job.highlights.map((item) => (
                          <li
                            key={item.en}
                            className="flex gap-3 text-sm leading-relaxed text-[var(--color-muted)]"
                          >
                            <span
                              className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                              aria-hidden="true"
                            />
                            <span>{item[lang]}</span>
                          </li>
                        ))}
                      </ul>

                      <ul
                        className="mt-5 flex flex-wrap gap-2"
                        aria-label={isPt ? "Tecnologias" : "Technologies"}
                      >
                        {job.stack.map((tech) => (
                          <li
                            key={tech}
                            className="experience-tech rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1 font-mono text-xs text-[var(--color-muted)]"
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </div>
          <div className="exp-progress" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    </section>
  );
}
