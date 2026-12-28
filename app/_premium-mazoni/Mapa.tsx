import { MAPA } from "./mapa-tracos";

/** Trilhos dos nomes, da esquerda para a direita, tirados das mesmas ruas. */
const NOMES: readonly { id: string; d: string; nome: string; ini: string; tipo: "av" | "casa" | "rua"; /** o nome fica centrado no ponto `ini` */ meio?: true }[] = [
  { id: "moab", d: "M-118 99L-26 -29L40 -119L60 -142L82 -161L107 -175L151 -195L200 -204", nome: "Av. Moab Caldas", ini: "38%", tipo: "av" },
  { id: "abelardo", d: "M-46 -42L-26 -29L39 22L157 112L200 144", nome: "Rua Abelardo Marques", ini: "35%", tipo: "casa" },
  { id: "lobato", d: "M-181 317L39 22L106 -61L151 -92L214 -110", nome: "R. Prof. Manoel Lobato", ini: "48.5%", tipo: "rua", meio: true },
  { id: "fraga", d: "M-117 354L99 68L215 -90", nome: "R. Bernardino Caetano Fraga", ini: "84%", tipo: "rua", meio: true },
];

/** Mapa desenhado por nós, com a geometria do OpenStreetMap. Uma unidade é um metro. */
export default function Mapa() {
  return (
    <figure className="mz-mapa">
      <svg viewBox="-140 -132 350 284" role="img" aria-label="Mapa da Rua Abelardo Marques, com o Studio Mazoni marcado no número 180 e as ruas em volta: Avenida Moab Caldas, Rua Professor Manoel Lobato e Rua Bernardino Caetano Fraga">
        <path className="mz-mapa__praca" d={MAPA.praca} />
        <path className="mz-mapa__beco" d={MAPA.beco} />
        <path className="mz-mapa__rua" d={MAPA.rua} />
        <path className="mz-mapa__avenida" d={MAPA.avenida} />
        <path className="mz-mapa__casa" d={MAPA.casa} pathLength={1} />
        <defs>
          {NOMES.map((n) => (
            <path key={n.id} id={`mz-rua-${n.id}`} d={n.d} />
          ))}
        </defs>
        {NOMES.map((n) => (
          <text key={n.id} className={`mz-mapa__nome mz-mapa__nome--${n.tipo}`} dy={{ av: "-10", casa: "-9.5", rua: "-8" }[n.tipo]} textAnchor={n.meio ? "middle" : undefined}>
            <textPath href={`#mz-rua-${n.id}`} startOffset={n.ini}>
              {n.nome}
            </textPath>
          </text>
        ))}
        <g className="mz-mapa__ponto">
          <path d="M0 0V-47" />
          <path d="M-1.2 -48H84L72.5 -32H-1.2Z" />
          <text x="5" y="-36.6">
            Studio Mazoni
          </text>
          <circle r="4.5" />
        </g>
      </svg>
      <figcaption>
        Desenho nosso, dados{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © colaboradores do OpenStreetMap<span className="mz-oculto"> (abre em nova aba)</span>
        </a>
      </figcaption>
    </figure>
  );
}
