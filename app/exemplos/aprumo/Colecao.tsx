"use client";

import { useEffect, useRef } from "react";
import { corDe, mini, peca, PECAS, reais, type Lugar } from "./dados";
import { guarda, useGuarda } from "./guarda";
import { Cabide } from "./partes";

const pende = (l: Lugar[]) => l.flatMap((x) => PECAS.filter((p) => p.lugar === x).map((p) => p.id));
const TRILHOS = [
  { nome: "Casacos e parte de cima", pecas: pende(["casaco", "cima"]) },
  { nome: "Vestido, parte de baixo e calçado", pecas: pende(["inteiro", "baixo", "pes"]) },
].filter((t) => t.pecas.length);

/** A arara inteira: as peças balançam no cabide conforme a página ou a arara anda. */
export default function Colecao() {
  const raiz = useRef<HTMLElement>(null);
  const quem = useGuarda("quem");
  const look = useGuarda("look");
  const cores = useGuarda("cores");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sec = raiz.current!;
    const trilhos = [...sec.querySelectorAll<HTMLElement>(".ap-trilho")].map((el) => ({
      el,
      x: el.scrollLeft,
      pecas: [...el.querySelectorAll<HTMLElement>("li:not(.ap-prateleira) > .ap-pende")].map((p, i) => ({ p, a: 0, v: 0, m: 0.75 + ((i * 7) % 5) * 0.11 })),
    }));
    let y = window.scrollY;
    let quadro = 0;
    let antes = 0;
    const passo = (t: number) => {
      quadro = requestAnimationFrame(passo);
      const dt = Math.min(0.034, (t - antes) / 1000);
      antes = t;
      const dy = window.scrollY - y;
      y = window.scrollY;
      for (const tr of trilhos) {
        const dx = tr.el.scrollLeft - tr.x;
        tr.x = tr.el.scrollLeft;
        const empurra = Math.max(-60, Math.min(60, dx * 1.5 + dy * 0.5));
        for (const s of tr.pecas) {
          s.v += (-s.a * 55 * s.m + empurra * 9 * s.m) * dt;
          s.v *= Math.exp(-2.1 * dt);
          s.a = Math.max(-13, Math.min(13, s.a + s.v * dt));
          s.p.style.setProperty("--g", s.a.toFixed(2));
        }
      }
    };
    const olho = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(quadro);
      if (!e.isIntersecting) return;
      y = window.scrollY;
      antes = performance.now();
      quadro = requestAnimationFrame(passo);
    });
    olho.observe(sec);
    return () => {
      olho.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, []);

  const provar = (id: string) => {
    if (!guarda.vestida(id)) guarda.vestir(id);
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calmo ? "auto" : "smooth" });
  };

  return (
    <section ref={raiz} id="colecao" className="ap-colecao" aria-labelledby="ap-colecao-t">
      <div className="ap-cab">
        <h2 id="ap-colecao-t">Tudo o que está na arara</h2>
        <p>{PECAS.length} peças que combinam entre si. Troque a cor aqui mesmo e mande para o provador.</p>
      </div>
      {TRILHOS.map((t) => (
        <ul key={t.nome} className="ap-trilho" aria-label={t.nome} tabIndex={0}>
          {t.pecas.map((id) => {
            const p = peca(id);
            const cor = corDe(p, cores[id]);
            const ja = look[p.lugar]?.id === id;
            return (
              <li key={id} className={p.lugar === "pes" ? "ap-prateleira" : undefined}>
                <div className="ap-pende">
                  {p.lugar !== "pes" && <Cabide />}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mini(id, cor.id, quem)} alt={`${p.nome} ${cor.nome}`} width={320} height={384} loading="lazy" draggable={false} />
                </div>
                <div className="ap-ficha">
                  <h3>
                    {p.nome} <span>{reais(p.preco)}</span>
                  </h3>
                  <p>{p.texto}</p>
                  <div className="ap-cores" role="group" aria-label={`Cor: ${p.nome}`}>
                    {p.cores.map((c) => (
                      <button key={c.id} type="button" aria-pressed={c.id === cor.id} aria-label={c.nome} title={c.nome} onClick={() => guarda.pintar(id, c.id)}>
                        <i style={{ background: c.tinta ? `linear-gradient(135deg, ${c.hex} 50%, ${c.tinta} 50%)` : c.hex }} />
                      </button>
                    ))}
                  </div>
                  <button type="button" className="ap-provar" data-ja={ja ? "" : undefined} onClick={() => provar(id)}>
                    {ja ? "Já está no look" : "Provar"}
                    <span className="vt-sr">: {p.nome}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ))}
    </section>
  );
}
