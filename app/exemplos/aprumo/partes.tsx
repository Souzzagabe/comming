import { WHATSAPP_GABRIEL } from "../../_modelo/contato";
import { itensDe, LOJA, nomeCheio, peca, reais, total, type Look } from "./dados";

/** Texto que sai pronto do provador. Vai para quem fez o site, porque a loja é fictícia. */
export const mensagem = (look: Look) => {
  const itens = itensDe(look);
  const lista = itens.map((i) => `• ${nomeCheio(i)}${i.tam ? `, tamanho ${i.tam}` : ""}, ${reais(peca(i.id).preco)}`).join("\n");
  return `Oi! Montei este look no provador da ${LOJA.nome} (site de exemplo):\n${lista}\nTotal de exemplo: ${reais(total(look))}\n\nQuero um site assim para a minha loja.`;
};
export const waLook = (look: Look) => `https://wa.me/${WHATSAPP_GABRIEL}?text=${encodeURIComponent(mensagem(look))}`;

const TRACOS = {
  perto: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6",
  longe: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21M7.5 10.5h6",
  manha: "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19",
  tarde: "M7 17a5 5 0 0 1 10 0M2 17h2.5M19.5 17H22M12 5v3.5M4.9 9.9l1.8 1.8M19.1 9.9l-1.8 1.8M4 21h16",
  noite: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.6.5.8 1 .8 1.9h6c0-.9.2-1.4.8-1.9A6 6 0 0 0 12 3Z",
  surpresa: "M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9ZM19 16v4M17 18h4M5 3.5v3M3.5 5h3",
  desfazer: "M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-4",
  tirar: "M6 6l12 12M18 6 6 18",
  medidas: "M3 15.5 15.5 3 21 8.5 8.5 21ZM7 11.5l2 2M10 8.5l3 3M13 5.5l2 2",
  apertado: "M12 4v16M2 12h6.5M6 9l3 3-3 3M22 12h-6.5M18 9l-3 3 3 3",
  certo: "M5 12.5l4.5 4.5L19 7.5",
  largo: "M12 4v16M9 12H2.5M5.5 9l-3 3 3 3M15 12h6.5M18.5 9l3 3-3 3",
} as const;

export function Traco({ de }: { de: keyof typeof TRACOS }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRACOS[de]} />
    </svg>
  );
}

/** Cabide de madeira com gancho de latão. */
export function Cabide() {
  return (
    <svg className="ap-cabide" viewBox="0 0 80 44" aria-hidden="true">
      <path d="M40 23v-6c0-3 5.5-3.5 5.5-8.5a5.5 5.5 0 0 0-11 0" fill="none" stroke="#a9803a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M40 20c9 0 26 9 35 16 3 3 0 7-4 5.5C61 38 49 34 40 34s-21 4-31 7.5C5 43 2 39 5 36c9-7 26-16 35-16Z" fill="#8a5a34" />
      <path d="M40 22c9 0 24 8 33 15" fill="none" stroke="#b98556" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Marca: o fio de prumo que o alfaiate usa para ver se a roupa cai reta. */
export function Marca() {
  return (
    <span className="ap-marca">
      <svg viewBox="0 0 16 64" aria-hidden="true">
        <path d="M8 0v44" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 44h6l1.5 6L8 63l-4.5-13Z" fill="currentColor" />
      </svg>
      Aprumo
    </span>
  );
}
