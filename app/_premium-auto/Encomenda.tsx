"use client";

import { useId, useState } from "react";

type Props = { tipos: string[]; faixas: string[]; whatsapp: string | null; direct: string };

const ANOS = ["Tanto faz", "2018", "2020", "2022", "2024", "Zero km"];

/**
 * Monta o pedido de carro e manda pelo botão de partida.
 * Com WhatsApp, abre a conversa com o texto pronto. Sem WhatsApp (o caso de hoje), copia o texto e abre o
 * Direct do Instagram, que não aceita mensagem pré-preenchida.
 */
export default function Encomenda({ tipos, faixas, whatsapp, direct }: Props) {
  const id = useId();
  const [tipo, setTipo] = useState(tipos[2] ?? tipos[0]);
  const [faixa, setFaixa] = useState(faixas[1] ?? faixas[0]);
  const [ano, setAno] = useState(ANOS[0]);
  const [desejo, setDesejo] = useState("");
  const [nome, setNome] = useState("");
  const [aviso, setAviso] = useState("");

  const linhas = [
    "Olá, Platinum! Vim pelo site e quero encontrar um carro.",
    `• Tipo: ${tipo}`,
    `• Investimento: ${faixa}`,
    `• Ano: ${ano === "Tanto faz" || ano === "Zero km" ? ano : `a partir de ${ano}`}`,
  ];
  if (desejo.trim()) linhas.push(`• Não pode faltar: ${desejo.trim()}`);
  if (nome.trim()) linhas.push(`Meu nome é ${nome.trim()}.`);
  const mensagem = linhas.join("\n");

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (whatsapp) {
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      await navigator.clipboard.writeText(mensagem);
      setAviso("Pedido copiado. No Direct que abriu, é só colar e enviar.");
    } catch {
      setAviso("O Direct abriu. Se o texto não colar, copie o pedido ao lado.");
    }
    window.open(direct, "_blank", "noopener,noreferrer");
  };

  return (
    <form className="ps-form" onSubmit={enviar}>
      <div className="ps-form-campos">
        <fieldset className="ps-grupo">
          <legend>Que tipo de carro?</legend>
          <div className="ps-chips">
            {tipos.map((t) => (
              <label key={t} className="ps-chip">
                <input type="radio" name={`${id}-tipo`} value={t} checked={tipo === t} onChange={() => setTipo(t)} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="ps-grupo">
          <legend>Quanto quer investir?</legend>
          <div className="ps-chips">
            {faixas.map((f) => (
              <label key={f} className="ps-chip">
                <input type="radio" name={`${id}-faixa`} value={f} checked={faixa === f} onChange={() => setFaixa(f)} />
                <span>{f}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="ps-linha">
          <label className="ps-campo">
            <span>Ano</span>
            <select value={ano} onChange={(e) => setAno(e.target.value)}>
              {ANOS.map((a) => (
                <option key={a} value={a}>
                  {a === "Tanto faz" || a === "Zero km" ? a : `A partir de ${a}`}
                </option>
              ))}
            </select>
          </label>
          <label className="ps-campo">
            <span>Seu nome</span>
            <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="given-name" maxLength={60} />
          </label>
        </div>

        <label className="ps-campo">
          <span>O que não pode faltar?</span>
          <textarea
            rows={3}
            value={desejo}
            onChange={(e) => setDesejo(e.target.value)}
            maxLength={280}
            placeholder="Ex.: câmbio automático, teto solar, até 50 mil km…"
          />
        </label>
      </div>

      <div className="ps-pedido">
        <p className="ps-pedido-rotulo">Seu pedido</p>
        <pre className="ps-pedido-texto" aria-live="polite">
          {mensagem}
        </pre>
        <button type="submit" className="ps-partida">
          <span className="ps-partida-anel" aria-hidden="true" />
          <span className="ps-partida-miolo">
            <small>Engine</small>
            Enviar
            <small>start · stop</small>
          </span>
        </button>
        <p className="ps-pedido-dica">
          {whatsapp ? "Abre o WhatsApp com o texto pronto." : "Copia o pedido e abre o Direct da Platinum."}
        </p>
        <p className="ps-pedido-aviso" role="status">
          {aviso}
        </p>
      </div>
    </form>
  );
}
