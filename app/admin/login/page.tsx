import Link from "next/link";
import { redirect } from "next/navigation";
import { hasAdminSession } from "@/lib/auth/guard";
import { readAuthConfig, safeNextPath } from "@/lib/auth/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const MESSAGES: Record<string, string> = {
  credenciais: "Usuário ou senha incorretos.",
  bloqueado: "Muitas tentativas seguidas. Aguarde 15 minutos e tente de novo.",
  config: "O painel ainda não foi configurado no servidor.",
};

export default async function AdminLoginPage({ searchParams }: { searchParams: SearchParams }) {
  if (await hasAdminSession()) redirect("/admin");

  const params = await searchParams;
  const error = typeof params.erro === "string" ? MESSAGES[params.erro] : undefined;
  const next = safeNextPath(typeof params.next === "string" ? params.next : undefined);
  const configured = readAuthConfig().ok;

  return (
    <main className="admin-login">
      <h1>Painel de observabilidade</h1>
      <p className="admin-muted">Acesso restrito.</p>

      {error && (
        <p role="alert" className="admin-alert-box">
          {error}
        </p>
      )}

      {configured ? (
        <form method="post" action="/api/admin/login" className="admin-form">
          <input type="hidden" name="next" value={next} />
          <label htmlFor="admin-user">Usuário</label>
          <input id="admin-user" name="user" type="text" autoComplete="username" required maxLength={200} />
          <label htmlFor="admin-password">Senha</label>
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={200}
          />
          <button type="submit" className="admin-button">
            Entrar
          </button>
        </form>
      ) : (
        <p className="admin-muted">
          Defina ADMIN_USER, ADMIN_PASSWORD (mínimo de 12 caracteres) e ADMIN_SESSION_SECRET (mínimo
          de 32 caracteres) nas variáveis de ambiente do servidor e reinicie o app.
        </p>
      )}

      <p className="admin-back">
        <Link href="/">Voltar ao site</Link>
      </p>
    </main>
  );
}
