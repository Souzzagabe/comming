"use client";

import { useState } from "react";
import { waExemplo } from "../../_vitrine/Faixa";

const TIPOS = [
  { id: "horizontal", nome: "Horizontal", texto: "Você regula a luz pela lâmina. Boa para escritório e cozinha.", m2: 260 },
  { id: "rolo", nome: "Rolô", texto: "Um tecido só, que enrola e some. Boa para sala pequena.", m2: 220 },
  { id: "romana", nome: "Romana", texto: "Sobe em gomos e parece cortina. Boa para quarto e jantar.", m2: 340 },
  { id: "vertical", nome: "Vertical", texto: "Corre para o lado. Boa para porta de sacada e vão largo.", m2: 240 },
] as const;

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Quatro tipos que abrem no toque e uma medida com valor de referência. */
export default function Tipos() {
  const [tipo, setTipo] = useState(0);
  const [aberta, setAberta] = useState<boolean[]>([false, true, false, false]);
  const [l, setL] = useState(160);
  const [a, setA] = useState(140);
  const area = Math.max(1, (l * a) / 10000);
  const valor = Math.round((area * TIPOS[tipo].m2) / 10) * 10;

  return (
    <>
      <section className="fr-tipos" aria-labelledby="fr-tipos-t">
        <h2 id="fr-tipos-t">Toque para abrir</h2>
        <ul>
          {TIPOS.map((t, i) => (
            <li key={t.id}>
              <button
                type="button"
                className={`fr-mini fr-${t.id}`}
                aria-pressed={aberta[i]}
                aria-label={`${t.nome}: abrir ou fechar`}
                onClick={() => setAberta((x) => x.map((v, j) => (j === i ? !v : v)))}
              >
                {Array.from({ length: t.id === "rolo" ? 1 : t.id === "romana" ? 5 : 9 }, (_, k) => (
                  <i key={k} style={{ "--k": k } as React.CSSProperties} />
                ))}
              </button>
              <h3>{t.nome}</h3>
              <p>{t.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="fr-medida" className="fr-medida" aria-labelledby="fr-medida-t">
        <div className="fr-desenho" aria-hidden="true">
          <div className={`fr-planta fr-p-${TIPOS[tipo].id}`} style={{ "--w": l, "--h": a } as React.CSSProperties}>
            <span>{(l / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} m</span>
            <span>{(a / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} m</span>
          </div>
        </div>
        <div>
          <h2 id="fr-medida-t">Meça e veja quanto fica</h2>
          <fieldset>
            <legend>Tipo</legend>
            {TIPOS.map((t, i) => (
              <label key={t.id}>
                <input type="radio" name="fr-tipo" checked={i === tipo} onChange={() => setTipo(i)} />
                <span>{t.nome}</span>
              </label>
            ))}
          </fieldset>
          <label className="fr-regua">
            Largura
            <input type="range" min={60} max={300} step={5} value={l} onChange={(e) => setL(Number(e.target.value))} aria-valuetext={`${l} centímetros`} />
          </label>
          <label className="fr-regua">
            Altura
            <input type="range" min={60} max={260} step={5} value={a} onChange={(e) => setA(Number(e.target.value))} aria-valuetext={`${a} centímetros`} />
          </label>
          <p className="fr-valor" aria-live="polite">
            {reais(valor)} <small>valor ilustrativo, com instalação</small>
          </p>
          <a className="fr-botao" href={waExemplo("Fresta")} target="_blank" rel="noopener noreferrer">
            Quero um site assim<span className="vt-sr"> (abre em nova aba)</span>
          </a>
          <p className="fr-nota">Num site de verdade, a medida e o tipo chegam prontos no WhatsApp da loja.</p>
        </div>
      </section>
    </>
  );
}
