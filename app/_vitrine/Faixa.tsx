import Link from "next/link";
import { WHATSAPP_GABRIEL } from "../_modelo/contato";
import "./vitrine.css";

/** Peças comuns dos exemplos interativos: aviso de empresa fictícia no topo e assinatura no fim. */
export const waExemplo = (nome: string) =>
  `https://wa.me/${WHATSAPP_GABRIEL}?text=${encodeURIComponent(
    `Olá, Gabriel! Vi o site de exemplo "${nome}" e quero um site assim para o meu negócio.`,
  )}`;

export function Faixa({ nome }: { nome: string }) {
  return (
    <div className="vt-faixa" role="note">
      <span>
        Site de exemplo<span className="vt-longo"> · empresa fictícia, criado por Gabriel de Souza</span>
      </span>
      <a href={waExemplo(nome)} target="_blank" rel="noopener noreferrer">
        Quero um assim<span className="vt-sr"> (abre em nova aba)</span>
      </a>
    </div>
  );
}

export function Assinatura({ nome }: { nome: string }) {
  return (
    <footer className="vt-assina">
      <span>{nome} · empresa fictícia, textos e preços ilustrativos</span>
      <Link href="/sites-para-negocios">Site feito por Souzzagabe</Link>
    </footer>
  );
}
