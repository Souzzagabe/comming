import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { increment } from "@/lib/security/ratelimit";
import { clientIp, isSameOrigin } from "@/lib/security/request";

const MAX_PER_IP = 5;
const WINDOW_MS = 10 * 60_000;
const MAX_LENGTH = { name: 120, email: 200, subject: 200, message: 5000 } as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req.headers)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }
  if ((await increment(`contact:${clientIp(req.headers)}`, WINDOW_MS)) > MAX_PER_IP) {
    return NextResponse.json(
      { code: "RATE_LIMITED", error: "Muitas mensagens em pouco tempo. Tente mais tarde." },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Corpo da solicitação inválido." }, { status: 400 });
  }

  if (!isRecord(payload)) {
    return NextResponse.json({ error: "Corpo da solicitação inválido." }, { status: 400 });
  }

  const { website } = payload;
  if (typeof website === "string" && website.trim()) {
    return NextResponse.json({ success: true });
  }
  if (website !== undefined && typeof website !== "string") {
    return NextResponse.json({ error: "Corpo da solicitação inválido." }, { status: 400 });
  }

  const { name, email, subject, message, captchaToken, humanConfirmed } = payload;
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof subject !== "string" ||
    typeof message !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !subject.trim() ||
    !message.trim()
  ) {
    return NextResponse.json({ error: "Campos obrigatórios faltando." }, { status: 400 });
  }
  if (
    name.length > MAX_LENGTH.name ||
    email.length > MAX_LENGTH.email ||
    subject.length > MAX_LENGTH.subject ||
    message.length > MAX_LENGTH.message ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return NextResponse.json({ error: "Campos inválidos." }, { status: 400 });
  }

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  const captchaResponse = typeof captchaToken === "string" ? captchaToken : "";
  if (!turnstileSecret && humanConfirmed !== true) {
    return NextResponse.json(
      { code: "HUMAN_VERIFICATION_REQUIRED", error: "Confirme a verificação antes de enviar." },
      { status: 400 },
    );
  }
  if (turnstileSecret && !captchaResponse) {
    return NextResponse.json(
      { code: "CAPTCHA_REQUIRED", error: "Conclua a verificação antes de enviar." },
      { status: 400 },
    );
  }
  if (!turnstileSecret && captchaResponse) {
    return NextResponse.json(
      { code: "CAPTCHA_UNAVAILABLE", error: "Verificação antispam não configurada." },
      { status: 503 },
    );
  }

  if (!turnstileSecret) {
    return sendContactMessage(name, email, subject, message);
  }

  let verificationResponse: Response;
  try {
    verificationResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret: turnstileSecret, response: captchaResponse }),
        cache: "no-store",
      },
    );
  } catch {
    return NextResponse.json(
      { code: "CAPTCHA_UNAVAILABLE", error: "Não foi possível validar a verificação." },
      { status: 502 },
    );
  }

  let verification: unknown;
  try {
    verification = await verificationResponse.json();
  } catch {
    return NextResponse.json(
      { code: "CAPTCHA_UNAVAILABLE", error: "Resposta inválida do serviço de verificação." },
      { status: 502 },
    );
  }

  // Chaves de teste da Cloudflare respondem sem action e com hostname "example.com".
  // Só aceitas fora de produção (next dev), para testar o formulário localmente.
  const testingKey =
    process.env.NODE_ENV !== "production" &&
    isRecord(verification) &&
    isRecord(verification.metadata) &&
    verification.metadata.result_with_testing_key === true;

  if (
    !verificationResponse.ok ||
    !isRecord(verification) ||
    verification.success !== true ||
    (!testingKey &&
      (verification.hostname !== req.nextUrl.hostname || verification.action !== "contact"))
  ) {
    return NextResponse.json(
      { code: "CAPTCHA_INVALID", error: "Verificação inválida. Tente novamente." },
      { status: 403 },
    );
  }

  return sendContactMessage(name, email, subject, message);
}

async function sendContactMessage(name: string, email: string, subject: string, message: string) {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return NextResponse.json({ error: "Envio de mensagens não configurado." }, { status: 503 });
  }

  const resend = new Resend(resendApiKey);
  const safeName = escapeHtml(name.trim());
  const safeEmail = escapeHtml(email.trim());
  const safeSubject = escapeHtml(subject.trim());
  const safeMessage = escapeHtml(message.trim());

  const { error } = await resend.emails.send({
    from: "Portfolio Contact <onboarding@resend.dev>",
    to: "gabweb95@gmail.com",
    replyTo: email.trim(),
    subject: `[Portfolio] ${subject.trim().replace(/[\r\n]+/g, " ")}`,
    text: `Nome: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
        <h2 style="color:#00C8FF;margin-bottom:8px">Nova mensagem do portfólio</h2>
        <hr style="border-color:#1A3548;margin-bottom:20px"/>
        <p><strong>Nome:</strong> ${safeName}</p>
        <p><strong>Email:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
        <p><strong>Assunto:</strong> ${safeSubject}</p>
        <hr style="border-color:#1A3548;margin:20px 0"/>
        <p style="white-space:pre-line">${safeMessage}</p>
      </div>
    `,
  });

  if (error) {
    console.error("Falha ao enviar contato pelo Resend:", error.message);
    return NextResponse.json({ code: "SEND_FAILED", error: "Falha ao enviar." }, { status: 502 });
  }

  return NextResponse.json({ success: true });
}
