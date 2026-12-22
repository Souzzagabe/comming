/** Desenhos do muro: letreiro em bolha e os hambúrgueres dos cartazes. Tudo em SVG, sem imagem. */

const LETRAS = [
  { c: "V", x: 40, y: 292, r: -7 },
  { c: "I", x: 236, y: 280, r: 4 },
  { c: "E", x: 318, y: 296, r: -4 },
  { c: "L", x: 484, y: 280, r: 5 },
  { c: "A", x: 618, y: 294, r: -3 },
];
const PINGOS = [
  [118, 290, 58],
  [282, 292, 34],
  [392, 300, 74],
  [560, 288, 46],
  [706, 296, 64],
  [768, 292, 28],
];

function Letras(p: React.SVGProps<SVGTextElement>) {
  return (
    <>
      {LETRAS.map((l) => (
        <text key={l.c} x={l.x} y={l.y} transform={`rotate(${l.r} ${l.x + 80} ${l.y - 90})`} {...p}>
          {l.c}
        </text>
      ))}
    </>
  );
}

export function Letreiro() {
  return (
    <svg viewBox="-30 0 900 400" className="vl-letreiro" aria-hidden="true">
      <defs>
        <linearGradient id="vl-tinta" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd12b" />
          <stop offset=".42" stopColor="#ff8a1f" />
          <stop offset=".8" stopColor="#ff3d3d" />
        </linearGradient>
        <filter id="vl-nevoa" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="13" />
          <feGaussianBlur stdDeviation=".7" />
        </filter>
        <mask id="vl-brilho" maskUnits="userSpaceOnUse" x="-30" y="0" width="900" height="400">
          <Letras fill="#fff" />
          <g transform="translate(9 11)">
            <Letras fill="#000" stroke="#000" strokeWidth="3" />
          </g>
        </mask>
        <clipPath id="vl-dentro">
          <Letras />
        </clipPath>
      </defs>
      <g className="vl-letras">
        <g filter="url(#vl-nevoa)">
          <Letras fill="#120838" stroke="#120838" strokeWidth="66" strokeLinejoin="round" />
        </g>
        <Letras fill="#24e0cf" stroke="#24e0cf" strokeWidth="44" strokeLinejoin="round" />
        <g fill="#24e0cf">
          {PINGOS.map(([x, y, h]) => (
            <rect key={x} className="vl-pingo" x={x} y={y} width="9" height={h} rx="4.5" />
          ))}
        </g>
        <Letras fill="#120838" stroke="#120838" strokeWidth="22" strokeLinejoin="round" />
        <Letras fill="url(#vl-tinta)" />
        <g clipPath="url(#vl-dentro)" fill="#fff" opacity=".28">
          {Array.from({ length: 15 }, (_, i) => (
            <circle key={i} cx={60 + i * 54} cy={250 - ((i * 47) % 70)} r={5 + ((i * 7) % 11)} />
          ))}
        </g>
        <rect x="-30" y="0" width="900" height="400" fill="#fff8e6" mask="url(#vl-brilho)" />
      </g>
      <g fill="#fff8e6" className="vl-estrelas">
        <path d="M812 60l9 27 27 9-27 9-9 27-9-27-27-9 27-9z" />
        <path d="M22 84l5 15 15 5-15 5-5 15-5-15-15-5 15-5z" />
      </g>
    </svg>
  );
}

export type Camada = "carne" | "queijo" | "alface" | "tomate" | "cebola" | "bacon" | "cogumelo";
const ALTURA: Record<Camada, number> = { carne: 30, queijo: 11, alface: 13, tomate: 13, cebola: 11, bacon: 12, cogumelo: 26 };

function Fatia({ tipo, y, tinta }: { tipo: Camada; y: number; tinta: string }) {
  const traco = { stroke: tinta, strokeWidth: 5, strokeLinejoin: "round" as const };
  switch (tipo) {
    case "carne":
      return <rect x="28" y={y} width="184" height="30" rx="14" fill="#7a2c1c" {...traco} />;
    case "cogumelo":
      return <rect x="30" y={y} width="180" height="26" rx="13" fill="#b98850" {...traco} />;
    case "queijo":
      return <path d={`M24 ${y}h192l-26 11-22 15-20-15H92l-16 11-18-11z`} fill="#ffc92e" {...traco} />;
    case "alface":
      return (
        <path
          d={`M20 ${y + 4}q12-9 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0q3 11-12 11-13 7-25 0t-25 0-25 0-25 0-25 0-25 0-25 0q-17 0-13-11z`}
          fill="#5fd13a"
          {...traco}
        />
      );
    case "tomate":
      return <path d={`M34 ${y}h80v11H34zM126 ${y}h80v11h-80z`} fill="#ff4a3a" {...traco} />;
    case "cebola":
      return <path d={`M32 ${y}h52v9H32zM94 ${y}h52v9H94zM156 ${y}h52v9h-52z`} fill="#e9b7ff" {...traco} />;
    case "bacon":
      return (
        <path
          d={`M18 ${y + 3}q17-8 34 0t34 0 34 0 34 0 34 0 34 0v9q-17 8-34 0t-34 0-34 0-34 0-34 0-34 0z`}
          fill="#ff7a6b"
          {...traco}
        />
      );
  }
}

/** Monta o lanche de baixo para cima, na ordem do cardápio. */
export function Lanche({ camadas, tinta }: { camadas: Camada[]; tinta: string }) {
  const ate = (n: number) => camadas.slice(0, n).reduce((s, c) => s + ALTURA[c] + 3, 0);
  const total = ate(camadas.length);
  const y = 74 + total;
  return (
    <svg viewBox={`0 -6 240 ${128 + total}`} className="vl-lanche" aria-hidden="true">
      <g>
        <path d="M26 68q0-64 94-64t94 64q0 6-8 6H34q-8 0-8-6z" fill="#ffa63d" stroke={tinta} strokeWidth="5" />
        <path d="M46 48q10-28 42-33" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".75" />
        <g fill="#fff4d6" stroke={tinta} strokeWidth="2">
          {[92, 120, 150, 174, 108, 138, 165].map((x, i) => (
            <ellipse key={x} cx={x} cy={i < 4 ? 28 + (i % 2) * 6 : 48 + (i % 2) * 5} rx="6" ry="3.6" />
          ))}
        </g>
      </g>
      {camadas.map((c, i) => (
        <g key={i} className="vl-camada" style={{ "--k": i + 1 } as React.CSSProperties}>
          <Fatia tipo={c} y={77 + ate(i)} tinta={tinta} />
        </g>
      ))}
      <g className="vl-camada" style={{ "--k": camadas.length + 1 } as React.CSSProperties}>
        <path d={`M28 ${y + 4}h184v14q0 20-22 20H50q-22 0-22-20z`} fill="#ffa63d" stroke={tinta} strokeWidth="5" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
