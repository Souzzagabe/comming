"use client";

import { useState } from "react";
import { waExemplo } from "../../_vitrine/Faixa";

const DIAS = ["Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const HORAS = ["19h", "20h", "21h", "22h"];

export default function Mesa() {
  const [dia, setDia] = useState(2);
  const [hora, setHora] = useState(1);
  const [pessoas, setPessoas] = useState(2);
  return (
    <section id="tc-mesa" className="tc-mesa" aria-labelledby="tc-mesa-t">
      <div className="tc-comanda">
        <h2 id="tc-mesa-t">Guarda uma mesa</h2>
        <fieldset>
          <legend>Dia</legend>
          {DIAS.map((d, i) => (
            <label key={d}>
              <input type="radio" name="tc-dia" checked={i === dia} onChange={() => setDia(i)} />
              <span>{d}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Hora</legend>
          {HORAS.map((h, i) => (
            <label key={h}>
              <input type="radio" name="tc-hora" checked={i === hora} onChange={() => setHora(i)} />
              <span>{h}</span>
            </label>
          ))}
        </fieldset>
        <div className="tc-pessoas" role="group" aria-label="Quantas pessoas">
          <button type="button" aria-label="Menos uma pessoa" disabled={pessoas <= 1} onClick={() => setPessoas((n) => n - 1)}>
            −
          </button>
          <output>
            {pessoas} {pessoas === 1 ? "pessoa" : "pessoas"}
          </output>
          <button type="button" aria-label="Mais uma pessoa" disabled={pessoas >= 12} onClick={() => setPessoas((n) => n + 1)}>
            +
          </button>
        </div>
        <p className="tc-resumo" aria-live="polite">
          {DIAS[dia]}, {HORAS[hora]}, mesa para {pessoas}.
        </p>
        <a className="tc-botao" href={waExemplo("Tição")} target="_blank" rel="noopener noreferrer">
          Quero um site assim<span className="vt-sr"> (abre em nova aba)</span>
        </a>
        <small>Num site de verdade, a reserva chega pronta no WhatsApp da casa.</small>
      </div>
    </section>
  );
}
