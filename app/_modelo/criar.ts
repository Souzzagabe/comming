import { padraoDoSegmento, type Identidade } from "./segmentos";
import type { SegmentoId, SiteNegocio } from "./tipos";

type Entrada = Omit<SiteNegocio, keyof ReturnType<typeof padraoDoSegmento> | "segmento" | "cidade"> &
  Partial<ReturnType<typeof padraoDoSegmento>> &
  Pick<Identidade, "artigo" | "onde"> & { cidade?: string };

/** Monta um site a partir dos padrões do segmento: só é preciso passar o que muda. */
export function criarSite(segmento: SegmentoId, entrada: Entrada): SiteNegocio {
  const { artigo, onde, cidade = "Porto Alegre", ...resto } = entrada;
  let padrao = padraoDoSegmento(segmento, { nome: entrada.nome, artigo, onde: onde ?? `em ${cidade}` });
  if (!entrada.whatsapp) {
    // Sem WhatsApp (telefone fixo), os textos padrão não podem prometer agendamento por lá.
    const canal = (t: string) => t.replaceAll("pelo WhatsApp", "por telefone");
    padrao = {
      ...padrao,
      subtitulo: canal(padrao.subtitulo),
      diferenciais: padrao.diferenciais.map((d) => ({ ...d, texto: canal(d.texto) })),
    };
  }
  return { ...padrao, ...resto, cidade, segmento };
}

/** "(51) 98478-7032" vira "5551984787032" se for celular; telefone fixo não tem WhatsApp garantido. */
export function whatsappDoCelular(telefone?: string): string | undefined {
  const d = (telefone ?? "").replace(/\D/g, "");
  return d.length === 11 && d[2] === "9" ? `55${d}` : undefined;
}
