"use client";

import { useSyncExternalStore } from "react";
import { hora, situacao } from "./conta";
import { HORARIO } from "./dados";

/** O relógio anda de minuto em minuto; no servidor não existe "agora", então sai o horário por extenso. */
function assina(avisa: () => void) {
  const t = setInterval(avisa, 20_000);
  document.addEventListener("visibilitychange", avisa);
  return () => {
    clearInterval(t);
    document.removeEventListener("visibilitychange", avisa);
  };
}
const minuto = () => Math.floor(Date.now() / 60_000);
const noServidor = () => 0;

export default function Aberto({ className = "" }: { className?: string }) {
  const m = useSyncExternalStore(assina, minuto, noServidor);
  if (!m) return <p className={`mz-aberto ${className}`}>Seg 13h30 às 20h, ter a sáb 9h às 20h</p>;
  const s = situacao(new Date(m * 60_000));
  return (
    <p className={`mz-aberto ${className}`} data-aberto={s.aberto ? "sim" : "nao"}>
      <span className="mz-aberto__luz" aria-hidden="true" />
      <b>{s.titulo}</b> {s.detalhe}
    </p>
  );
}

/** Semana inteira, com o dia de hoje marcado. */
export function Semana() {
  const m = useSyncExternalStore(assina, minuto, noServidor);
  const hoje = m ? situacao(new Date(m * 60_000)).dia : -1;
  return (
    <table className="mz-semana">
      <caption className="mz-oculto">Horário de funcionamento</caption>
      <tbody>
        {HORARIO.map((d) => (
          <tr key={d.dia} className={d.dia === hoje ? "is-hoje" : undefined} aria-current={d.dia === hoje ? "date" : undefined}>
            <th scope="row">
              {d.nome}
              {d.dia === hoje ? <span className="mz-semana__hoje">hoje</span> : null}
            </th>
            <td>{d.abre !== undefined && d.fecha !== undefined ? `${hora(d.abre)} às ${hora(d.fecha)}` : "fechado"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
