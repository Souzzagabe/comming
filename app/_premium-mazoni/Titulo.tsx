import type { CSSProperties } from "react";

const temAcentoAlto = (t: string) => /[\u0300-\u0303]/.test(t.normalize("NFD"));

/**
 * Título "na régua": cada linha nasce cortada na diagonal do Z do logo e as duas metades se encaixam.
 * Quando alguma linha de baixo tem acento em maiúscula, o entrelinha abre inteiro para ele não grudar na letra de cima.
 * A segunda metade é só desenho (aria-hidden); quem lê a página lê a frase uma vez.
 */
export default function Titulo({
  como: Tag = "h2",
  linhas,
  className = "",
  id,
  antes,
}: {
  como?: "h1" | "h2" | "h3";
  linhas: readonly string[];
  className?: string;
  id?: string;
  /** Texto só para leitor de tela, antes da frase. */
  antes?: string;
}) {
  const folga = linhas.slice(1).some(temAcentoAlto);
  return (
    <Tag id={id} className={`mz-titulo ${className}`} data-ver={Tag === "h1" ? undefined : ""}>
      {antes ? <span className="mz-oculto">{antes} </span> : null}
      {linhas.map((l, i) => (
        <span key={l} className={i > 0 && folga ? "mz-linha mz-linha--acento" : "mz-linha"} style={{ "--i": i } as CSSProperties}>
          <span className="mz-linha__a">{l} </span>
          <span className="mz-linha__b" aria-hidden="true">
            {l}
          </span>
        </span>
      ))}
    </Tag>
  );
}
