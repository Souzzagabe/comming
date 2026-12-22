"use client";

import { useEffect, useRef, type ReactNode } from "react";

const PASSOS = 4;
const CANTOS = ["te", "td", "bd", "be"] as const;
/** faixa de baixo do vídeo, onde ficam os controles nativos: ali o arrasto é do navegador */
const CONTROLES = 96;

const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Aparelho em 3D (só CSS) em volta de uma tela de verdade: frente, verso e laterais.
 * Gira ao arrastar, acompanha de leve o mouse e a rolagem e sempre volta para a frente.
 * O laço só roda enquanto há movimento; com movimento reduzido fica parado de frente.
 */
export default function Celular3D({ children }: { children: ReactNode }) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const corpoRef = useRef<HTMLDivElement>(null);
  const brilhoRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const caixa = caixaRef.current;
    const corpo = corpoRef.current;
    const brilho = brilhoRef.current;
    if (!caixa || !corpo || !brilho) return;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)");

    let quadro = 0;
    let antes = 0;
    let naTela = false;
    // giro do dedo (graus), velocidade e espera antes de voltar para a frente
    let gy = 0;
    let gx = 0;
    let vy = 0;
    let espera = 0;
    // embalo do dedo: só ele adia a volta (a velocidade da própria volta não conta)
    let embalo = false;
    // inclinação leve (mouse + rolagem): valor e alvo
    let ix = 0;
    let iy = 0;
    let rolagem = 0;
    let mx = 0;
    let my = 0;
    let dedo: { id: number; x: number; y: number; t: number; pego: boolean } | null = null;
    let engolir = false;

    let virado = false;
    const desenhar = () => {
      const y = gy + iy;
      const x = gx + ix;
      // o verso só vira camada quando pode ser visto
      if (Math.abs(y) > 45 !== virado) {
        virado = !virado;
        caixa.toggleAttribute("data-virado", virado);
      }
      corpo.style.transform = `rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
      brilho.style.transform = `translate3d(${(limitar(y * 2.2, -70, 70) - 6).toFixed(1)}%,0,0)`;
    };

    const passo = (agora: number) => {
      const dt = Math.min(0.04, (agora - antes) / 1000 || 0.016);
      antes = agora;
      const alvoY = rolagem + mx * 9;
      const alvoX = -my * 7;
      const s = 1 - Math.exp(-dt * 7);
      ix += (alvoX - ix) * s;
      iy += (alvoY - iy) * s;

      if (!dedo?.pego) {
        const casa = Math.round(gy / 360) * 360;
        const longe = Math.abs(gy - casa) > 100;
        if (embalo && Math.abs(vy) > 40) {
          gy += vy * dt;
          vy *= Math.exp(-dt * 1.9);
          espera = longe ? 1.1 : 0.12;
        } else if (espera > 0) {
          embalo = false;
          gy += vy * dt;
          vy *= Math.exp(-dt * 5);
          espera -= dt;
        } else {
          vy += (casa - gy) * 26 * dt;
          vy *= Math.exp(-dt * 7.5);
          gy += vy * dt;
        }
        gx += (0 - gx) * (1 - Math.exp(-dt * 5));
        if (Math.abs(gy - casa) < 0.05 && Math.abs(vy) < 0.4 && espera <= 0) {
          gy = 0;
          vy = 0;
        }
      }
      desenhar();

      const parado =
        !dedo &&
        gy === 0 &&
        Math.abs(gx) < 0.05 &&
        Math.abs(alvoX - ix) < 0.03 &&
        Math.abs(alvoY - iy) < 0.03;
      quadro = parado || !naTela || document.hidden ? 0 : requestAnimationFrame(passo);
    };
    const acordar = () => {
      if (quadro || !naTela || calmo.matches) return;
      antes = performance.now();
      quadro = requestAnimationFrame(passo);
    };

    const aoRolar = () => {
      if (!naTela || calmo.matches) return;
      const r = caixa.getBoundingClientRect();
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      // no meio da tela fica de frente, para a tela ser lida sem distorção
      const fora = Math.sign(p) * Math.max(0, Math.abs(p) - 0.12);
      rolagem = limitar(fora * 62, -30, 30);
      acordar();
    };

    const naBarra = (e: PointerEvent) => {
      const r = caixa.getBoundingClientRect();
      return Math.abs(gy) < 40 && e.clientY > r.bottom - CONTROLES;
    };
    const desceu = (e: PointerEvent) => {
      engolir = false;
      if (calmo.matches || e.button !== 0 || naBarra(e)) return;
      dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, pego: false };
    };
    const moveu = (e: PointerEvent) => {
      if (calmo.matches) return;
      if (e.pointerType === "mouse" && !dedo) {
        const r = caixa.getBoundingClientRect();
        mx = limitar((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
        my = limitar((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
        acordar();
        return;
      }
      if (!dedo || dedo.id !== e.pointerId) return;
      const dx = e.clientX - dedo.x;
      const dy = e.clientY - dedo.y;
      if (!dedo.pego) {
        if (Math.abs(dx) < 6) return;
        dedo.pego = true;
        engolir = true;
        caixa.setPointerCapture(e.pointerId);
        caixa.dataset.pego = "";
      }
      const dt = Math.max(0.004, (e.timeStamp - dedo.t) / 1000);
      gy += dx * 0.62;
      gx = limitar(gx - dy * 0.16, -24, 24);
      vy = vy * 0.6 + limitar((dx * 0.62) / dt, -900, 900) * 0.4;
      dedo.x = e.clientX;
      dedo.y = e.clientY;
      dedo.t = e.timeStamp;
      acordar();
    };
    const soltou = (e: PointerEvent) => {
      if (!dedo || dedo.id !== e.pointerId) return;
      if (e.timeStamp - dedo.t > 90) vy = 0;
      if (dedo.pego) {
        espera = 0.1;
        embalo = true;
      }
      dedo = null;
      delete caixa.dataset.pego;
      acordar();
    };
    const saiu = () => {
      mx = 0;
      my = 0;
      acordar();
    };
    // depois de arrastar, o clique não pode pausar o vídeo
    const clicou = (e: MouseEvent) => {
      if (!engolir) return;
      engolir = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // quem chega pelo teclado precisa ver os controles: volta de frente
    const focou = () => {
      if (dedo) return;
      gy %= 360;
      embalo = false;
      espera = 0;
      vy = 0;
      acordar();
    };
    const mudou = () => {
      if (!calmo.matches) return aoRolar();
      cancelAnimationFrame(quadro);
      quadro = 0;
      gx = gy = vy = ix = iy = 0;
      corpo.style.transform = "";
      brilho.style.transform = "";
    };

    const olho = new IntersectionObserver(
      ([v]) => {
        naTela = v.isIntersecting;
        caixa.toggleAttribute("data-vivo", naTela && !calmo.matches);
        if (naTela) aoRolar();
      },
      { rootMargin: "60px 0px" },
    );
    olho.observe(caixa);
    window.addEventListener("scroll", aoRolar, { passive: true });
    document.addEventListener("visibilitychange", acordar);
    calmo.addEventListener("change", mudou);
    caixa.addEventListener("pointerdown", desceu);
    caixa.addEventListener("pointermove", moveu);
    caixa.addEventListener("pointerup", soltou);
    caixa.addEventListener("pointercancel", soltou);
    caixa.addEventListener("pointerleave", saiu);
    caixa.addEventListener("click", clicou, true);
    caixa.addEventListener("focusin", focou);
    return () => {
      cancelAnimationFrame(quadro);
      olho.disconnect();
      window.removeEventListener("scroll", aoRolar);
      document.removeEventListener("visibilitychange", acordar);
      calmo.removeEventListener("change", mudou);
      caixa.removeEventListener("pointerdown", desceu);
      caixa.removeEventListener("pointermove", moveu);
      caixa.removeEventListener("pointerup", soltou);
      caixa.removeEventListener("pointercancel", soltou);
      caixa.removeEventListener("pointerleave", saiu);
      caixa.removeEventListener("click", clicou, true);
      caixa.removeEventListener("focusin", focou);
    };
  }, []);

  return (
    <div ref={caixaRef} className="aparelho">
      <div ref={corpoRef} className="aparelho-corpo">
        <span className="aparelho-sombra" aria-hidden="true" />
        <div className="aparelho-verso" aria-hidden="true">
          <span className="aparelho-camera">
            <i />
            <i />
            <b />
          </span>
          <span className="aparelho-marca">GSEC</span>
        </div>
        <span className="aparelho-lados" aria-hidden="true">
          <i className="lado lado-e" />
          <i className="lado lado-d" />
          <i className="lado lado-t" />
          <i className="lado lado-b" />
          {CANTOS.map((canto, c) => (
            <span key={canto} className={`canto canto-${canto}`}>
              {Array.from({ length: PASSOS }, (_, i) => (
                <i
                  key={i}
                  style={{
                    transform: `rotateZ(${c * 90 - 90 + ((i + 0.5) * 90) / PASSOS}deg) translateY(calc(var(--raio) * -1)) rotateX(90deg)`,
                  }}
                />
              ))}
            </span>
          ))}
        </span>
        <div className="aparelho-frente">
          {children}
          <span className="aparelho-vidro" aria-hidden="true">
            <span ref={brilhoRef} className="aparelho-brilho" />
          </span>
        </div>
      </div>
    </div>
  );
}
