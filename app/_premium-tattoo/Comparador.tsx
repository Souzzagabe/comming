"use client";

import Image from "next/image";
import { useState } from "react";
import type { Foto } from "./dados";

/** Arrasta a linha: à esquerda o esboço a lápis, à direita a mesma peça na pele. */
export default function Comparador({ esboco, pele }: { esboco: Foto; pele: Foto }) {
  const [corte, setCorte] = useState(50);
  return (
    <div className="tt-comp" style={{ "--corte": `${corte}%` } as React.CSSProperties}>
      <Image src={pele.src} alt={pele.alt} width={pele.w} height={pele.h} sizes="(min-width: 900px) 46vw, 92vw" className="tt-comp-img" />
      <div className="tt-comp-esboco" aria-hidden="true">
        <Image src={esboco.src} alt="" width={esboco.w} height={esboco.h} sizes="(min-width: 900px) 46vw, 92vw" className="tt-comp-img" />
      </div>
      <span className="tt-comp-rot tt-comp-rot-a">Esboço</span>
      <span className="tt-comp-rot tt-comp-rot-b">Pele</span>
      <span className="tt-comp-linha" aria-hidden="true">
        <span className="tt-comp-pega">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M9 6 3 12l6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={corte}
        onChange={(e) => setCorte(Number(e.target.value))}
        aria-label="Comparar o esboço com a tatuagem pronta"
        className="tt-comp-range"
      />
    </div>
  );
}
