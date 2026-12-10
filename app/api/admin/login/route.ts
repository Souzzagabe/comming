import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  checkCredentials,
  createSessionToken,
  readAuthConfig,
  safeNextPath,
} from "@/lib/auth/session";
import { appendEvents } from "@/lib/observability/store";
import { increment, peek, reset } from "@/lib/security/ratelimit";
import { clientIp, isSameOrigin } from "@/lib/security/request";

/**
 * Login do admin. Dois modos, escolhidos pelo Content-Type:
 *  - formulário (padrão do navegador): grava o JWT em cookie HttpOnly e redireciona;
 *  - application/json: devolve `{ access_token, token_type: "Bearer", expires_in }`, para integrações.
 */

const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES_PER_IP = 5;
const MAX_FAILURES_GLOBAL = 50;
const FAILURE_DELAY_MS = 600;
const NO_STORE = { "Cache-Control": "no-store" };

type Failure = "credenciais" | "bloqueado" | "config";
const FAILURE_STATUS: Record<Failure, number> = { credenciais: 401, bloqueado: 429, config: 503 };

/** Redirecionamento 303 com Location relativo: funciona atrás de proxy sem depender do host. */
function see(location: string) {
  return new NextResponse(null, { status: 303, headers: { Location: location, ...NO_STORE } });
}

function reject(asJson: boolean, failure: Failure) {
  if (!asJson) return see(`/admin/login?erro=${failure}`);
  return NextResponse.json(
    { error: failure },
    { status: FAILURE_STATUS[failure], headers: NO_STORE },
  );
}

function text(value: unknown): string {
  return typeof value === "string" ? value.slice(0, 200) : "";
}

async function audit(outcome: "ok" | "fail" | "locked") {
  await appendEvents([{ t: Date.now(), k: "auth", o: outcome }]);
}

async function readCredentials(
  req: NextRequest,
  asJson: boolean,
): Promise<{ user: string; password: string; next: string } | null> {
  try {
    if (asJson) {
      const body: unknown = await req.json();
      if (typeof body !== "object" || body === null) return null;
      const record = body as Record<string, unknown>;
      return { user: text(record.user), password: text(record.password), next: "/admin" };
    }
    const form = await req.formData();
    return {
      user: text(form.get("user")),
      password: text(form.get("password")),
      next: safeNextPath(text(form.get("next"))),
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req.headers)) return new NextResponse(null, { status: 403, headers: NO_STORE });

  const asJson = (req.headers.get("content-type") ?? "").toLowerCase().includes("application/json");

  const auth = readAuthConfig();
  if (!auth.ok) return reject(asJson, "config");

  const ipKey = `login:${clientIp(req.headers)}`;
  const [ipFailures, globalFailures] = await Promise.all([peek(ipKey), peek("login:global")]);
  if (ipFailures >= MAX_FAILURES_PER_IP || globalFailures >= MAX_FAILURES_GLOBAL) {
    // um registro por minuto: um atacante não pode encher o arquivo do dia com tentativas bloqueadas
    if ((await increment("login:locked-audit", 60_000)) === 1) await audit("locked");
    return reject(asJson, "bloqueado");
  }

  const credentials = await readCredentials(req, asJson);
  if (!credentials || !checkCredentials(auth.config, credentials.user, credentials.password)) {
    await Promise.all([increment(ipKey, WINDOW_MS), increment("login:global", WINDOW_MS)]);
    await new Promise((resolve) => setTimeout(resolve, FAILURE_DELAY_MS));
    await audit("fail");
    return reject(asJson, "credenciais");
  }

  await reset(ipKey);
  await audit("ok");
  const token = createSessionToken(auth.config);

  if (asJson) {
    return NextResponse.json(
      { access_token: token, token_type: "Bearer", expires_in: SESSION_TTL_SECONDS },
      { headers: NO_STORE },
    );
  }

  const response = see(credentials.next);
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}
