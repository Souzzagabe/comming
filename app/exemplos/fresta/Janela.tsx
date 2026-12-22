"use client";

import { useEffect, useRef, useState } from "react";
import { horaTexto, luzDaHora } from "./luz";

const LAMINAS = 20;
const MATERIAIS = [
  { nome: "Branco", a: "#f7f8fa", b: "#c4ccd6" },
  { nome: "Madeira", a: "#c4864a", b: "#7d4a20" },
  { nome: "Grafite", a: "#565e6b", b: "#272c35" },
  { nome: "Petróleo", a: "#2a7f8c", b: "#0f4552" },
];

/** Janela viva: abre, sobe e muda a luz da sala conforme a hora. */
export default function Janela() {
  const sala = useRef<HTMLElement>(null);
  const vao = useRef<HTMLDivElement>(null);
  const corda = useRef<HTMLButtonElement>(null);
  const estado = useRef({ abre: 0.62, sobe: 0, hora: 16 });
  const aplicar = useRef<(p: Partial<{ abre: number; sobe: number; hora: number }>) => void>(() => {});
  const parar = useRef<() => void>(() => {});
  const cAbre = useRef<HTMLInputElement>(null);
  const cSobe = useRef<HTMLInputElement>(null);
  const cHora = useRef<HTMLInputElement>(null);
  const relogio = useRef<HTMLOutputElement>(null);
  const [mat, setMat] = useState(0);

  useEffect(() => {
    const s = sala.current!;
    const v = vao.current!;
    const laminas = [...v.querySelectorAll<HTMLElement>(".fr-lamina")];
    const base = v.querySelector<HTMLElement>(".fr-base")!;
    let quadro = 0;

    const pintar = () => {
      quadro = 0;
      const { abre, sobe, hora } = estado.current;
      const H = v.clientHeight;
      const passo = (H * 0.965) / LAMINAS;
      const fina = Math.max(3.5, H * 0.008);
      const fim = H * 0.965 * (1 - sobe) + LAMINAS * fina * sobe;
      const giro = 4 + abre * 80;
      laminas.forEach((l, i) => {
        const y = Math.min(i * passo, fim - (LAMINAS - i) * fina);
        const junta = Math.min(1, Math.max(0, (i * passo - y) / passo));
        l.style.transform = `translate3d(0,${y}px,0) rotateX(${-(giro + (84 - giro) * junta)}deg)`;
      });
      base.style.transform = `translate3d(0,${fim}px,0)`;
      corda.current!.style.setProperty("--puxa", String(sobe));
      const l = luzDaHora(hora);
      const poe = (k: string, x: string | number) => s.style.setProperty(k, String(x));
      poe("--alto", l.alto);
      poe("--baixo", l.baixo);
      poe("--parede", l.parede);
      poe("--luz", l.luz);
      poe("--tinta", l.tinta);
      poe("--noite", l.noite.toFixed(3));
      poe("--sx", `${l.solX}%`);
      poe("--sy", `${l.solY}%`);
      poe("--inclina", `${l.inclina}deg`);
      // quanto de luz passa: pelas frestas e pelo vão livre embaixo
      const passa = Math.sin(abre * Math.PI * 0.5);
      poe("--fresta", (passa * 0.86).toFixed(3));
      poe("--livre", (1 - fim / H).toFixed(3));
      poe("--entra", ((passa * (fim / H) + (1 - fim / H)) * l.forca).toFixed(3));
      poe("--forca", l.forca.toFixed(3));
      if (relogio.current) relogio.current.textContent = horaTexto(hora);
      cHora.current?.setAttribute("aria-valuetext", horaTexto(hora));
    };
    const pedir = () => {
      if (!quadro) quadro = requestAnimationFrame(pintar);
    };
    aplicar.current = (p) => {
      Object.assign(estado.current, p);
      const e = estado.current;
      if (cAbre.current) cAbre.current.value = String(Math.round(e.abre * 100));
      if (cSobe.current) cSobe.current.value = String(Math.round(e.sobe * 100));
      if (cHora.current) cHora.current.value = String(Math.round(e.hora * 4) / 4);
      pedir();
    };
    const obs = new ResizeObserver(pedir);
    obs.observe(v);

    // Abertura: a persiana abre e o dia anda até o fim da tarde.
    let demo = 0;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t0 = performance.now() + 500;
      const suave = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
      const andar = (t: number) => {
        const f = Math.min(1, Math.max(0, (t - t0) / 3600));
        aplicar.current({ abre: 0.04 + 0.58 * suave(Math.min(1, f * 1.7)), hora: 7 + 9.75 * suave(f), sobe: 0 });
        demo = f < 1 ? requestAnimationFrame(andar) : 0;
      };
      aplicar.current({ abre: 0.04, hora: 7 });
      demo = requestAnimationFrame(andar);
    } else pintar();
    parar.current = () => {
      cancelAnimationFrame(demo);
      demo = 0;
    };

    // Corda: puxar para baixo sobe a persiana.
    const cd = corda.current!;
    let y0 = 0;
    let s0 = 0;
    let pego = false;
    const descer = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pego = true;
      parar.current();
      y0 = e.clientY;
      s0 = estado.current.sobe;
      cd.setPointerCapture(e.pointerId);
    };
    const mover = (e: PointerEvent) => {
      if (pego) aplicar.current({ sobe: Math.min(1, Math.max(0, s0 + (e.clientY - y0) / (v.clientHeight * 0.45))) });
    };
    const soltar = () => {
      pego = false;
    };
    cd.addEventListener("pointerdown", descer);
    cd.addEventListener("pointermove", mover);
    cd.addEventListener("pointerup", soltar);
    cd.addEventListener("pointercancel", soltar);
    return () => {
      parar.current();
      cancelAnimationFrame(quadro);
      obs.disconnect();
      cd.removeEventListener("pointerdown", descer);
      cd.removeEventListener("pointermove", mover);
      cd.removeEventListener("pointerup", soltar);
      cd.removeEventListener("pointercancel", soltar);
    };
  }, []);

  const mudar = (k: "abre" | "sobe" | "hora", valor: number) => {
    parar.current();
    aplicar.current({ [k]: valor });
  };
  // Pelo teclado, a corda sobe ou desce de uma vez.
  const teclaCorda = (e: React.MouseEvent) => {
    if (e.detail !== 0) return;
    parar.current();
    aplicar.current({ sobe: estado.current.sobe > 0.5 ? 0 : 1 });
  };

  return (
    <section ref={sala} className="fr-sala" style={{ "--la": MATERIAIS[mat].a, "--lb": MATERIAIS[mat].b } as React.CSSProperties}>
      <div className="fr-chao" aria-hidden="true">
        <div className="fr-luz">
          <i />
          <i />
        </div>
      </div>
      <header className="fr-topo">
        <span className="fr-logo">
          <svg viewBox="0 0 30 30" aria-hidden="true">
            <path d="M2 3h26v4H2zm2 8h22v3H4zm3 7h16v2H7zm4 6h8v2h-8z" fill="currentColor" />
          </svg>
          Fresta
        </span>
        <a href="#fr-medida">Medir minha janela</a>
      </header>

      <div className="fr-texto">
        <h1>
          A luz entra <br />
          quando você quer.
        </h1>
        <p>Persianas e cortinas sob medida, instaladas na sua casa.</p>
      </div>

      <div className="fr-janela">
        <div ref={vao} className="fr-vao">
          <div className="fr-vista" aria-hidden="true">
            <b className="fr-sol" />
            <b className="fr-lua" />
            <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice">
              <path className="fr-m1" d="M0 392q90-66 170-34t150-52q74-34 150 22t160-18 170 40v250H0z" />
              <path className="fr-m2" d="M0 440q120-54 230-18t240-18 330 10v190H0z" />
              <g className="fr-predios">
                <path d="M70 452v-96h44v96zm52 0V322h36v130zm46 0v-70h52v70zm366 0V340h40v112zm48 0V300h32v152zm40 0v-84h56v84zm64 0V356h34v96z" />
              </g>
              <g className="fr-acesas">
                <path d="M78 366h8v8h-8zm18 20h8v8h-8zm-18 26h8v8h-8zm52-80h7v8h-7zm14 26h7v8h-7zm-14 30h7v8h-7zm14 28h7v8h-7zm34-22h9v8h-9zm22 18h9v8h-9zm346-66h8v8h-8zm16 24h8v8h-8zm-16 34h8v8h-8zm48-94h7v8h-7zm12 32h7v8h-7zm-12 36h7v8h-7zm44 0h9v8h-9zm24 22h9v8h-9zm36-32h8v8h-8zm12 30h8v8h-8z" />
              </g>
              <path className="fr-agua" d="M0 452h800v148H0z" />
              <path className="fr-brilho" d="M250 474h180M300 496h240M210 520h150M430 524h170M280 550h260" />
              <path className="fr-m3" d="M0 600V470q36-34 66-10 22-46 62-18 40-10 44 34 44 4 52 44 40 8 62 80zM800 600V500q-30-30-56-6-30-26-54 8-40 0-46 38-34 8-48 60z" />
            </svg>
          </div>
          <div className="fr-persiana" aria-hidden="true">
            {Array.from({ length: LAMINAS }, (_, i) => (
              // posição inicial igual à do cálculo: a persiana já nasce montada, mesmo sem JavaScript
              <span key={i} className="fr-lamina" style={{ transform: `translateY(${(i * 90.2).toFixed(1)}%) rotateX(-54deg)` }} />
            ))}
            <span className="fr-fio" />
            <span className="fr-fio" />
            <span className="fr-base" />
          </div>
          <span className="fr-caixa" aria-hidden="true" />
        </div>
        <button ref={corda} type="button" className="fr-corda" onClick={teclaCorda} aria-label="Corda: subir ou descer a persiana">
          <i />
        </button>
      </div>

      <div className="fr-comandos">
        <label>
          <span>Abrir</span>
          <input ref={cAbre} type="range" min={0} max={100} defaultValue={62} onChange={(e) => mudar("abre", Number(e.target.value) / 100)} />
        </label>
        <label>
          <span>Subir</span>
          <input ref={cSobe} type="range" min={0} max={100} defaultValue={0} onChange={(e) => mudar("sobe", Number(e.target.value) / 100)} />
        </label>
        <label>
          <span>
            Hora <output ref={relogio}>16h00</output>
          </span>
          <input ref={cHora} type="range" min={6} max={22} step={0.25} defaultValue={16} onChange={(e) => mudar("hora", Number(e.target.value))} />
        </label>
        <fieldset>
          <legend className="vt-sr">Cor da persiana</legend>
          {MATERIAIS.map((m, i) => (
            <label key={m.nome} title={m.nome}>
              <input type="radio" name="fr-mat" checked={i === mat} onChange={() => setMat(i)} aria-label={m.nome} />
              <i style={{ background: `linear-gradient(${m.a} 0 60%, ${m.b} 60%)` }} />
            </label>
          ))}
        </fieldset>
      </div>
    </section>
  );
}
