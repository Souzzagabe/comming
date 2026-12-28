"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { CorteControle, CorteEstado, Pente } from "./palco/tipos";

const PENTES: readonly Pente[] = [3, 2, 1, 0];
const INICIO: CorteEstado = { cortado: 0, pente: 1, pronto: false, demo: true };

function assina(avisa: () => void) {
  window.addEventListener("mz:corte", avisa);
  return () => window.removeEventListener("mz:corte", avisa);
}
const controleAtual = (): CorteControle | null => window.__mzCorte ?? null;
const semControle = () => null;

/** Botões da máquina por cima da peça 3D. Enquanto o 3D não chega (ou não existe), só o texto aparece. */
export default function Maquina() {
  const campo = useRef<HTMLDivElement>(null);
  const controle = useSyncExternalStore(assina, controleAtual, semControle);
  const [estado, setEstado] = useState<CorteEstado>(INICIO);
  const [som, setSom] = useState(false);

  useEffect(() => {
    if (!controle || !campo.current) return;
    const solta = controle.liga(campo.current);
    controle.pente(INICIO.pente);
    const para = controle.onMuda((n) =>
      setEstado((a) =>
        Math.round(a.cortado * 100) === Math.round(n.cortado * 100) && a.pente === n.pente && a.pronto === n.pronto && a.demo === n.demo ? a : { ...n },
      ),
    );
    return () => {
      solta();
      para();
    };
  }, [controle]);

  const pct = Math.round(Math.min(1, Math.max(0, estado.cortado)) * 100);
  return (
    <>
      {/* o corte põe o foco aqui quando a pessoa arrasta; a moldura só interessa a quem veio pelo teclado */}
      <div
        ref={campo}
        className="mz-maquina__campo"
        aria-hidden="true"
        onPointerDown={(ev) => ev.currentTarget.setAttribute("data-ponteiro", "")}
        onKeyDown={(ev) => ev.currentTarget.removeAttribute("data-ponteiro")}
        onBlur={(ev) => ev.currentTarget.removeAttribute("data-ponteiro")}
      />
      {controle ? (
        <div className="mz-maquina__mesa">
          <p className="mz-maquina__dica">{estado.pronto ? "Ficou na régua." : "Escolha o pente e arraste no cabelo."}</p>
          <div className="mz-pentes" role="group" aria-label="Pente da máquina">
            {PENTES.map((p) => (
              <button key={p} type="button" aria-pressed={estado.pente === p} onClick={() => controle.pente(p)} aria-label={p === 0 ? "Zero, sem pente" : `Pente ${p}`}>
                <i style={{ "--h": p } as CSSProperties} aria-hidden="true" />
                {p === 0 ? "Zero" : p}
              </button>
            ))}
          </div>
          <div className="mz-maquina__acoes">
            <button type="button" onClick={() => controle.desenho()}>
              Fazer o desenho
            </button>
            <button type="button" onClick={() => controle.recomeca()}>
              Deixar crescer
            </button>
            <button
              type="button"
              aria-pressed={som}
              onClick={() => {
                controle.som(!som);
                setSom(!som);
              }}
            >
              {som ? "Som ligado" : "Ligar o som"}
            </button>
          </div>
          <div className="mz-maquina__medida" style={{ "--v": pct / 100 } as CSSProperties} role="progressbar" aria-label="Quanto já foi cortado" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} />
        </div>
      ) : null}
    </>
  );
}
