import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, readAuthConfig, verifySessionToken } from "./session";

/** Uso em páginas (server components): redireciona para o login se não houver sessão válida. */
export async function requireAdmin(): Promise<void> {
  if (!(await hasAdminSession())) redirect("/admin/login");
}

export async function hasAdminSession(): Promise<boolean> {
  // ler os cookies primeiro garante renderização dinâmica mesmo sem as variáveis ADMIN_* no build
  const jar = await cookies();
  const state = readAuthConfig();
  if (!state.ok) return false;
  return verifySessionToken(state.config, jar.get(SESSION_COOKIE)?.value);
}

function bearerToken(req: NextRequest): string | undefined {
  const match = /^Bearer\s+([A-Za-z0-9_.-]+)$/i.exec(req.headers.get("authorization") ?? "");
  return match?.[1];
}

/** Uso em route handlers: aceita o cookie da sessão ou `Authorization: Bearer <jwt>`. */
export function isAdminRequest(req: NextRequest): boolean {
  const state = readAuthConfig();
  if (!state.ok) return false;
  const { config } = state;
  return (
    verifySessionToken(config, req.cookies.get(SESSION_COOKIE)?.value) ||
    verifySessionToken(config, bearerToken(req))
  );
}
