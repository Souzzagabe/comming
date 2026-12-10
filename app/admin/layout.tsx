import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./admin.css";

// Nunca pré-renderizar: tudo aqui depende de sessão e de dados em tempo real.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Painel | Gabriel de Souza",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-root">{children}</div>;
}
