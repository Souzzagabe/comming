"use client";

import {
  Fragment,
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type PointerEvent,
} from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useI18n } from "@/app/contexts/i18n-context";
import { track } from "@/lib/telemetry/client";
import Turnstile, { type TurnstileHandle } from "./Turnstile";

const EMAIL = "gabweb95@gmail.com";
const WHATSAPP_NUMBER = "5551989125407";
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/**
 * Momento 5: as letras do título chegam espalhadas e se montam com a rolagem (CSS puro).
 * O leitor de tela lê o texto inteiro (sr-only); as letras soltas são só visuais.
 * Deslocamentos fixos (pseudoaleatórios) para o servidor e o navegador baterem.
 */
function AssembleText({ text }: { text: string }) {
  let n = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="assemble" aria-hidden="true">
        {text.split(" ").map((word, w) => (
          <Fragment key={`${word}-${w}`}>
            {w > 0 && " "}
            <span className="assemble-word">
              {Array.from(word).map((char, c) => {
                const i = n++;
                const a = Math.sin(i * 12.9898) * 43758.5453;
                const r = a - Math.floor(a);
                return (
                  <span
                    key={c}
                    className="assemble-char"
                    style={vars({
                      "--ax": `${((r - 0.5) * 2.4).toFixed(2)}em`,
                      "--ay": `${(((i * 7) % 5) - 2) * 0.9}em`,
                      "--ar": `${Math.round((r - 0.5) * 140)}deg`,
                      "--ad": `${((i % 9) * 2).toFixed(0)}%`,
                    })}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}

/* text-base no mobile evita o zoom automático do iOS ao focar o campo */
const FIELD =
  "w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3 text-base text-[var(--color-foreground)] transition-colors placeholder:text-[var(--color-muted)] focus:border-[var(--color-primary)]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/25 sm:text-sm";
const LABEL = "mb-2 block text-sm font-medium text-[var(--color-foreground)]/80";

/** Luz do hover que segue o cursor dentro do card (só mouse). */
function trackPointer(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  el.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

type Draft = { name: string; email: string; subject: string; message: string };
type Status = "idle" | "sending" | "done" | "error";

/**
 * "Solicitar orçamento" envia para /api/contact, que confere o Cloudflare Turnstile no servidor
 * e entrega a mensagem no e-mail via Resend. O botão de WhatsApp continua abrindo o app do
 * visitante com a mensagem pronta (não passa pelo servidor). Sem chave do Turnstile configurada
 * (dev local), o formulário usa a confirmação simples e a rota aceita `humanConfirmed`.
 */
export default function Contact() {
  const { t, locale } = useI18n();
  const isPt = locale === "pt";
  const formRef = useRef<HTMLFormElement>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [status, setStatus] = useState<Status>("idle");
  const [captchaToken, setCaptchaToken] = useState("");
  const [humanConfirmed, setHumanConfirmed] = useState(false);
  const [humanError, setHumanError] = useState("");
  const [sendError, setSendError] = useState("");
  const done = status === "done";
  const sending = status === "sending";

  const copy = {
    viaWhatsApp: isPt ? "Enviar pelo WhatsApp" : "Send via WhatsApp",
    wa: isPt ? "Olá, gostaria de um orçamento" : "Hi, I'd like to request a quote",
  };

  const handleToken = useCallback((token: string) => {
    setCaptchaToken(token);
    setHumanError("");
  }, []);
  const handleExpire = useCallback(() => setCaptchaToken(""), []);
  const handleCaptchaError = useCallback(() => {
    setCaptchaToken("");
    setHumanError(t.contact.captcha_unavailable);
  }, [t.contact.captcha_unavailable]);

  function readDraft(): Draft | null {
    const form = formRef.current;
    if (!form) return null;
    if (!form.reportValidity()) return null;
    const data = new FormData(form);
    return {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      subject: String(data.get("subject") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
    };
  }

  /** honeypot: campo invisível que só robôs preenchem */
  function isBot(): boolean {
    const form = formRef.current;
    return Boolean(form && String(new FormData(form).get("website") ?? "") !== "");
  }

  function flagDone() {
    setStatus("done");
    setHumanConfirmed(false);
    setHumanError("");
    setSendError("");
    setCaptchaToken("");
    turnstileRef.current?.reset();
    formRef.current?.reset();
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setStatus("idle"), 6000);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const draft = readDraft();
    if (!draft) return;
    if (isBot()) {
      flagDone();
      return;
    }
    if (TURNSTILE_SITE_KEY ? !captchaToken : !humanConfirmed) {
      setHumanError(t.contact.captcha_required);
      return;
    }

    setStatus("sending");
    setSendError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          website: "",
          captchaToken: TURNSTILE_SITE_KEY ? captchaToken : undefined,
          humanConfirmed: TURNSTILE_SITE_KEY ? undefined : humanConfirmed,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { code?: string } | null;
        throw new Error(body?.code ?? "SEND_FAILED");
      }
      track({ k: "cta", a: "email" });
      flagDone();
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      // o token do Turnstile vale uma vez só: pede uma nova verificação
      setCaptchaToken("");
      turnstileRef.current?.reset();
      setStatus("error");
      setSendError(
        code === "CAPTCHA_UNAVAILABLE" ? t.contact.captcha_unavailable : t.contact.send_error,
      );
    }
  }

  function handleWhatsApp() {
    const draft = readDraft();
    if (!draft) return;
    if (isBot()) return;
    track({ k: "cta", a: "whatsapp" });

    const text = `${draft.subject}\n\n${draft.message}\n\n— ${draft.name} (${draft.email})`;
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <section
      id="contato"
      aria-labelledby="contato-title"
      className="section-glow-top relative scroll-reveal overflow-clip py-16 sm:py-20 md:py-32"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 45% 40% at 18% 70%, color-mix(in srgb, var(--color-primary) 6%, transparent), transparent 70%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)]/30 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-8 md:px-14">
        <div className="contact-reveal" style={vars({ "--i": 0 })}>
          <div className="mb-3 flex items-center gap-3">
            <div
              className="h-px w-8 bg-gradient-to-r from-[var(--color-primary)] to-transparent"
              aria-hidden="true"
            />
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--color-primary)]">
              {t.contact.label}
            </span>
          </div>
          <h2
            id="contato-title"
            className="contact-title title-3d max-w-3xl font-black leading-[1.05] tracking-tight text-balance"
            style={{ fontSize: "clamp(2rem, 4.6vw, 3.5rem)" }}
          >
            <AssembleText text={t.contact.title} />
          </h2>
          <p className="mt-4 max-w-xl text-[var(--color-muted)]">{t.contact.description}</p>
        </div>

        <div className="mt-8 grid gap-6 sm:mt-10 sm:gap-8 lg:grid-cols-5 lg:gap-12">
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            style={vars({ "--i": 1 })}
            className="contact-reveal relative min-w-0 space-y-5 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-colors focus-within:border-[var(--color-primary)]/35 sm:p-6 md:p-8 lg:col-span-3"
          >
            <div className="contact-honeypot" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className={LABEL}>
                  {t.contact.name}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  className={FIELD}
                  placeholder={t.contact.name_placeholder}
                />
              </div>
              <div>
                <label htmlFor="email" className={LABEL}>
                  {t.contact.email}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={FIELD}
                  placeholder={t.contact.email_placeholder}
                />
              </div>
            </div>

            <div>
              <label htmlFor="subject" className={LABEL}>
                {t.contact.subject}
              </label>
              <input
                id="subject"
                name="subject"
                type="text"
                required
                autoComplete="off"
                className={FIELD}
                placeholder={t.contact.subject_placeholder}
              />
            </div>

            <div>
              <label htmlFor="message" className={LABEL}>
                {t.contact.message}
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                className={`${FIELD} min-h-32 resize-y`}
                placeholder={t.contact.message_placeholder}
              />
            </div>

            {TURNSTILE_SITE_KEY ? (
              <Turnstile
                ref={turnstileRef}
                siteKey={TURNSTILE_SITE_KEY}
                action="contact"
                language={isPt ? "pt-br" : "en"}
                label={t.contact.captcha_label}
                onToken={handleToken}
                onExpire={handleExpire}
                onError={handleCaptchaError}
              />
            ) : (
              <label className="contact-human flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3">
                <span className="flex items-center gap-3 text-sm text-[var(--color-foreground)]">
                  <input
                    type="checkbox"
                    checked={humanConfirmed}
                    onChange={(event) => {
                      setHumanConfirmed(event.target.checked);
                      if (event.target.checked) setHumanError("");
                    }}
                    aria-invalid={Boolean(humanError)}
                    aria-describedby={humanError ? "human-error" : undefined}
                    className="size-5 cursor-pointer accent-[var(--color-primary)]"
                  />
                  {t.contact.human_confirmation}
                </span>
                <ShieldCheck
                  size={22}
                  aria-hidden="true"
                  className={
                    humanConfirmed ? "text-[var(--color-primary)]" : "text-[var(--color-muted)]"
                  }
                />
              </label>
            )}

            {humanError && (
              <p id="human-error" className="text-sm text-red-400" role="alert">
                {humanError}
              </p>
            )}

            {sendError && (
              <p className="text-sm text-red-400" role="alert">
                {sendError}
              </p>
            )}

            <p className="text-xs leading-relaxed text-[var(--color-muted)]">{t.contact.hint}</p>

            <p className="sr-only" role="status" aria-live="polite">
              {sending ? t.contact.sending : done ? t.contact.success : ""}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="submit"
                disabled={sending}
                aria-busy={sending}
                className={`magnetic-button group relative flex min-h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-3.5 text-center text-sm font-bold text-black transition-[background-color,box-shadow,transform] hover:shadow-lg hover:shadow-[var(--color-primary)]/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-primary)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:px-8 ${
                  done ? "bg-[#25d366]" : "bg-[var(--color-primary)]"
                }`}
              >
                {done ? t.contact.sent_short : sending ? t.contact.sending_short : t.contact.send}
                {done ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Send
                    size={16}
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={handleWhatsApp}
                className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[#25d366]/40 px-5 py-3 text-sm font-semibold text-[#25d366] transition-colors hover:bg-[#25d366]/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25d366] sm:w-auto sm:px-6"
              >
                <MessageCircle size={16} aria-hidden="true" />
                {copy.viaWhatsApp}
              </button>
            </div>
          </form>

          <div
            className="contact-reveal min-w-0 space-y-5 lg:col-span-2 lg:space-y-6"
            style={vars({ "--i": 2 })}
          >
            <div
              onPointerMove={trackPointer}
              className="about-card space-y-5 p-5 sm:space-y-6 sm:p-6"
            >
              <div className="flex items-start gap-4">
                <div className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10 p-2.5 text-[var(--color-primary)]">
                  <Mail size={20} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">Email</h3>
                  <a
                    href={`mailto:${EMAIL}`}
                    className="break-all text-sm text-[var(--color-muted)] transition-colors hover:text-[var(--color-primary)] focus-visible:text-[var(--color-primary)]"
                  >
                    {EMAIL}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10 p-2.5 text-[var(--color-primary)]">
                  <MapPin size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{t.contact.location_label}</h3>
                  <p className="text-sm text-[var(--color-muted)]">{t.contact.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10 p-2.5 text-[var(--color-primary)]">
                  <Clock size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{t.contact.response_time_label}</h3>
                  <p className="text-sm text-[var(--color-muted)]">{t.contact.response_time}</p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(copy.wa)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-[#25d366]/30 bg-[#25d366]/8 px-5 py-4 font-semibold text-[#25d366] transition-[background-color,transform] hover:bg-[#25d366]/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25d366] motion-safe:hover:-translate-y-0.5"
            >
              <span className="flex items-center gap-3">
                <MessageCircle
                  size={22}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:rotate-12"
                />
                WhatsApp
              </span>
              <ArrowUpRight
                size={18}
                aria-hidden="true"
                className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
