import { AVATAR, BARBER, MAZONI_LETRAS, NAVALHA, STUDIO, VIEWBOX, Z } from "./logo-tracos";

const NOME = Object.values(MAZONI_LETRAS).join("");
const CORPO_NAVALHA = NAVALHA.lamina + NAVALHA.braco;
const CABO_NAVALHA = NAVALHA.cabo + NAVALHA.cauda;

/** Logo inteiro, uma cor só (`currentColor`), contornado do avatar deles. */
export default function Logo({ className, titulo, id, avatar }: { className?: string; titulo?: string; id?: string; /** Quadro inteiro do avatar (1024 × 1024), para casar com o palco. */ avatar?: boolean }) {
  return (
    <svg
      id={id}
      className={className}
      viewBox={avatar ? AVATAR : VIEWBOX}
      fill="currentColor"
      fillRule="evenodd"
      focusable="false"
      {...(titulo ? { role: "img", "aria-label": titulo } : { "aria-hidden": true })}
    >
      <path d={STUDIO} />
      <path d={NOME} />
      <path d={BARBER} />
      <path d={Z} />
      <path d={CORPO_NAVALHA} />
      <path d={CABO_NAVALHA} />
    </svg>
  );
}
