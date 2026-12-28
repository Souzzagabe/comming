import type { CSSProperties } from "react";
import { FOTOS } from "./fotos";
import { MINIATURAS } from "./miniaturas";

/** Foto real da casa, com versão menor no celular e uma miniatura borrada por baixo até ela chegar. */
interface Pedido {
  nome: string;
  className?: string;
  /** Enquadramento só deste lugar. */
  foco?: string;
  /** Aproxima a foto em torno do foco. */
  zoom?: number;
}

export default function Foto({ nome, className = "", foco, zoom }: Pedido) {
  const f = FOTOS[nome];
  if (!f) return null;
  const olha = foco ?? f.foco;
  const estilo: CSSProperties | undefined = olha ? { objectPosition: olha, ...(zoom ? { scale: zoom, transformOrigin: olha } : {}) } : undefined;
  const mini = MINIATURAS[nome];
  const fundo: CSSProperties | undefined = mini ? { backgroundImage: `url(data:image/webp;base64,${mini})`, backgroundPosition: olha, ...(zoom ? { backgroundSize: `${zoom * 100}%` } : {}) } : undefined;
  return (
    <picture className={`mz-foto ${className}`} style={fundo}>
      {f.srcM ? <source media="(max-width: 700px)" srcSet={f.srcM} /> : null}
      <img src={f.src} width={f.w} height={f.h} alt={f.alt} loading="lazy" decoding="async" style={estilo} />
    </picture>
  );
}
