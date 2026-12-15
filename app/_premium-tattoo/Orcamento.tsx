"use client";

import { useMemo, useState } from "react";

type Props = { primeiro: string; whatsapp: string; estilos: string[]; locais: string[] };

const TAMANHOS: [number, string][] = [
  [6, "pequena, tipo uma moeda grande"],
  [12, "do tamanho de um cartão"],
  [20, "ocupa boa parte do antebraço"],
  [30, "peça grande, tipo meio braço"],
  [41, "fechamento ou costas inteiras"],
];
const descreve = (cm: number) => TAMANHOS.find(([m]) => cm < m)?.[1] ?? TAMANHOS[TAMANHOS.length - 1][1];

/** Monta o pedido de orçamento e já entrega a mensagem pronta no WhatsApp do artista. */
export default function Orcamento({ primeiro, whatsapp, estilos, locais }: Props) {
  const [estilo, setEstilo] = useState(estilos[0]);
  const [local, setLocal] = useState(locais[0]);
  const [tamanho, setTamanho] = useState(15);
  const [primeira, setPrimeira] = useState<"sim" | "não">("não");
  const [ideia, setIdeia] = useState("");

  const mensagem = useMemo(
    () =>
      [
        `Oi, ${primeiro}! Vim pelo site e quero um orçamento ⚡`,
        "",
        `• Estilo: ${estilo}`,
        `• Local: ${local}`,
        `• Tamanho: uns ${tamanho} cm`,
        `• Primeira tattoo: ${primeira}`,
        ideia.trim() ? `• Ideia: ${ideia.trim()}` : "• Ideia: mando as referências por aqui",
      ].join("\n"),
    [primeiro, estilo, local, tamanho, primeira, ideia],
  );
  const link = `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensagem)}`;

  return (
    <div className="tt-orc">
      <form className="tt-orc-form" onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend>
            <span>A</span> Estilo
          </legend>
          <div className="tt-chips">
            {estilos.map((s) => (
              <button key={s} type="button" aria-pressed={s === estilo} className="tt-chip" onClick={() => setEstilo(s)}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            <span>B</span> Onde no corpo
          </legend>
          <div className="tt-chips">
            {locais.map((s) => (
              <button key={s} type="button" aria-pressed={s === local} className="tt-chip" onClick={() => setLocal(s)}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            <span>C</span> Tamanho
          </legend>
          <div className="tt-regua">
            <input
              type="range"
              min={3}
              max={40}
              value={tamanho}
              onChange={(e) => setTamanho(Number(e.target.value))}
              aria-label="Tamanho aproximado em centímetros"
              style={{ "--v": `${((tamanho - 3) / 37) * 100}%` } as React.CSSProperties}
            />
            <p>
              <strong>{tamanho} cm</strong> {descreve(tamanho)}
            </p>
          </div>
        </fieldset>
        <fieldset>
          <legend>
            <span>D</span> É tua primeira tattoo?
          </legend>
          <div className="tt-chips">
            {(["sim", "não"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={s === primeira} className="tt-chip" onClick={() => setPrimeira(s)}>
                {s === "sim" ? "Sim, a primeira" : "Não, já tenho"}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>
            <span>E</span> Conta a ideia
          </legend>
          <textarea
            rows={3}
            maxLength={400}
            value={ideia}
            onChange={(e) => setIdeia(e.target.value)}
            placeholder="Ex.: retrato do meu avô com o relógio dele, em preto e cinza"
          />
        </fieldset>
      </form>

      <div className="tt-orc-zap">
        <p className="tt-orc-zap-topo">
          <span className="tt-ponto" /> Prévia da tua mensagem
        </p>
        <div className="tt-balao" aria-live="polite">
          {mensagem}
        </div>
        <a href={link} target="_blank" rel="noopener noreferrer" className="tt-btn tt-btn-raio tt-orc-enviar">
          Enviar no WhatsApp
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </a>
        <p className="tt-orc-nota">Abre o teu WhatsApp com tudo escrito. É só mandar as fotos de referência junto.</p>
      </div>
    </div>
  );
}
