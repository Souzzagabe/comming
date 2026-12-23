"use client";

import { useEffect, useId, useRef, useState } from "react";
import { estimar, FAIXA, PADRAO } from "./corpo";
import type { Item, Pessoa } from "./dados";
import { peca } from "./dados";
import { guarda, useGuarda } from "./guarda";
import { Traco } from "./partes";
import { caimento, tamanhosDe, type Caimento, type Estado, type Parte } from "./tamanho";

const NOME = { dora: "Dora", ravi: "Ravi" };
const PARTES: { id: Parte; dela: string; dele: string }[] = [
  { id: "busto", dela: "Busto", dele: "Tórax" },
  { id: "cintura", dela: "Cintura", dele: "Cintura" },
  { id: "quadril", dela: "Quadril", dele: "Quadril" },
];
const CONTORNO = [50, 220] as const;

/** "1,70" também vale para altura: vira 170. */
const ler = (texto: string, altura: boolean) => {
  const n = Number.parseFloat(texto.replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return Math.round(altura && n < 3 ? n * 100 : n);
};
const cabe = (n: number, [de, ate]: readonly [number, number]) => Math.min(ate, Math.max(de, n));

/** Campo digitável: aceita rascunho enquanto a pessoa escreve e só corrige quando ela sai. */
function Numero({ id, valor, dica, rotulo, unidade, faixa, altura = false, muda }: { id: string; valor?: number; dica?: number; rotulo: string; unidade: string; faixa: readonly [number, number]; altura?: boolean; muda: (n?: number) => void }) {
  const [rascunho, setRascunho] = useState<string | null>(null);
  const fechar = () => {
    if (rascunho === null) return;
    const n = ler(rascunho, altura);
    if (n !== undefined) muda(cabe(n, faixa));
    else if (dica !== undefined) muda(undefined);
    setRascunho(null);
  };
  return (
    <span className="ap-numero">
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={`${rotulo} em ${unidade === "cm" ? "centímetros" : "quilos"}${dica !== undefined && valor === undefined ? `, estimativa ${dica}` : ""}`}
        placeholder={dica === undefined ? undefined : String(dica)}
        value={rascunho ?? valor ?? ""}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setRascunho(e.target.value);
          const n = ler(e.target.value, altura);
          if (n !== undefined && n === cabe(n, faixa)) muda(n);
        }}
        onBlur={fechar}
        onKeyDown={(e) => e.key === "Enter" && fechar()}
      />
      <i aria-hidden="true">{unidade}</i>
    </span>
  );
}

/** Altura, peso e, para quem souber, os contornos. O corpo na tela acompanha na hora. */
export function Medidas({ quem, children }: { quem: Pessoa; children?: React.ReactNode }) {
  const m = useGuarda("medidas")[quem];
  const id = useId();
  const conta = estimar(quem, m.altura, m.peso);
  const noPadrao = m === PADRAO[quem] || (m.altura === PADRAO[quem].altura && m.peso === PADRAO[quem].peso && !PARTES.some((p) => m[p.id]));
  return (
    <div className="ap-medidas" role="group" aria-labelledby={`${id}-t`}>
      <div className="ap-m-cab">
        <h2 id={`${id}-t`}>Suas medidas</h2>
        <button type="button" onClick={guarda.padrao} disabled={noPadrao}>
          Voltar às de {NOME[quem]}
        </button>
      </div>
      {(["altura", "peso"] as const).map((qual) => (
        <div key={qual} className="ap-regua">
          <label htmlFor={`${id}-${qual}`}>{qual === "altura" ? "Altura" : "Peso"}</label>
          <input
            id={`${id}-${qual}`}
            type="range"
            min={FAIXA[qual][0]}
            max={FAIXA[qual][1]}
            value={m[qual]}
            aria-valuetext={`${m[qual]} ${qual === "altura" ? "centímetros" : "quilos"}`}
            style={{ "--v": (m[qual] - FAIXA[qual][0]) / (FAIXA[qual][1] - FAIXA[qual][0]) } as React.CSSProperties}
            onChange={(e) => guarda.medir({ [qual]: e.target.valueAsNumber })}
          />
          <Numero id={`${id}-${qual}-n`} rotulo={qual === "altura" ? "Altura" : "Peso"} valor={m[qual]} faixa={FAIXA[qual]} unidade={qual === "altura" ? "cm" : "kg"} altura={qual === "altura"} muda={(n) => n !== undefined && guarda.medir({ [qual]: n })} />
        </div>
      ))}
      {children}
      <details className="ap-mais">
        <summary>Sei as medidas do meu corpo</summary>
        <div>
          {PARTES.map((p) => (
            <div key={p.id}>
              <label htmlFor={`${id}-${p.id}`}>{quem === "dora" ? p.dela : p.dele}</label>
              <Numero id={`${id}-${p.id}`} rotulo={quem === "dora" ? p.dela : p.dele} valor={m[p.id]} dica={Math.round(conta[p.id])} faixa={CONTORNO} unidade="cm" muda={(n) => guarda.medir({ [p.id]: n })} />
            </div>
          ))}
        </div>
        <p>Em branco, vale a nossa estimativa pela altura e pelo peso.</p>
      </details>
      <p className="ap-sigilo">Ficam só nesta página. O tamanho é uma estimativa.</p>
    </div>
  );
}

const DESENHO: Record<Estado, "apertado" | "certo" | "largo"> = { apertado: "apertado", justo: "apertado", certo: "certo", folgado: "largo", largo: "largo" };

/** Como a peça ficou: desenho e palavra, nunca só a cor. */
export function Situacao({ c }: { c: Caimento }) {
  return (
    <span className="ap-situacao" data-estado={c.estado}>
      <Traco de={DESENHO[c.estado]} />
      {c.curto}
    </span>
  );
}

/** Os tamanhos da peça vestida, o recado de como ficou e o atalho para o sugerido. */
export function Tamanhos({ quem, item }: { quem: Pessoa; item: Item }) {
  const fila = useRef<HTMLDivElement>(null);
  const m = useGuarda("medidas")[quem];
  const c = caimento(quem, m, item);
  useEffect(() => {
    const f = fila.current;
    const b = f?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (f && b) f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2 });
  }, [item.id, item.tam]);
  if (!c) return null;
  return (
    <div className="ap-tamanhos">
      <p>
        <span>{c.texto}</span>
        {c.sugerido !== c.tam && (
          <button type="button" className="ap-usar" onClick={() => guarda.tamanho(item.id, c.sugerido)}>
            Usar {c.sugerido}
          </button>
        )}
      </p>
      <div ref={fila} role="group" aria-label={`Tamanho: ${peca(item.id).nome}`}>
        {tamanhosDe(quem, item.id).map((t) => (
          <button key={t} type="button" aria-pressed={t === c.tam} aria-label={t === c.sugerido ? `${t}, sugerido` : t} data-sugerido={t === c.sugerido ? "" : undefined} onClick={() => guarda.tamanho(item.id, t)}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
