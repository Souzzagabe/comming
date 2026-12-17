"use client";

import Image from "next/image";
import { Lock } from "lucide-react";
import { useState } from "react";
import type { Modelo } from "./dados";

/** Abas com a prévia de cada um dos 3 modelos. */
export default function Modelos({ modelos }: { modelos: Modelo[] }) {
  const [ativo, setAtivo] = useState(modelos[1]?.id ?? modelos[0].id);
  const m = modelos.find((x) => x.id === ativo) ?? modelos[0];

  return (
    <div className="cv-modelos">
      <div className="cv-modelos-lista" role="tablist" aria-label="Modelos de currículo">
        {modelos.map((x, i) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={x.id === ativo}
            className={x.id === ativo ? "is-on" : ""}
            onClick={() => setAtivo(x.id)}
          >
            <span className="cv-modelos-n">Modelo {i + 1}</span>
            <strong>{x.nome}</strong>
            <span>{x.paraQuem}</span>
          </button>
        ))}
      </div>
      <figure className="cv-modelos-prev" role="tabpanel">
        <div className="cv-folha">
          <Image
            key={m.img}
            src={m.img}
            alt={`Prévia do modelo ${m.nome}, com dados de exemplo`}
            width={640}
            height={905}
            sizes="(min-width: 960px) 520px, 90vw"
            className="cv-folha-img"
          />
          <span className="cv-cadeado">
            <Lock size={16} aria-hidden="true" /> Modelo completo e editável no kit
          </span>
        </div>
        <figcaption>
          <strong>{`${m.nome}:`}</strong> {m.destaque}
        </figcaption>
      </figure>
    </div>
  );
}
