"use client";

import { useState } from "react";

const PONTOS = [
  { nome: "Mal passada", temp: 50, centro: "#b3122a", meio: "#c4384a", borda: "#8a5a45", nota: "Vermelha no meio, morna. A brasa só beija os dois lados." },
  { nome: "Ao ponto para mal", temp: 55, centro: "#cf3a4c", meio: "#d4606a", borda: "#8f6049", nota: "Rosada e bem suculenta. É como o parrillero come a dele." },
  { nome: "Ao ponto", temp: 60, centro: "#e0808a", meio: "#cf8c86", borda: "#8e654e", nota: "Rosa claro no centro, firme na borda. Agrada a mesa toda." },
  { nome: "Ao ponto para bem", temp: 66, centro: "#c79a8b", meio: "#ab7f6c", borda: "#80583f", nota: "Só um fio de rosa. Melhor nos cortes com mais gordura." },
  { nome: "Bem passada", temp: 72, centro: "#8d6551", meio: "#7f5843", borda: "#6b4731", nota: "Sem rosa nenhum. A gente faz, e faz sem cara feia." },
];

/** Escolha do ponto: o miolo da carne muda de cor com o controle. */
export default function Ponto() {
  const [i, setI] = useState(1);
  const p = PONTOS[i];
  return (
    <section className="tc-ponto" aria-labelledby="tc-ponto-t">
      <div>
        <h2 id="tc-ponto-t">Qual é o seu ponto?</h2>
        <p className="tc-nome" aria-live="polite">
          {p.nome} <span>{p.temp} °C no centro</span>
        </p>
        <p>{p.nota}</p>
        <input
          type="range"
          min={0}
          max={PONTOS.length - 1}
          step={1}
          value={i}
          onChange={(e) => setI(Number(e.target.value))}
          aria-label="Ponto da carne"
          aria-valuetext={`${p.nome}, ${p.temp} graus`}
        />
        <div className="tc-escala" aria-hidden="true">
          <span>mal passada</span>
          <span>bem passada</span>
        </div>
      </div>
      <svg viewBox="0 0 600 300" aria-hidden="true" style={{ "--c": p.centro, "--m": p.meio, "--b": p.borda } as React.CSSProperties}>
        <defs>
          <filter id="tc-fibra" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.11" numOctaves="3" seed="4" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.86  0 0 0 0 0.8  1.6 0 0 0 -0.72" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
          <filter id="tc-mole">
            <feGaussianBlur stdDeviation="17" />
          </filter>
          <filter id="tc-veio">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="9" />
            <feDisplacementMap in="SourceGraphic" scale="16" />
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          <clipPath id="tc-corte">
            <path d="M38 128C52 62 150 40 286 44S520 30 560 104S566 236 470 252S236 262 140 254S22 204 38 128z" />
          </clipPath>
        </defs>
        <path d="M30 140C46 60 150 34 286 38S526 22 570 104S574 250 472 266S236 276 138 268S14 214 30 140z" fill="#24120a" />
        <g clipPath="url(#tc-corte)">
          <rect width="600" height="300" className="tc-b" />
          <path d="M70 134C90 88 170 72 290 76S500 66 528 112S530 212 456 222S240 230 154 222S56 186 70 134z" className="tc-m" filter="url(#tc-mole)" />
          <path d="M122 142C150 112 210 104 296 106S458 102 478 128S474 188 430 194S250 198 180 192S104 172 122 142z" className="tc-c" filter="url(#tc-mole)" />
          <rect width="600" height="300" filter="url(#tc-fibra)" opacity="0.26" />
          <path d="M44 118C64 70 150 53 288 57S500 44 552 104" fill="none" stroke="#f3d9ae" strokeWidth="17" strokeLinecap="round" />
          <path d="M150 118q36 14 78 4t70 12M330 176q44-14 84-2t66-14M196 204q30-10 62-2M400 116q26 10 60 2" fill="none" stroke="#f6dcc0" strokeWidth="3.5" strokeLinecap="round" opacity="0.34" filter="url(#tc-veio)" />
        </g>
      </svg>
    </section>
  );
}
