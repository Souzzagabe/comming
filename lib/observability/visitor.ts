import { createHmac, randomBytes } from "node:crypto";

/**
 * Identificador de visitante sem cookie e sem armazenar IP:
 * HMAC(dia + IP + user agent) com sal secreto. Muda todo dia, então não liga visitas de dias
 * diferentes e não pode ser revertido para o IP.
 */
const fallbackSalt = randomBytes(16).toString("hex");

function salt(): string {
  return (
    process.env.OBS_HASH_SALT?.trim() || process.env.ADMIN_SESSION_SECRET?.trim() || fallbackSalt
  );
}

export function visitorHash(ip: string, userAgent: string, now = Date.now()): string {
  const day = new Date(now).toISOString().slice(0, 10);
  return createHmac("sha256", salt()).update(`${day}|${ip}|${userAgent}`).digest("hex").slice(0, 10);
}
