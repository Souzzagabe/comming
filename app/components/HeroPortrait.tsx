/**
 * Retrato do topo (Hero e tela de carregamento) em vários tamanhos.
 * O projeto usa `images.unoptimized`, então o next/image mandava o arquivo original (516 KB)
 * para qualquer tela. Aqui o navegador escolhe o tamanho certo (AVIF, com WebP de reserva).
 * Hero e PageLoader usam o MESMO `sizes`: o navegador baixa uma versão só e reaproveita.
 * Arquivos gerados a partir de /public/Gemini_Generated_Image_.webp (1084×1451).
 */
const WIDTHS = [400, 600, 800, 1084];
// Largura real desenhada (object-contain, limitada pela altura): ~200px no celular,
// 225-300px no tablet e até ~475px no computador.
const SIZES = "(max-width: 767px) 220px, (max-width: 1023px) 300px, min(38vw, 520px)";

const srcSet = (ext: "avif" | "webp") =>
  WIDTHS.map((w) => `/hero/retrato-${w}.${ext} ${w}w`).join(", ");

const FILL = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  color: "transparent",
} as const;

type Props = { alt: string; className: string };

export default function HeroPortrait({ alt, className }: Props) {
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet("avif")} sizes={SIZES} />
      <img
        src="/hero/retrato-800.webp"
        srcSet={srcSet("webp")}
        sizes={SIZES}
        alt={alt}
        width={1084}
        height={1451}
        fetchPriority="high"
        decoding="async"
        className={className}
        style={FILL}
      />
    </picture>
  );
}
