"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Menu do celular: um <details> comum (abre sem JavaScript) que fecha ao escolher, com Esc ou tocando fora. */
export default function Menu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fecha = () => {
      el.open = false;
    };
    const clique = (ev: MouseEvent) => {
      if (!el.open || !(ev.target instanceof Element)) return;
      if (!el.contains(ev.target) || ev.target.closest("a")) fecha();
    };
    const tecla = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || !el.open) return;
      fecha();
      el.querySelector("summary")?.focus();
    };
    document.addEventListener("click", clique);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("click", clique);
      document.removeEventListener("keydown", tecla);
    };
  }, []);

  return (
    <details ref={ref} className="mz-menu">
      <summary>
        <span className="mz-menu__abre">Menu</span>
        <span className="mz-menu__fecha">Fechar</span>
      </summary>
      <div className="mz-menu__folha">{children}</div>
    </details>
  );
}
