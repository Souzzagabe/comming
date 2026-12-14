"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Renderiza os filhos só nas páginas do portfólio: o /admin e os sites de negócio (/demo e
 * /exemplos, que imitam o site de outra empresa) não mostram aviso de cookies nem medem visitas.
 */
const FORA = ["/admin", "/demo", "/exemplos"];

export default function SiteOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (FORA.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return <>{children}</>;
}
