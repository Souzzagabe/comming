"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Gift } from "lucide-react";
import { useI18n } from "@/app/contexts/i18n-context";
import { usePrateleira } from "./motion/prateleira";

/** Destino das campanhas e dos botões: a vitrine de exemplos da página de vendas. */
export const EXEMPLOS_HREF = "/sites-para-negocios#exemplos";
const PRECOS_HREF = "/sites-para-negocios#precos";

export type VitrineCard = {
  href: string;
  nome: string;
  /** Chave de `t.sites.segments`. */
  segmento:
    | "barbearia"
    | "estetica"
    | "restaurante"
    | "petshop"
    | "academia"
    | "bar"
    | "hamburgueria"
    | "produto"
    | "churrascaria"
    | "persianas"
    | "roupas";
  thumb: string;
  premium?: boolean;
};

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/**
 * Momento 6 · Vitrine: os sites de exemplo chegam empilhados como um leque de cartas e se
 * espalham na prateleira conforme a rolagem (CSS puro, ver globals.css). Sem suporte ou com
 * movimento reduzido, a prateleira aparece pronta. No celular vira um carrossel com snap.
 */
export default function SitesNegocios({ cards, total }: { cards: VitrineCard[]; total: number }) {
  const { t } = useI18n();
  const s = t.sites;
  const prateleira = useRef<HTMLUListElement>(null);
  usePrateleira(prateleira);
  const segments: Record<VitrineCard["segmento"], string> = s.segments;

  const packages = [
    { name: s.p1_name, price: s.p1_price, was: s.p1_was },
    { name: s.p2_name, price: s.p2_price, was: s.p2_was },
    { name: s.p3_name, price: s.p3_price, was: s.p3_was },
  ];

  const mid = (cards.length - 1) / 2;

  return (
    <section
      id="sites"
      aria-labelledby="sites-title"
      className="vitrine-section section-glow-top relative isolate overflow-clip bg-[var(--color-background)] py-16 sm:py-20 md:py-28"
    >
      <span className="vitrine-ghost" aria-hidden="true">
        R$ 399
      </span>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 md:px-14">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-end lg:gap-16">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <div className="h-px w-8 bg-[var(--color-primary)]" aria-hidden="true" />
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-primary)]">
                {s.label}
              </span>
            </div>
            <h2
              id="sites-title"
              className="max-w-3xl font-black leading-[1.05] tracking-tight text-balance text-[var(--color-foreground)]"
              style={{ fontSize: "clamp(2rem, 4.6vw, 3.5rem)" }}
            >
              {s.title}
            </h2>
            <p className="mt-5 max-w-2xl leading-relaxed text-[var(--color-muted)]">
              {s.description}
            </p>
          </div>

          <div>
            <Link
              href={PRECOS_HREF}
              className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border-2 border-[var(--color-primary)] bg-[linear-gradient(135deg,#7a0a1c_0%,#c8102e_60%,#e0283f_100%)] px-4 py-3 text-sm font-bold text-white shadow-[0_0_40px_-16px_#c8102e]"
            >
              <Gift size={18} aria-hidden="true" className="text-[var(--color-primary)]" />
              <span className="uppercase tracking-[0.12em]">{s.promo_label}</span>
              <span className="font-normal text-white/85">· {s.promo_until}</span>
              <span className="w-full text-xs font-normal text-white/85">{s.promo_note}</span>
            </Link>
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-muted)]">
              {s.packages_label}
            </p>
            <ul className="mt-3 grid gap-2">
              {packages.map((p) => (
                <li
                  key={p.name}
                  className="vitrine-price flex items-baseline justify-between gap-4 rounded-2xl border border-[var(--color-border)] px-4 py-3"
                >
                  <span className="text-sm text-[var(--color-foreground)]">{p.name}</span>
                  <span className="shrink-0 text-right">
                    <span className="mr-2 text-xs text-[var(--color-muted)]">
                      {s.promo_was} <s className="decoration-[#ff4d63] decoration-2">{p.was}</s>
                    </span>
                    <strong className="text-lg font-black text-[var(--color-primary)]">
                      {p.price}
                    </strong>
                    <span className="block text-[11px] text-[var(--color-muted)]">{s.once}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 sm:mt-16">
          <h3 className="text-xl font-bold text-[var(--color-foreground)] sm:text-2xl">
            {s.gallery_title}
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
            {s.gallery_desc.replace("{count}", String(total))}
            {s.gallery_note ? ` ${s.gallery_note}` : ""}
          </p>
        </div>

        <ul ref={prateleira} className="vitrine-shelf mt-8" aria-label={s.gallery_title}>
          {cards.map((card, i) => (
            <li
              key={card.href}
              className="vitrine-item"
              // --k6: distância ao centro na fileira de 6; --k3/--r3: coluna e linha na grade de 3.
              style={vars({ "--k6": i - mid, "--k3": (i % 3) - 1, "--r3": Math.floor(i / 3) })}
            >
              <Link href={card.href} className="vitrine-card group">
                <span className="vitrine-screen">
                  <span className="vitrine-janela">
                    <Image
                      src={card.thumb}
                      alt=""
                      width={480}
                      height={600}
                      sizes="(min-width: 1280px) 13rem, (min-width: 768px) 30vw, 70vw"
                      className="vitrine-img"
                    />
                    <span className="vitrine-brilho" aria-hidden="true" />
                  </span>
                  {card.premium && <span className="vitrine-badge">{s.premium}</span>}
                </span>
                <span className="vitrine-texto flex items-start justify-between gap-2 px-1 pt-3">
                  <span className="min-w-0">
                    <span className="block text-[11px] leading-snug uppercase tracking-[0.12em] text-[var(--color-muted)]">
                      {segments[card.segmento]}
                    </span>
                    <span className="mt-0.5 block leading-snug font-semibold text-[var(--color-foreground)]">
                      {card.nome}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={18}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-[var(--color-primary)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href={EXEMPLOS_HREF}
            className="vitrine-cta group inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--color-primary)] px-7 py-3 text-sm font-bold text-black"
          >
            {s.cta_examples}
            <ArrowRight
              size={16}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
          <Link
            href={PRECOS_HREF}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--color-border)] px-7 py-3 text-sm font-semibold text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            {s.cta_prices}
          </Link>
        </div>
      </div>
    </section>
  );
}
