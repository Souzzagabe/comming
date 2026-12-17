"use client";

import { useState } from "react";

/**
 * Mostra, de forma ilustrativa, o que um leitor automático pode extrair de um currículo
 * cheio de colunas e ícones, comparado com um currículo simples de uma coluna.
 */
type Modo = "enfeitado" | "simples";

const EXTRAIDO_ENFEITADO = [
  "SEU NOME ●●●●○ Excel EXPERIÊNCIA",
  "☎ (00) 0000 Analista Financeiro ▮▮▮▮▯",
  "Inglês ✉ Nome da Empresa 02/2022 -",
  "HABILIDADES ●●●○○ atual Conciliação",
  "Power BI ▮▮▯▯▯ bancária de 6 contas e o",
  "⌂ Cidade fechamento mensal ★★★★",
];

const EXTRAIDO_SIMPLES = [
  "SEU NOME COMPLETO",
  "Analista Financeiro | Contas a Pagar e Receber",
  "EXPERIÊNCIA PROFISSIONAL",
  "Analista Financeiro | Nome da Empresa | 02/2022 - atual",
  "• Conduzo a conciliação bancária de 6 contas",
  "COMPETÊNCIAS: Conciliação bancária | Excel | Power BI",
];

export default function LeituraRobo() {
  const [modo, setModo] = useState<Modo>("enfeitado");
  const enfeitado = modo === "enfeitado";

  return (
    <div className="cv-robo">
      <div className="cv-robo-abas" role="tablist" aria-label="Escolha o tipo de currículo">
        <button
          type="button"
          role="tab"
          aria-selected={enfeitado}
          className={enfeitado ? "is-on" : ""}
          onClick={() => setModo("enfeitado")}
        >
          Com colunas e ícones
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!enfeitado}
          className={!enfeitado ? "is-on" : ""}
          onClick={() => setModo("simples")}
        >
          Modelo do kit
        </button>
      </div>

      <div className="cv-robo-grade">
        <figure
          className="cv-robo-papel"
          aria-label={enfeitado ? "Currículo com duas colunas" : "Currículo de uma coluna"}
        >
          {enfeitado ? (
            <div className="cv-mock cv-mock-enfeitado" aria-hidden="true">
              <div className="cv-mock-lado">
                <span className="cv-mock-foto" />
                <span className="cv-mock-l cv-w70" />
                <span className="cv-mock-ic">☎ ✉ ⌂</span>
                <span className="cv-mock-sub">Habilidades</span>
                <span className="cv-mock-barra">
                  <i style={{ width: "80%" }} />
                </span>
                <span className="cv-mock-barra">
                  <i style={{ width: "55%" }} />
                </span>
                <span className="cv-mock-barra">
                  <i style={{ width: "65%" }} />
                </span>
                <span className="cv-mock-sub">Idiomas</span>
                <span className="cv-mock-bolas">●●●○○</span>
              </div>
              <div className="cv-mock-main">
                <span className="cv-mock-nome" />
                <span className="cv-mock-l cv-w60" />
                <span className="cv-mock-caixa">
                  <span className="cv-mock-l cv-w90" />
                  <span className="cv-mock-l cv-w80" />
                </span>
                <span className="cv-mock-sub">Experiência</span>
                <span className="cv-mock-l cv-w90" />
                <span className="cv-mock-l cv-w70" />
                <span className="cv-mock-l cv-w80" />
                <span className="cv-mock-estrelas">★★★★☆</span>
              </div>
            </div>
          ) : (
            <div className="cv-mock cv-mock-simples" aria-hidden="true">
              <span className="cv-mock-nome" />
              <span className="cv-mock-l cv-w60" />
              <span className="cv-mock-l cv-w50" />
              <span className="cv-mock-sub">Experiência profissional</span>
              <span className="cv-mock-l cv-w90" />
              <span className="cv-mock-l cv-w80" />
              <span className="cv-mock-l cv-w85" />
              <span className="cv-mock-sub">Formação</span>
              <span className="cv-mock-l cv-w70" />
              <span className="cv-mock-sub">Competências</span>
              <span className="cv-mock-l cv-w90" />
            </div>
          )}
          <span className="cv-robo-feixe" aria-hidden="true" />
        </figure>

        <div className={`cv-robo-saida ${enfeitado ? "is-ruim" : "is-bom"}`}>
          <p className="cv-robo-rotulo">O que o sistema pode extrair</p>
          <pre>
            {(enfeitado ? EXTRAIDO_ENFEITADO : EXTRAIDO_SIMPLES).map((l) => (
              <span key={l}>{l}</span>
            ))}
          </pre>
          <p className="cv-robo-veredito">
            {enfeitado
              ? "Texto embaralhado: cargo, datas e habilidades se misturam e as barrinhas viram lixo."
              : "Texto na ordem certa: cargo, empresa, datas e palavras da vaga aparecem limpas."}
          </p>
        </div>
      </div>
      <p className="cv-nota">
        Exemplo ilustrativo. Cada sistema lê de um jeito, mas colunas, tabelas e ícones são os
        vilões mais comuns.
      </p>
    </div>
  );
}
