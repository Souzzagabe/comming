"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Renderiza os filhos só nas páginas públicas: o /admin não mostra aviso de cookies nem mede visitas. */
export default function SiteOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
