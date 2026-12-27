"use client";

import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { PROMO_NATAL } from "../_modelo/promocao";

const DIA = 24 * 60 * 60 * 1000;

/** Dias que faltam (null antes de montar, para o HTML estático e o do navegador baterem). */
function useDiasRestantes() {
  const [dias, setDias] = useState<number | null>(null);
  useEffect(() => {
    const calcular = () => setDias(Math.ceil((new Date(PROMO_NATAL.fim).getTime() - Date.now()) / DIA));
    calcular();
    const id = window.setInterval(calcular, 60 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);
  return dias;
}

/** "Termina em 9 dias", "Último dia" ou, antes de montar, "até 31/12". */
export function PromoPrazo({ className = "" }: { className?: string }) {
  const dias = useDiasRestantes();
  let texto = `até ${PROMO_NATAL.fimCurto}`;
  if (dias !== null && dias > 1) texto = `até ${PROMO_NATAL.fimCurto} · faltam ${dias} dias`;
  if (dias === 1) texto = "último dia";
  return <span className={className}>{texto}</span>;
}

/** O que garante o preço da promoção (decisão do Gabriel em 27/12/2026). Some depois do prazo. */
export function PromoGarantia() {
  const dias = useDiasRestantes();
  if (dias !== null && dias <= 0) return null;
  return <> O preço de Natal vale para quem pagar os primeiros 50% até {PROMO_NATAL.fimCurto}.</>;
}

/** Faixa de Natal que fica presa no topo junto com o menu. Some sozinha depois do prazo. */
export function PromoFaixa({ href = "#precos" }: { href?: string }) {
  const dias = useDiasRestantes();
  if (dias !== null && dias <= 0) return null;
  return (
    <a
      href={href}
      className="promo-faixa block bg-[#c8102e] text-white transition-colors hover:bg-[#a50d26]"
    >
      <span className="mx-auto flex min-h-10 w-[min(72rem,100%-2.5rem)] flex-wrap items-center justify-center gap-x-2 gap-y-0.5 py-1.5 text-center text-[0.8rem] font-semibold sm:text-sm">
        <Gift size={16} aria-hidden="true" className="flex-none text-[var(--color-primary)]" />
        <span>
          {PROMO_NATAL.nome}: sites com <strong className="text-[var(--color-primary)]">{PROMO_NATAL.desconto}</strong>
        </span>
        <PromoPrazo className="font-normal opacity-90" />
        <span className="underline underline-offset-2">Ver preços</span>
      </span>
    </a>
  );
}
