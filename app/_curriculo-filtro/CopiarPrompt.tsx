"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Caixa com um prompt grátis e botão de copiar. */
export default function CopiarPrompt({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="cv-prompt">
      <div className="cv-prompt-topo">
        <span>Prompt 1 de 20 · Tirar as palavras-chave da vaga</span>
        <button type="button" onClick={copiar} aria-live="polite">
          {copiado ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre>{texto}</pre>
    </div>
  );
}
