"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ARARA, corDe, itensDe, LOOKS, mini, nomeCheio, peca, reais, total, type Look } from "./dados";
import { guarda, useGuarda } from "./guarda";
import type { Hora, Palco, Pessoa } from "./palco";
import { Cabide, Marca, Traco, waLook } from "./partes";

const HORAS: { id: Hora; nome: string }[] = [
  { id: "manha", nome: "Manhã" },
  { id: "tarde", nome: "Tarde" },
  { id: "noite", nome: "Noite" },
];
const GENTE: { id: Pessoa; nome: string }[] = [
  { id: "dora", nome: "Dora" },
  { id: "ravi", nome: "Ravi" },
];
const FUNDO = "/modelos/aprumo/fundo-";

function Cores({ id, cor }: { id: string; cor: string }) {
  const p = peca(id);
  return (
    <div className="ap-cores" role="group" aria-label={`Cor: ${p.nome}`}>
      {p.cores.map((c) => (
        <button key={c.id} type="button" aria-pressed={c.id === cor} aria-label={c.nome} title={c.nome} onClick={() => guarda.pintar(id, c.id)}>
          <i style={{ background: c.tintas ? `linear-gradient(135deg, ${c.hex} 50%, ${c.tintas[0]} 50%)` : c.hex }} />
        </button>
      ))}
    </div>
  );
}

export default function Provador() {
  const cena = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const eixo = useRef<HTMLElement>(null);
  const fantasma = useRef<HTMLImageElement>(null);
  const maozinha = useRef<HTMLDivElement>(null);
  const palco = useRef<Palco | null>(null);
  const chamar = useRef<() => void>(() => {});
  const arrasto = useRef<{ id: string; x: number; y: number; ativo: boolean; solto: boolean; no3d: boolean } | null>(null);
  const semClique = useRef(false);
  const mexeu = useRef(false);
  const ultimo = useRef(-1);
  const agora = useRef<{ quem: Pessoa; hora: Hora }>({ quem: "dora", hora: "manha" });
  const { look, cores, passado, foco, fala, titulo } = useGuarda();
  const [estado, setEstado] = useState<"foto" | "abrindo" | "pronto" | "falhou">("foto");
  const [levando, setLevando] = useState<string | null>(null);
  const [quem, setQuem] = useState<Pessoa>("dora");
  const [hora, setHora] = useState<Hora>("manha");
  const [costas, setCostas] = useState(false);
  const itens = itensDe(look);

  /** Ponto da tela em relação ao palco. */
  const local = (x: number, y: number) => {
    const c = cena.current!.getBoundingClientRect();
    return { x: x - c.left, y: y - c.top };
  };
  const casaDe = useCallback((id: string) => {
    const c = cena.current;
    const el = c?.querySelector<HTMLElement>(`[data-peca="${id}"]`);
    if (!c || !el) return null;
    const a = c.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return { x: Math.min(a.width + 40, Math.max(-40, b.left - a.left + b.width / 2)), y: b.top - a.top + b.height * 0.35 };
  }, []);
  const medir = useCallback(() => {
    const e = eixo.current!.getBoundingClientRect();
    const p = local(e.left, e.bottom);
    return { cx: p.x, by: p.y, s: e.height };
  }, []);
  const sobreCorpo = (p: { x: number; y: number }) => {
    const { cx, by, s } = medir();
    return Math.abs(p.x - cx) < s * 0.52 && p.y > by - s * 2.05 && p.y < by + s * 0.12;
  };

  // ---------- o 3D entra por cima da foto, depois que a página já está pronta
  useEffect(() => {
    const cx = caixa.current!;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vivo = true;
    let visivel = true;
    let demora = 0;
    const olho = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      palco.current?.ativo(visivel);
    });
    olho.observe(cena.current!);

    const carregar = async () => {
      setEstado("abrindo");
      try {
        const { criarPalco } = await import("./palco");
        if (!vivo) return;
        const novo = await criarPalco(cx, {
          leve: window.innerWidth < 900,
          calmo,
          pessoa: "dora",
          look: guarda.atual().look,
          medir,
          vivo: () => vivo,
          aoPronto: () => {},
        });
        if (!vivo) return novo?.destruir();
        if (!novo) return setEstado("falhou");
        palco.current = novo;
        novo.ativo(visivel);
        novo.luz(agora.current.hora);
        void novo.arrumar(guarda.atual().look, casaDe).then(async () => {
          if (vivo) await novo.pessoa(agora.current.quem);
        });
        setEstado("pronto");
        // o resto da arara vem aos poucos, para a peça já estar pronta quando for pega
        const fila = ARARA.flatMap((g) => g.pecas);
        const puxar = () => {
          if (!vivo || !fila.length) return;
          novo.adiantar(fila.splice(0, 2));
          demora = window.setTimeout(puxar, 260);
        };
        demora = window.setTimeout(puxar, 700);
      } catch {
        if (vivo) setEstado("falhou");
      }
    };
    const gestos = ["pointerdown", "scroll", "keydown"] as const;
    let espera = 0;
    let chamou = false;
    chamar.current = () => {
      if (chamou) return;
      chamou = true;
      clearTimeout(espera);
      gestos.forEach((g) => window.removeEventListener(g, chamar.current));
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => void carregar(), { timeout: 1200 });
      else setTimeout(carregar, 200);
    };
    const ocioso = () => {
      if (window.innerWidth >= 900) return chamar.current();
      gestos.forEach((g) => window.addEventListener(g, chamar.current, { passive: true }));
      espera = window.setTimeout(chamar.current, 4000);
    };
    if (document.readyState === "complete") ocioso();
    else window.addEventListener("load", ocioso, { once: true });

    return () => {
      vivo = false;
      olho.disconnect();
      clearTimeout(espera);
      clearTimeout(demora);
      window.removeEventListener("load", ocioso);
      gestos.forEach((g) => window.removeEventListener(g, chamar.current));
      palco.current?.destruir();
      palco.current = null;
    };
  }, [casaDe, medir]);

  useEffect(() => {
    void palco.current?.arrumar(look, casaDe);
  }, [look, casaDe]);

  // ---------- pegar, levar e soltar
  const fantasmaEm = (p: { x: number; y: number }) => {
    fantasma.current!.style.transform = `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-18%)`;
  };
  const pegar = (id: string, p: { x: number; y: number }) => {
    const a = arrasto.current!;
    a.ativo = true;
    semClique.current = true;
    const img = fantasma.current!;
    img.src = mini(id, guarda.corDaVez(id));
    img.hidden = false;
    fantasmaEm(p);
    setLevando(id);
    navigator.vibrate?.(8);
    chamar.current();
    void palco.current
      ?.pegar(id, guarda.corDaVez(id), p)
      .then((prender) => {
        if (arrasto.current !== a || a.solto || !prender()) return;
        a.no3d = true;
        img.hidden = true;
      })
      .catch(() => {});
  };
  const largar = (vale: boolean, p: { x: number; y: number }) => {
    const a = arrasto.current;
    if (!a) return;
    a.solto = true;
    arrasto.current = null;
    if (!a.ativo) return;
    fantasma.current!.hidden = true;
    setLevando(null);
    if (vale && sobreCorpo(p)) guarda.vestir(a.id);
    else palco.current?.devolver(casaDe(a.id));
    setTimeout(() => (semClique.current = false), 60);
  };
  const daArara = (id: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      mexeu.current = true;
      semClique.current = false;
      if (e.button || !e.isPrimary || guarda.vestida(id)) return;
      arrasto.current = { id, x: e.clientX, y: e.clientY, ativo: false, solto: false, no3d: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      const a = arrasto.current;
      if (!a || a.id !== id) return;
      const p = local(e.clientX, e.clientY);
      if (!a.ativo) {
        const dx = e.clientX - a.x;
        const dy = e.clientY - a.y;
        const deitada = window.innerWidth < 900 && window.innerHeight > window.innerWidth;
        const quer = e.pointerType === "mouse" ? Math.hypot(dx, dy) > 5 : deitada ? -dy > 7 : dx > 7;
        if (!quer) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pegar(id, p);
      }
      if (!a.no3d) fantasmaEm(p);
      palco.current?.mover(p, sobreCorpo(p));
      cena.current!.toggleAttribute("data-sobre", sobreCorpo(p));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => largar(true, local(e.clientX, e.clientY)),
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => largar(false, local(e.clientX, e.clientY)),
    onClick: () => {
      if (semClique.current) return;
      mexeu.current = true;
      if (guarda.vestida(id)) guarda.tirar(id);
      else guarda.vestir(id);
    },
  });
  useEffect(() => {
    if (!levando) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !arrasto.current) return;
      const a = arrasto.current;
      a.solto = true;
      arrasto.current = null;
      fantasma.current!.hidden = true;
      setLevando(null);
      palco.current?.devolver(casaDe(a.id));
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [levando, casaDe]);

  // ---------- girar a pessoa com o dedo e tocar na roupa vestida
  const roda = useRef<{ x: number; x0: number; v: number; t: number } | null>(null);
  const corpo = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      mexeu.current = true;
      if (e.button) return;
      roda.current = { x: e.clientX, x0: e.clientX, v: 0, t: e.timeStamp };
      if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const r = roda.current;
      if (!r) return palco.current?.olhar(local(e.clientX, e.clientY));
      const d = ((e.clientX - r.x) / eixo.current!.clientHeight) * 3.4;
      r.v = d / Math.max(0.008, (e.timeStamp - r.t) / 1000);
      r.x = e.clientX;
      r.t = e.timeStamp;
      palco.current?.girar(d);
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      const r = roda.current;
      roda.current = null;
      if (!r) return;
      palco.current?.soltarGiro(Math.max(-1.6, Math.min(1.6, r.v * 0.16)));
      setCostas(palco.current?.deCostas() ?? false);
      if (Math.abs(e.clientX - r.x0) < 5) {
        const id = palco.current?.qual(local(e.clientX, e.clientY));
        if (id) guarda.focar(id);
      }
    },
    onPointerCancel: () => {
      roda.current = null;
      palco.current?.soltarGiro();
      setCostas(palco.current?.deCostas() ?? false);
    },
  };

  // ---------- uma demonstração, só se a pessoa ainda não mexeu em nada
  useEffect(() => {
    if (estado !== "pronto" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let quadro = 0;
    let vivo = true;
    const id = "sobretudo";
    const mao = maozinha.current!;
    const parar = () => {
      vivo = false;
      cancelAnimationFrame(quadro);
      mao.hidden = true;
      setLevando((l) => (l && !arrasto.current ? null : l));
    };
    const espera = setTimeout(async () => {
      const c = cena.current!.getBoundingClientRect();
      const de = casaDe(id);
      if (mexeu.current || guarda.atual().passado.length || !de || c.top < -160 || !palco.current) return;
      const prender = await palco.current.pegar(id, guarda.corDaVez(id), de).catch(() => null);
      if (!vivo || mexeu.current || !prender?.()) return;
      setLevando(id);
      mao.hidden = false;
      const { cx, by, s } = medir();
      const ate = { x: cx + s * 0.04, y: by - s * 1.32 };
      const t0 = performance.now();
      const passo = (t: number) => {
        if (!vivo) return;
        if (mexeu.current) {
          palco.current?.devolver(casaDe(id));
          return parar();
        }
        const f = Math.min(1, Math.max(0, (t - t0 - 250) / 1500));
        const k = f < 0.5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2;
        const p = { x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k - Math.sin(Math.PI * k) * s * 0.12 };
        mao.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
        palco.current?.mover(p, sobreCorpo(p));
        if (f < 1) quadro = requestAnimationFrame(passo);
        else {
          parar();
          guarda.vestir(id);
          // no celular a barra de cores entra no lugar da frase, que ainda precisa ser lida
          if (window.innerWidth < 900) guarda.focar(null);
        }
      };
      quadro = requestAnimationFrame(passo);
    }, 1500);
    return () => {
      clearTimeout(espera);
      if (vivo && !mao.hidden) palco.current?.devolver(casaDe(id));
      parar();
    };
    // roda uma vez, quando o provador fica pronto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  const surpreender = () => {
    const cabem = LOOKS.flatMap((l, i) => (i !== ultimo.current && (!l.de || l.de === quem) ? [i] : []));
    const i = cabem[Math.floor(Math.random() * cabem.length)];
    ultimo.current = i;
    guarda.montar(LOOKS[i].look, LOOKS[i].nome);
  };
  const trocarPessoa = (p: Pessoa) => {
    setQuem(p);
    agora.current.quem = p;
    setCostas(false);
    chamar.current();
    void palco.current?.pessoa(p);
  };
  const trocarLuz = () => {
    const n = HORAS[(HORAS.findIndex((h) => h.id === hora) + 1) % HORAS.length].id;
    setHora(n);
    agora.current.hora = n;
    palco.current?.luz(n);
  };
  const luz = HORAS.find((h) => h.id === hora)!;
  const focada = foco && itens.some((i) => i.id === foco) ? foco : null;

  return (
    <section id="provador" className="ap-provador" aria-labelledby="ap-t" onPointerDownCapture={() => (mexeu.current = true)} onKeyDownCapture={() => (mexeu.current = true)}>
      <div ref={cena} className="ap-cena" data-hora={hora} data-estado={estado} data-levando={levando ? "" : undefined} data-foco={focada ? "" : undefined}>
        <div className="ap-vao">
          <div className="ap-fundo" aria-hidden="true">
            {HORAS.map((h) => (
              <picture key={h.id} data-aceso={h.id === hora ? "" : undefined}>
                <source media="(max-width: 899px) and (orientation: portrait)" srcSet={`${FUNDO}${h.id}-p.webp`} />
                <img src={`${FUNDO}${h.id}.webp`} alt="" width={2400} height={1500} fetchPriority={h.id === "manha" ? "high" : "low"} loading={h.id === "manha" ? "eager" : "lazy"} />
              </picture>
            ))}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ap-foto" src="/modelos/aprumo/abertura.webp" alt="" width={840} height={920} fetchPriority="high" />
          </div>

          <header className="ap-topo">
            <Marca />
            <a className="ap-ver" href="#ap-look">
              Seu look <b>{itens.length}</b>
            </a>
            <button type="button" className="ap-volta" onClick={guarda.desfazer} disabled={!passado.length} aria-label="Desfazer">
              <Traco de="desfazer" />
            </button>
          </header>
          <h1 id="ap-t">Arraste a roupa até a pessoa</h1>
          <p className="ap-dica">Ou toque na peça, que ela veste sozinha.</p>

          <nav className="ap-saltos" aria-label="Tipos de peça">
            {ARARA.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  const f = cena.current!.querySelector<HTMLElement>(".ap-arara")!;
                  const alvo = f.querySelector<HTMLElement>(`#ap-g-${g.id}`)!;
                  f.scrollTo({ left: alvo.offsetLeft - 12, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                }}
              >
                {g.nome}
              </button>
            ))}
          </nav>
          <div className="ap-arara">
            {ARARA.map((g) => (
              <div key={g.id} id={`ap-g-${g.id}`} className={`ap-grupo ap-g-${g.id}`} role="group" aria-label={g.nome}>
                <span className="ap-rotulo" aria-hidden="true">
                  {g.nome}
                </span>
                {g.pecas.map((id) => {
                  const p = peca(id);
                  const fora = look[p.lugar]?.id === id;
                  const cor = cores[id] ?? p.cores[0].id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className="ap-item"
                      data-peca={id}
                      data-fora={fora || levando === id ? "" : undefined}
                      aria-pressed={fora}
                      aria-label={`${nomeCheio({ id, cor })}, ${reais(p.preco)}`}
                      {...daArara(id)}
                    >
                      <Cabide />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={mini(id, cor)} alt="" width={320} height={384} draggable={false} />
                      <span className="ap-nome" aria-hidden="true">
                        {fora ? "Tirar" : p.nome}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <i ref={eixo} className="ap-eixo" aria-hidden="true" />
          <div className="ap-corpo" aria-hidden="true" {...corpo} />
          <div ref={caixa} className="ap-palco" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={fantasma} className="ap-fantasma" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" hidden />
          <div ref={maozinha} className="ap-mao" hidden aria-hidden="true">
            <svg viewBox="0 0 40 48">
              <path d="M13 24V7a4 4 0 0 1 8 0v13l11 2.5c3 .7 5 3 4.6 6.2L35 39c-.7 4-4 7-8.5 7h-4c-3 0-5.5-1-7.5-3.3L5.5 31.5c-1.7-2-1.5-4.5.3-6 1.7-1.4 4-1 5.7.6Z" fill="#fff" stroke="#3a0b1b" strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="ap-mandos" role="group" aria-label="Provador">
            <fieldset className="ap-gente">
              <legend className="vt-sr">Quem prova</legend>
              {GENTE.map((g) => (
                <label key={g.id}>
                  <input type="radio" name="ap-quem" checked={quem === g.id} onChange={() => trocarPessoa(g.id)} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/modelos/aprumo/${g.id}.webp`} alt="" width={96} height={96} draggable={false} />
                  <span>{g.nome}</span>
                </label>
              ))}
            </fieldset>
            <button
              type="button"
              onClick={() => {
                palco.current?.virar(costas ? "frente" : "costas");
                setCostas(!costas);
              }}
            >
              <i>
                <Traco de="virar" />
              </i>
              <span>{costas ? "Frente" : "Costas"}</span>
            </button>
            <button type="button" onClick={trocarLuz}>
              <i>
                <Traco de={hora} />
              </i>
              <span>
                <span className="vt-sr">Luz: </span>
                {luz.nome}
              </span>
            </button>
            <button type="button" className="ap-sorte" onClick={surpreender}>
              <i>
                <Traco de="surpresa" />
              </i>
              <span>
                Surpreenda<span className="ap-me">-me</span>
              </span>
            </button>
          </div>

          {focada && (
            <div className="ap-barra">
              <b>{peca(focada).nome}</b>
              <Cores id={focada} cor={corDe(peca(focada), look[peca(focada).lugar]?.cor).id} />
              <button type="button" className="ap-x" onClick={() => guarda.tirar(focada)} aria-label={`Tirar ${peca(focada).nome}`}>
                <Traco de="tirar" />
              </button>
            </div>
          )}
          {estado === "falhou" && <p className="ap-aviso">O 3D não abriu neste aparelho. Monte o look pela arara: a lista e a mensagem funcionam do mesmo jeito.</p>}
        </div>
      </div>

      <Etiqueta look={look} titulo={titulo} foco={focada} podeVoltar={passado.length > 0} />
      <p className="vt-sr" aria-live="polite">
        {fala}
      </p>
    </section>
  );
}

function Etiqueta({ look, titulo, foco, podeVoltar }: { look: Look; titulo: string; foco: string | null; podeVoltar: boolean }) {
  const itens = itensDe(look);
  return (
    <div id="ap-look" className="ap-etiqueta" role="region" aria-labelledby="ap-look-t">
      <h2 id="ap-look-t">{titulo}</h2>
      {itens.length ? (
        <ul>
          {itens.map((i) => {
            const p = peca(i.id);
            return (
              <li key={i.id} data-foco={foco === i.id ? "" : undefined}>
                <button type="button" className="ap-linha" aria-expanded={foco === i.id} onClick={() => guarda.focar(foco === i.id ? null : i.id)}>
                  <span>
                    {p.nome} <small>{corDe(p, i.cor).nome}</small>
                  </span>
                  <span>{reais(p.preco)}</span>
                </button>
                <button type="button" className="ap-x" onClick={() => guarda.tirar(i.id)} aria-label={`Tirar ${p.nome}`}>
                  <Traco de="tirar" />
                </button>
                {foco === i.id && <Cores id={i.id} cor={i.cor} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="ap-vazio">Nenhuma peça ainda. Puxe uma da arara.</p>
      )}
      <p className="ap-total">
        <span>
          Total <small>preços de exemplo</small>
        </span>
        <b>{reais(total(look))}</b>
      </p>
      <a className="ap-zap" href={waLook(look)} target="_blank" rel="noopener noreferrer" aria-disabled={!itens.length} onClick={(e) => !itens.length && e.preventDefault()}>
        Pedir no WhatsApp<span className="vt-sr"> (abre em nova aba)</span>
      </a>
      <div className="ap-pe">
        <button type="button" onClick={guarda.desfazer} disabled={!podeVoltar}>
          Desfazer
        </button>
        <button type="button" onClick={guarda.limpar} disabled={!itens.length}>
          Limpar
        </button>
      </div>
    </div>
  );
}
