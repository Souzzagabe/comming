"use client";

import { waExemplo } from "../../_vitrine/Faixa";
import { itensDe } from "./dados";
import { useGuarda } from "./guarda";
import { mensagem, waLook } from "./partes";

/** Fecha a página com a mensagem que o provador escreveu. */
export default function Fim() {
  const look = useGuarda("look");
  const tem = itensDe(look).length > 0;
  return (
    <section className="ap-fim" aria-labelledby="ap-fim-t">
      <div>
        <h2 id="ap-fim-t">O cliente já chega com o look escolhido</h2>
        <p>Esta é a mensagem que o provador escreveu com as peças de agora. Num site de verdade, ela cai direto no WhatsApp da loja.</p>
        <div className="ap-botoes">
          <a href={tem ? waLook(look) : waExemplo("Aprumo")} target="_blank" rel="noopener noreferrer">
            Quero um site assim<span className="vt-sr"> (abre em nova aba)</span>
          </a>
          <a href="#provador">Voltar ao provador</a>
        </div>
      </div>
      <p className="ap-conversa">{tem ? mensagem(look) : "Nenhuma peça no look ainda. Volte ao provador e puxe uma da arara."}</p>
    </section>
  );
}
