"use client";

import Image from "next/image";
import { useState } from "react";
import type { Peca } from "./dados";

/** Galeria com os mesmos destaques do Instagram do artista, filtrável. */
export default function Acervo({ grupos, pecas }: { grupos: string[]; pecas: Peca[] }) {
  const [grupo, setGrupo] = useState(grupos[0]);
  const visiveis = grupo === grupos[0] ? pecas : pecas.filter((p) => p.grupo === grupo);
  return (
    <>
      <div className="tt-abas" role="tablist" aria-label="Filtrar trabalhos">
        {grupos.map((g) => (
          <button
            key={g}
            type="button"
            role="tab"
            aria-selected={g === grupo}
            className="tt-aba"
            onClick={() => setGrupo(g)}
          >
            {g}
            <sup>{g === grupos[0] ? pecas.length : pecas.filter((p) => p.grupo === g).length}</sup>
          </button>
        ))}
      </div>
      <ul className="tt-acervo" key={grupo}>
        {visiveis.map((p, i) => (
          <li key={p.src + p.legenda} className="tt-peca" style={{ "--i": i } as React.CSSProperties}>
            <figure>
              <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes="(min-width: 1100px) 30vw, (min-width: 640px) 46vw, 92vw" />
              <figcaption>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {p.legenda}
                <em>{p.grupo}</em>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </>
  );
}
