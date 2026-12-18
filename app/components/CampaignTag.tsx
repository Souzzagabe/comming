"use client";

import { useEffect } from "react";
import { WHATSAPP_GABRIEL } from "@/app/_modelo/contato";

/**
 * Campanhas: guarda utm_source/utm_campaign da URL de chegada (só nesta aba, em sessionStorage)
 * e, quando o visitante clica num link de WhatsApp do Gabriel, acrescenta uma etiqueta curta
 * no fim da mensagem, ex.: "(ref: instagram/natal)". Assim o Gabriel sabe de qual anúncio veio
 * a conversa, mesmo que a pessoa navegue pelos exemplos antes. Sem utm, os links ficam iguais;
 * sem JavaScript, também (o link original continua funcionando).
 */
const KEY = "sg-campanha";
const WA_PREFIX = `https://wa.me/${WHATSAPP_GABRIEL}`;

function limpa(valor: string | null): string {
  return (valor ?? "").replace(/[^\p{L}\p{N}_.-]/gu, "").slice(0, 40);
}

function lerCampanha(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const origem = limpa(params.get("utm_source"));
    const campanha = limpa(params.get("utm_campaign"));
    if (origem || campanha) {
      const ref = [origem, campanha].filter(Boolean).join("/");
      window.sessionStorage.setItem(KEY, ref);
      return ref;
    }
    return window.sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function etiqueta(anchor: HTMLAnchorElement, ref: string): void {
  if (!anchor.href.startsWith(WA_PREFIX) || anchor.dataset.campanha === ref) return;
  try {
    const url = new URL(anchor.href);
    const original = anchor.dataset.textoOriginal ?? url.searchParams.get("text") ?? "";
    anchor.dataset.textoOriginal = original;
    const texto = `${original}${original ? "\n\n" : ""}(ref: ${ref})`;
    // encodeURIComponent (espaço vira %20, não "+"), igual aos links originais do site.
    anchor.href = `${url.origin}${url.pathname}?text=${encodeURIComponent(texto)}`;
    anchor.dataset.campanha = ref;
  } catch {
    /* nunca impedir o clique */
  }
}

export default function CampaignTag() {
  useEffect(() => {
    const ref = lerCampanha();
    if (!ref) return;
    // Captura: ajusta o href antes de o navegador abrir o link (clique, botão do meio, Enter).
    const onPointer = (event: Event) => {
      const alvo = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (alvo instanceof HTMLAnchorElement) etiqueta(alvo, ref);
    };
    document.addEventListener("click", onPointer, true);
    document.addEventListener("auxclick", onPointer, true);
    document.addEventListener("contextmenu", onPointer, true);
    return () => {
      document.removeEventListener("click", onPointer, true);
      document.removeEventListener("auxclick", onPointer, true);
      document.removeEventListener("contextmenu", onPointer, true);
    };
  }, []);

  return null;
}
