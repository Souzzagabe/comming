import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Sessão do admin em JWT padrão (RFC 7519), assinado com HS256 (HMAC-SHA256), sem dependências.
 *
 *   header:  { "alg": "HS256", "typ": "JWT" }
 *   payload: { iss, aud, sub, iat, nbf, exp, jti }   (datas em segundos, como manda o padrão)
 *
 * No navegador o token vai em cookie HttpOnly (não fica acessível ao JavaScript da página). Clientes
 * de API podem usar o mesmo token em `Authorization: Bearer <jwt>`.
 * A chave de assinatura mistura ADMIN_SESSION_SECRET com usuário e senha, então trocar a senha ou o
 * segredo invalida todos os tokens já emitidos.
 */

export const SESSION_COOKIE = "gs_admin_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

export const JWT_ISSUER = "gs-portfolio";
export const JWT_AUDIENCE = "gs-admin";
const MAX_TOKEN_LENGTH = 1024;
const CLOCK_SKEW_SECONDS = 60;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

export interface AuthConfig {
  user: string;
  password: string;
  secret: string;
}

export type AuthConfigState =
  | { ok: true; config: AuthConfig }
  | { ok: false; reason: "missing" | "weak_secret" | "weak_password" };

export const MIN_PASSWORD_LENGTH = 12;
export const MIN_SECRET_LENGTH = 32;

type Env = Record<string, string | undefined>;

/** Falha fechada: sem as três variáveis (e com força mínima), o login fica desativado. */
export function readAuthConfig(env: Env = process.env): AuthConfigState {
  const user = env.ADMIN_USER?.trim() ?? "";
  const password = env.ADMIN_PASSWORD ?? "";
  const secret = env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (!user || !password || !secret) return { ok: false, reason: "missing" };
  if (secret.length < MIN_SECRET_LENGTH) return { ok: false, reason: "weak_secret" };
  if (password.length < MIN_PASSWORD_LENGTH) return { ok: false, reason: "weak_password" };
  return { ok: true, config: { user, password, secret } };
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/** Comparação em tempo constante (compara os hashes SHA-256, que têm sempre o mesmo tamanho). */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

export function checkCredentials(config: AuthConfig, user: string, password: string): boolean {
  // as duas comparações sempre rodam, para não revelar qual campo errou pelo tempo de resposta
  const userOk = safeEqual(user.trim(), config.user);
  const passwordOk = safeEqual(password, config.password);
  return userOk && passwordOk;
}

/* ─── JWT HS256 ─── */

function base64urlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function parseBase64urlJson(segment: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function hmac(data: string, key: Buffer | string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

/** Gera um JWT HS256 com os claims informados (a ordem das chaves é mantida). */
export function encodeJwt(claims: object, key: Buffer | string): string {
  const data = `${base64urlJson({ alg: "HS256", typ: "JWT" })}.${base64urlJson(claims)}`;
  return `${data}.${hmac(data, key).toString("base64url")}`;
}

function signingKey(config: AuthConfig): Buffer {
  return createHmac("sha256", config.secret)
    .update(`jwt-v1|${config.user}|${config.password}`)
    .digest();
}

export interface SessionClaims {
  iss: string;
  aud: string;
  sub: string;
  iat: number;
  nbf: number;
  exp: number;
  jti: string;
}

export function createSessionToken(config: AuthConfig, now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const claims: SessionClaims = {
    iss: JWT_ISSUER,
    aud: JWT_AUDIENCE,
    sub: config.user,
    iat,
    nbf: iat,
    exp: iat + SESSION_TTL_SECONDS,
    jti: randomBytes(12).toString("base64url"),
  };
  return encodeJwt(claims, signingKey(config));
}

/**
 * Valida assinatura e claims. Aceita somente HS256 (rejeita "none" e qualquer outro algoritmo),
 * confere emissor, audiência, assunto e as datas exp, nbf e iat.
 */
export function readSessionClaims(
  config: AuthConfig,
  token: string | undefined,
  now = Date.now(),
): SessionClaims | null {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts.every((part) => BASE64URL.test(part))) return null;
  const [headerPart, payloadPart, signaturePart] = parts;

  const header = parseBase64urlJson(headerPart);
  if (!header || header.alg !== "HS256" || (header.typ !== undefined && header.typ !== "JWT")) {
    return null;
  }

  const expected = hmac(`${headerPart}.${payloadPart}`, signingKey(config));
  const received = Buffer.from(signaturePart, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;

  const payload = parseBase64urlJson(payloadPart);
  if (!payload) return null;
  const { iss, aud, sub, iat, nbf, exp, jti } = payload;
  if (iss !== JWT_ISSUER || aud !== JWT_AUDIENCE || sub !== config.user) return null;
  if (typeof iat !== "number" || typeof nbf !== "number" || typeof exp !== "number") return null;
  if (typeof jti !== "string") return null;

  const seconds = Math.floor(now / 1000);
  if (exp <= seconds || iat > seconds + CLOCK_SKEW_SECONDS || nbf > seconds + CLOCK_SKEW_SECONDS) {
    return null;
  }
  return { iss, aud, sub, iat, nbf, exp, jti };
}

export function verifySessionToken(
  config: AuthConfig,
  token: string | undefined,
  now = Date.now(),
): boolean {
  return readSessionClaims(config, token, now) !== null;
}

/** Só aceita caminhos internos do admin como destino pós-login (evita open redirect). */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/admin";
  if (!value.startsWith("/admin") || value.startsWith("//") || value.includes("\\")) return "/admin";
  if (value.startsWith("/admin/login") || value.startsWith("/admin/api")) return "/admin";
  if (value !== "/admin" && !value.startsWith("/admin/") && !value.startsWith("/admin?")) {
    return "/admin";
  }
  return value;
}
