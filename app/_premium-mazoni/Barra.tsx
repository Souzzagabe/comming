"use client";

import { useEffect, useState } from "react";
import type { AvisoConta } from "./Agenda";
import { reais, tempo } from "./conta";

/** Barra fixa do celular: aparece depois da abertura e mostra o total quando já tem algo marcado. */
export default function Barra() {
  const [conta, setConta] = useState<AvisoConta>({ total: 0, minutos: 0 });
  useEffect(() => {
    const ouve = (ev: Event) => setConta((ev as CustomEvent<AvisoConta>).detail);
    window.addEventListener("mz:conta", ouve);
    return () => window.removeEventListener("mz:conta", ouve);
  }, []);
  const tem = conta.total > 0;
  return (
    <div className="mz-barra">
      {tem ? (
        <p>
          <b>{reais(conta.total)}</b> {tempo(conta.minutos)}
        </p>
      ) : null}
      <a className="mz-btn mz-btn--luz" href={tem ? "#comanda" : "#horario"}>
        {tem ? "Marcar este horário" : "Marcar horário"}
      </a>
    </div>
  );
}
