import { NextRequest, NextResponse } from "next/server";
import { toStored } from "@/lib/observability/ingest";
import { MAX_BODY_BYTES, parseBatch, parseUserAgent } from "@/lib/observability/sanitize";
import { appendEvents } from "@/lib/observability/store";
import { visitorHash } from "@/lib/observability/visitor";
import { increment } from "@/lib/security/ratelimit";
import { clientIp, isSameOrigin, readTextLimited, requestHost } from "@/lib/security/request";

/**
 * Recebe medições anônimas do navegador (só enviadas depois do "Aceitar" no aviso de cookies).
 * Nunca devolve conteúdo: 204 em sucesso e em falha de gravação, para não expor o estado interno.
 */

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_REQUESTS_PER_MINUTE = 30;

function empty(status: number) {
  return new NextResponse(null, { status, headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req.headers)) return empty(403);

  const ip = clientIp(req.headers);
  if ((await increment(`telemetry:${ip}`, 60_000)) > MAX_REQUESTS_PER_MINUTE) return empty(429);

  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return empty(413);

  let text: string | null;
  try {
    text = await readTextLimited(req, MAX_BODY_BYTES);
  } catch {
    return empty(400);
  }
  if (text === null) return empty(413);

  const events = parseBatch(text, requestHost(req.headers));
  if (events === null) return empty(400);
  if (events.length === 0) return empty(204);

  const userAgent = req.headers.get("user-agent") ?? "";
  const { d, b } = parseUserAgent(userAgent);
  const now = Date.now();
  const v = visitorHash(ip, userAgent, now);

  await appendEvents(
    events.map((event) => toStored(event, { t: now, v, d, b })),
    now,
  );
  return empty(204);
}
