"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { useI18n } from "@/app/contexts/i18n-context";

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const STACK = ["Next.js", "TypeScript", "PostgreSQL", "Drizzle", "Docker", "Caddy"];

/**
 * Case da GSEC com o vídeo de demonstração (30 s, sem som, legendas na própria imagem).
 * O vídeo só baixa quando chega perto da tela (preload="none") e só toca sozinho
 * se o visitante não pediu movimento reduzido; os controles nativos permitem pausar.
 */
export default function CaseGsec() {
  const { t } = useI18n();
  const c = t.case;
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !("IntersectionObserver" in window)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {
            /* autoplay bloqueado: os controles continuam disponíveis */
          });
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="case"
      aria-labelledby="case-title"
      className="case-section relative scroll-reveal overflow-clip bg-[var(--color-background)] py-16 sm:py-20 md:py-32"
    >
      <div
        className="absolute inset-x-0 top-0 h-px"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(to right, transparent, var(--color-border) 30%, var(--color-border) 70%, transparent)",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 md:px-14 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
        <div className="about-reveal min-w-0" style={vars({ "--i": 0 })}>
          <div className="mb-5 flex items-center gap-3">
            <div className="h-px w-8 bg-[var(--color-primary)]" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-primary)]">
              {c.label}
            </span>
          </div>
          <h2
            id="case-title"
            className="title-3d max-w-2xl font-black leading-[1.05] tracking-tight text-balance"
            style={{ fontSize: "clamp(2rem, 4.6vw, 3.5rem)" }}
          >
            {c.title}
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-[var(--color-muted)]">{c.description}</p>

          <ul className="mt-6 space-y-3">
            {[c.point1, c.point2, c.point3, c.point4].map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm leading-relaxed">
                <Check
                  size={18}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-[var(--color-primary)]"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label={c.stack_label}>
            {STACK.map((tech) => (
              <li
                key={tech}
                className="rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1 font-mono text-xs text-[var(--color-muted)]"
              >
                {tech}
              </li>
            ))}
          </ul>

          <a
            href="https://gsec.online"
            target="_blank"
            rel="noopener"
            className="group mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-bold text-black transition-[box-shadow,transform] hover:shadow-lg hover:shadow-[var(--color-primary)]/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-primary)] active:scale-[0.98]"
          >
            {c.cta}
            <ArrowUpRight
              size={16}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
            <span className="sr-only">{c.new_tab}</span>
          </a>
        </div>

        {/* Momento 4: um portal amarelo abre atrás do celular, que sobe deitado e se endireita
            conforme a rolagem; "GSEC" gigante passa ao fundo (decorativo, CSS puro). */}
        <div className="case-stage relative mx-auto w-full max-w-[300px] sm:max-w-[320px]">
          <div className="case-portal" aria-hidden="true">
            <span className="case-ghost">GSEC</span>
          </div>
          <figure className="case-phone about-reveal relative w-full" style={vars({ "--i": 1 })}>
            <div className="overflow-hidden rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-card)] p-2 shadow-2xl shadow-black/60">
              <video
                ref={videoRef}
                className="block aspect-[9/16] w-full rounded-[1.5rem] bg-black object-cover"
                src="/cases/gsec-demo.mp4"
                poster="/cases/gsec-demo-poster.webp"
                width={720}
                height={1280}
                muted
                loop
                playsInline
                controls
                preload="none"
                aria-label={c.video_label}
                aria-describedby="case-video-desc"
              />
            </div>
            <figcaption
              id="case-video-desc"
              className="mt-3 text-center text-xs leading-relaxed text-[var(--color-muted)]"
            >
              {c.video_caption}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
