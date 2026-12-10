/** Utilitários de requisição usados pelas rotas públicas e do admin. */

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

export function requestHost(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return (forwarded || headers.get("host") || "").toLowerCase();
}

/**
 * Se o navegador enviou Origin, ele precisa bater com o host do site.
 * Sem Origin (ferramentas, alguns navegadores) deixa passar; o cookie SameSite=Strict
 * continua protegendo as rotas do admin.
 */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return true;
  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  const allowed = [headers.get("host"), headers.get("x-forwarded-host")]
    .filter((value): value is string => Boolean(value))
    .flatMap((value) => value.split(",").map((part) => part.trim().toLowerCase()));
  return allowed.includes(originHost);
}

/** Lê o corpo até `maxBytes`. Retorna null se passar do limite (sem carregar tudo na memória). */
export async function readTextLimited(req: Request, maxBytes: number): Promise<string | null> {
  const reader = req.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
