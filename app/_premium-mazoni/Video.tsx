"use client";

import { useEffect, useRef, useState } from "react";
import { VIDEOS } from "./fotos";

/** Vídeo curto e mudo. A foto vem primeiro; o arquivo só baixa perto da tela e nunca com movimento reduzido ou economia de dados. */
export default function Video({ nome }: { nome: string }) {
  const v = VIDEOS[nome];
  const ref = useRef<HTMLVideoElement>(null);
  const [toca, setToca] = useState(false);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !v) return;
    const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (rede?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const perto = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return el.pause();
        if (!el.src) el.src = v.mp4;
        if (!pausado) void el.play().catch(() => undefined);
      },
      { rootMargin: "25% 0px" },
    );
    perto.observe(el);
    return () => perto.disconnect();
  }, [v, pausado]);

  if (!v) return null;
  return (
    <div className="mz-video" data-toca={toca || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={v.poster} width={v.w} height={v.h} alt={v.alt} loading="lazy" decoding="async" />
      <video ref={ref} width={v.w} height={v.h} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} onPlaying={() => setToca(true)} />
      {toca ? (
        <button
          type="button"
          onClick={() => {
            if (pausado) void ref.current?.play().catch(() => undefined);
            else ref.current?.pause();
            setPausado(!pausado);
          }}
        >
          {pausado ? "Continuar" : "Pausar"}
          <span className="mz-oculto"> o vídeo do chope</span>
        </button>
      ) : null}
    </div>
  );
}
