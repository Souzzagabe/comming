"use client";

import { useState } from "react";
import { waExemplo } from "../../_vitrine/Faixa";
import { CAIXAS, reais, SABORES } from "./dados";

function MiniLata({ i }: { i: number }) {
  const [base, faixa, claro] = SABORES[i].rotulo;
  return (
    <svg viewBox="0 0 60 116" aria-hidden="true">
      <path d="M12 8h36l6 11v82l-6 9H12l-6-9V19z" fill={base} />
      <path d="M13 3h34v6H13z" fill="#cfd4da" />
      <path d="M6 62q12-9 24 0t24 0v26q-12 9-24 0t-24 0z" fill={faixa} />
      <text x="30" y="50" textAnchor="middle" fontSize="16" fill={claro} transform="rotate(-7 30 50)" className="xd-mini-nome">
        Xodó
      </text>
      <path d="M12 20v80" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" />
    </svg>
  );
}

/** Monte a caixa: escolhe o tamanho e enche com os sabores que quiser. */
export default function Caixa() {
  const [tam, setTam] = useState(0);
  const [latas, setLatas] = useState<number[]>([0, 1, 2]);
  const { latas: cabe, preco } = CAIXAS[tam];
  const falta = cabe - latas.length;

  const escolher = (i: number) => {
    setTam(i);
    setLatas((l) => l.slice(0, CAIXAS[i].latas));
  };
  const surpresa = () => setLatas((l) => [...l, ...Array.from({ length: falta }, (_, k) => (l.length + k) % SABORES.length)]);

  return (
    <section id="xd-caixa" className="xd-caixa" aria-labelledby="xd-caixa-t">
      <div className="xd-caixa-lado">
        <h2 id="xd-caixa-t">Monte a sua caixa</h2>
        <fieldset>
          <legend>Tamanho</legend>
          <div className="xd-tam">
            {CAIXAS.map((c, i) => (
              <label key={c.latas}>
                <input type="radio" name="xd-tam" checked={i === tam} onChange={() => escolher(i)} />
                <span>
                  <b>{c.latas} latas</b>
                  {reais(c.preco)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="xd-por" role="group" aria-label="Colocar latas na caixa">
          {SABORES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              disabled={!falta}
              onClick={() => setLatas((l) => [...l, i])}
              style={{ background: s.id === "caju" ? "#c92f10" : s.rotulo[0], color: s.id === "maracuja" ? "#04301f" : "#fff" }}
            >
              + {s.nome}
            </button>
          ))}
          <button type="button" className="xd-mist" disabled={!falta} onClick={surpresa}>
            Completar misturado
          </button>
        </div>
        <p className="xd-status" aria-live="polite">
          {falta ? `Faltam ${falta} ${falta === 1 ? "lata" : "latas"}` : `Caixa fechada: ${reais(preco)}`}
        </p>
        <a className="xd-pedir" href={waExemplo("Xodó")} target="_blank" rel="noopener noreferrer">
          Quero um site assim<span className="vt-sr"> (abre em nova aba)</span>
        </a>
        <small>Num site de verdade, a caixa montada chega pronta no WhatsApp da marca.</small>
      </div>
      <div className="xd-engradado" data-n={cabe}>
        <ul aria-label={`Caixa de ${cabe}, com ${latas.length} dentro`}>
          {Array.from({ length: cabe }, (_, k) => (
            <li key={k}>
              {k < latas.length && (
                <button
                  type="button"
                  key={`${k}-${latas[k]}`}
                  onClick={() => setLatas((l) => l.filter((_, j) => j !== k))}
                  aria-label={`Xodó ${SABORES[latas[k]].nome}: tirar da caixa`}
                >
                  <MiniLata i={latas[k]} />
                </button>
              )}
            </li>
          ))}
        </ul>
        <p aria-hidden="true">Xodó</p>
      </div>
    </section>
  );
}
