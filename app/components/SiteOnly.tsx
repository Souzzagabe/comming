"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";

/**
 * Renderiza os filhos só nas páginas do portfólio: o /admin e os sites de negócio (/demo e
 * /exemplos, que imitam o site de outra empresa) não mostram aviso de cookies nem medem visitas.
 *
 * Olha a pasta da página, e não o endereço: nome.souzzagabe.com.br mostra /demo/<slug> com o
 * endereço "/", e pelo endereço pareceria a página inicial.
 */
const FORA = ["admin", "demo", "exemplos"];

export default function SiteOnly({ children }: { children: ReactNode }) {
  const pasta = useSelectedLayoutSegment();
  if (pasta && FORA.includes(pasta)) return null;
  return <>{children}</>;
}
