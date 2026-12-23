"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { araraDe, corDe, itensDe, LOJA, LOOKS, mini, nomeCheio, peca, reais, serve, total, type Item, type Look, type Pessoa } from "./dados";
import { caixaDe, foto, QUADRO, vaoDe } from "./fotos";
import { guarda, useGuarda } from "./guarda";
import { Medidas, Situacao, Tamanhos } from "./Medidas";
import type { Hora, Palco } from "./palco";
import { Cabide, Marca, Traco, waLook } from "./partes";
import { caimento, type Medidas as Corpo } from "./tamanho";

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
const QUADRO_CSS = {
  "--q-alto": QUADRO.metros,
  "--q-pe": ((QUADRO.h - QUADRO.chao) / QUADRO.h) * QUADRO.metros,
  "--q-razao": QUADRO.w / QUADRO.h,
} as React.CSSProperties;
/** Do corpo para fora, na mesma ordem do palco. */
const CAMADAS = ["pes", "baixo", "cima", "inteiro", "casaco"] as const;

/** A pessoa e as roupas em fotos empilhadas: aparece antes do palco e continua valendo sem ele. */
function Retrato({ quem, look }: { quem: Pessoa; look: Look }) {
  let corpo = <image href={foto(quem)} width={QUADRO.w} height={QUADRO.h} />;
  for (const l of CAMADAS) {
    const i = look[l];
    if (!i) continue;
    const [x, y, width, height] = caixaDe(quem, i.id);
    const vao = vaoDe(quem, i.id);
    corpo = (
      <>
        {vao && (
          <mask id={`ap-m-${l}`} maskUnits="userSpaceOnUse" x={0} y={0} width={QUADRO.w} height={QUADRO.h}>
            <rect width={QUADRO.w} height={QUADRO.h} fill="#fff" />
            <image href={vao} {...{ x, y, width, height }} preserveAspectRatio="none" />
          </mask>
        )}
        <g mask={vao ? `url(#ap-m-${l})` : undefined}>{corpo}</g>
        <image key={i.id} className="ap-vestida" href={foto(quem, i)} {...{ x, y, width, height }} />
      </>
    );
  }
  return (
    <svg className="ap-retrato" viewBox={`0 0 ${QUADRO.w} ${QUADRO.h}`} aria-hidden="true">
      {corpo}
    </svg>
  );
}

function Cores({ id, cor }: { id: string; cor: string }) {
  const p = peca(id);
  return (
    <div className="ap-cores" role="group" aria-label={`Cor: ${p.nome}`}>
      {p.cores.map((c) => (
        <button key={c.id} type="button" aria-pressed={c.id === cor} aria-label={c.nome} title={c.nome} onClick={() => guarda.pintar(id, c.id)}>
          <i style={{ background: c.tinta ? `linear-gradient(135deg, ${c.hex} 50%, ${c.tinta} 50%)` : c.hex }} />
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
  const arrasto = useRef<{ id: string; x: number; y: number; ativo: boolean; solto: boolean; noPalco: boolean } | null>(null);
  const semClique = useRef(false);
  const mexeu = useRef(false);
  const ultimo = useRef(-1);
  const luzDeAgora = useRef<Hora>("manha");
  const quem = useGuarda("quem");
  const look = useGuarda("look");
  const cores = useGuarda("cores");
  const passado = useGuarda("passado");
  const foco = useGuarda("foco");
  const [estado, setEstado] = useState<"foto" | "pronto">("foto");
  const [levando, setLevando] = useState<string | null>(null);
  const [hora, setHora] = useState<Hora>("manha");
  const [perto, setPerto] = useState(false);
  const [painel, setPainel] = useState(false);
  const itens = itensDe(look);
  const arara = araraDe(quem);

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
    return { cx: p.x, by: p.y, s: e.height, h: e.height * QUADRO.metros };
  }, []);
  const rodape = useCallback(() => {
    if (window.innerWidth >= 900 || window.innerWidth > window.innerHeight) return 0;
    const aberto = cena.current?.querySelector<HTMLElement>(".ap-painel:not([hidden])");
    return (aberto ?? cena.current?.querySelector<HTMLElement>(".ap-arara"))?.offsetHeight ?? 0;
  }, []);
  const sobreCorpo = (p: { x: number; y: number }) => {
    const { cx, by, s } = medir();
    return Math.abs(p.x - cx) < s * 0.52 && p.y > by - s * Math.max(2.05, guarda.atual().medidas[guarda.atual().quem].altura / 100 + 0.2) && p.y < by + s * 0.12;
  };

  /** O palco copia o que está guardado: quem prova e o que veste. */
  const acertar = useCallback(() => {
    const p = palco.current;
    if (!p) return;
    const { quem: q, look: l, medidas: m } = guarda.atual();
    if (p.quem() === q) return void p.arrumar(l, casaDe);
    void p.pessoa(q, l, m[q], casaDe).then(() => p.adiantar(araraDe(q).flatMap((g) => g.pecas.map((id) => ({ id, cor: guarda.corDaVez(id) })))));
  }, [casaDe]);

  // ---------- o palco entra por cima das fotos, depois que a página já está pronta
  useEffect(() => {
    // com movimento reduzido o palco só redesenha quando a pessoa muda algo: nada balança
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cx = caixa.current!;
    let vivo = true;
    let visivel = true;
    let demora = 0;
    const olho = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      palco.current?.ativo(visivel);
    });
    olho.observe(cena.current!);

    let quedas = 0;
    let inteiro = true;
    const perdeu = () => {
      // as fotos empilhadas voltam na hora e o palco tenta de novo, no máximo três vezes
      inteiro = false;
      palco.current?.destruir();
      palco.current = null;
      setEstado("foto");
      clearTimeout(demora);
      if (vivo && ++quedas < 4) demora = window.setTimeout(carregar, 900 * quedas);
    };
    const carregar = async () => {
      inteiro = true;
      try {
        const { criarPalco } = await import("./palco");
        if (!vivo) return;
        const novo = criarPalco(cx, { leve: window.innerWidth < 900, parado, pessoa: guarda.atual().quem, look: guarda.atual().look, medidas: guarda.atual().medidas[guarda.atual().quem], medir, rodape, perdeu });
        if (!novo) return;
        await novo.abrir();
        if (!vivo || !inteiro) return novo.destruir();
        palco.current = novo;
        novo.medidas(guarda.atual().medidas[novo.quem()]);
        novo.luz(luzDeAgora.current);
        novo.ativo(visivel);
        setEstado("pronto");
        acertar();
        // o resto da arara vem aos poucos, para a peça já estar pronta quando for pega
        const fila = araraDe(guarda.atual().quem).flatMap((g) => g.pecas);
        const puxar = () => {
          if (!vivo || !fila.length) return;
          novo.adiantar(fila.splice(0, 2).filter((id) => serve(id, novo.quem())).map((id) => ({ id, cor: guarda.corDaVez(id) })));
          demora = window.setTimeout(puxar, 320);
        };
        demora = window.setTimeout(puxar, 700);
      } catch {
        // sem o palco, as fotos empilhadas seguem funcionando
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
      espera = window.setTimeout(chamar.current, 3000);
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
  }, [acertar, medir, rodape]);

  useEffect(() => {
    acertar();
  }, [look, quem, acertar]);
  // a régua anda a cada quadro: as medidas vão direto para o palco, sem refazer a página
  useEffect(() => {
    let antes: Corpo | null = null;
    const seguir = () => {
      const { quem: q, medidas } = guarda.atual();
      const m = medidas[q];
      if (m === antes) return;
      antes = m;
      // até 1,82 m a tela já deixa espaço: só acima disso a pessoa encolhe para caber
      cena.current!.style.setProperty("--alto", String(Math.max(1.82, m.altura / 100)));
      cena.current!.querySelector<HTMLElement>(".ap-corpo")!.style.setProperty("--alto", String(m.altura / 100));
      if (palco.current?.quem() === q) palco.current.medidas(m);
    };
    seguir();
    return guarda.ouvir(seguir);
  }, []);

  // ---------- pegar, levar e soltar
  const fantasmaEm = (p: { x: number; y: number }) => {
    fantasma.current!.style.transform = `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-18%)`;
  };
  const pegar = (id: string, p: { x: number; y: number }) => {
    const a = arrasto.current!;
    a.ativo = true;
    semClique.current = true;
    const img = fantasma.current!;
    img.src = mini(id, guarda.corDaVez(id), quem);
    img.hidden = false;
    fantasmaEm(p);
    setLevando(id);
    navigator.vibrate?.(8);
    chamar.current();
    void palco.current
      ?.pegar({ id, cor: guarda.corDaVez(id), tam: guarda.sugerido(id) }, p)
      .then((prender) => {
        if (arrasto.current !== a || a.solto || !prender()) return;
        a.noPalco = true;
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
      arrasto.current = { id, x: e.clientX, y: e.clientY, ativo: false, solto: false, noPalco: false };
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
      if (!a.noPalco) fantasmaEm(p);
      palco.current?.mover(p);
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

  // ---------- tocar na roupa vestida mostra as cores dela
  const tocar = (e: React.MouseEvent<HTMLDivElement>) => {
    const id = palco.current?.qual(local(e.clientX, e.clientY));
    if (id) guarda.focar(id);
  };

  // ---------- uma demonstração, só se a pessoa ainda não mexeu em nada
  useEffect(() => {
    if (estado !== "pronto" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let quadro = 0;
    let vivo = true;
    const id = LOJA.demonstra;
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
      const prender = await palco.current.pegar({ id, cor: guarda.corDaVez(id), tam: guarda.sugerido(id) }, de).catch(() => null);
      if (!vivo || mexeu.current || !prender?.()) return;
      setLevando(id);
      mao.hidden = false;
      const { cx, by, s } = medir();
      const ate = { x: cx + s * 0.04, y: by - s * 1.32 };
      const t0 = performance.now();
      const passo = (t: number) => {
        if (!vivo) return;
        if (mexeu.current || guarda.atual().passado.length) {
          palco.current?.devolver(casaDe(id));
          return parar();
        }
        const f = Math.min(1, Math.max(0, (t - t0 - 250) / 1500));
        const k = f < 0.5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2;
        const p = { x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k - Math.sin(Math.PI * k) * s * 0.12 };
        mao.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
        palco.current?.mover(p);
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
    const cabem = LOOKS.flatMap((l, i) => (i !== ultimo.current && itensDe(l.look).every((x) => serve(x.id, quem)) ? [i] : []));
    const i = cabem[Math.floor(Math.random() * cabem.length)];
    ultimo.current = i;
    guarda.montar(LOOKS[i].look, LOOKS[i].nome);
  };
  const trocarPessoa = (p: Pessoa) => {
    chamar.current();
    guarda.chamar(p);
  };
  const trocarLuz = () => {
    const n = HORAS[(HORAS.findIndex((h) => h.id === hora) + 1) % HORAS.length].id;
    setHora(n);
    luzDeAgora.current = n;
    palco.current?.luz(n);
  };
  const luz = HORAS.find((h) => h.id === hora)!;
  const focada = foco && itens.some((i) => i.id === foco) ? foco : null;
  const naBarra = itens.find((i) => i.id === focada);
  // sem animação, o desenho espera a tela mudar de lugar para ser refeito
  useEffect(() => {
    palco.current?.redesenhar();
  }, [perto, painel, focada]);
  // o botão some quando o painel abre: o foco vai para o painel e, na volta, para o botão
  useEffect(() => {
    if (!painel) return;
    const c = cena.current!;
    c.querySelector<HTMLElement>(".ap-painel")!.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setPainel(false);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", tecla);
      if (document.activeElement === document.body || document.activeElement?.closest(".ap-painel")) c.querySelector<HTMLElement>(".ap-medir")!.focus({ preventScroll: true });
    };
  }, [painel]);
  const abrirPainel = () => {
    chamar.current();
    guarda.focar(null);
    setPerto(false);
    setPainel(!painel);
  };

  return (
    <section id="provador" className="ap-provador" aria-labelledby="ap-t" onPointerDownCapture={() => (mexeu.current = true)} onKeyDownCapture={() => (mexeu.current = true)}>
      <div ref={cena} className="ap-cena" data-quem={quem} data-hora={hora} data-perto={perto ? (focada && ["pes", "baixo"].includes(peca(focada).lugar) ? "baixo" : "") : undefined} data-estado={estado} data-levando={levando ? "" : undefined} data-foco={focada ? "" : undefined} data-tamanhos={naBarra?.tam && !painel ? "" : undefined} data-painel={painel ? "" : undefined} style={QUADRO_CSS}>
        <div className="ap-vao">
          <div className="ap-fundo" aria-hidden="true">
            {HORAS.map((h) => (
              <picture key={h.id} data-aceso={h.id === hora ? "" : undefined}>
                <source media="(max-width: 899px) and (orientation: portrait)" srcSet={`${FUNDO}${h.id}-p.webp`} />
                <img src={`${FUNDO}${h.id}.webp`} alt="" width={2400} height={1500} fetchPriority={h.id === "manha" ? "high" : "low"} loading={h.id === "manha" ? "eager" : "lazy"} />
              </picture>
            ))}
            <span className="ap-sombra" />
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
            {arara.map((g) => (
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
            {arara.map((g) => (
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
                      aria-label={`${nomeCheio({ id, cor })}, ${reais(p.preco)}${fora ? ". Tirar" : ""}`}
                      {...daArara(id)}
                    >
                      <Cabide />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={mini(id, cor, quem)} alt="" width={320} height={384} draggable={false} />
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
          {estado === "foto" && <Retrato quem={quem} look={look} />}
          <div className="ap-corpo" aria-hidden="true" onClick={tocar} />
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
            <button type="button" aria-pressed={perto} onClick={() => setPerto(!perto)}>
              <i>
                <Traco de={perto ? "longe" : "perto"} />
              </i>
              <span>{perto ? "De longe" : "De perto"}</span>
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

          {naBarra && (
            <div className="ap-barra">
              <b>{peca(naBarra.id).nome}</b>
              <Cores id={naBarra.id} cor={corDe(peca(naBarra.id), naBarra.cor).id} />
              <button type="button" className="ap-x" onClick={() => guarda.tirar(naBarra.id)} aria-label={`Tirar ${peca(naBarra.id).nome}`}>
                <Traco de="tirar" />
              </button>
            </div>
          )}
          {naBarra?.tam && !painel && (
            <div className="ap-embaixo">
              <Tamanhos quem={quem} item={naBarra} />
              <button type="button" className="ap-x" onClick={() => guarda.focar(null)} aria-label="Fechar tamanhos">
                <Traco de="tirar" />
              </button>
            </div>
          )}
          <button type="button" className="ap-medir" aria-expanded={painel} aria-controls="ap-painel" onClick={abrirPainel}>
            <i>
              <Traco de="medidas" />
            </i>
            <span>Medidas</span>
          </button>
          <div id="ap-painel" className="ap-painel" role="region" aria-label="Medidas" tabIndex={-1} hidden={!painel}>
            {painel && (
              <Medidas quem={quem}>
                <Recado />
              </Medidas>
            )}
            <button type="button" className="ap-x" onClick={() => setPainel(false)} aria-label="Fechar medidas">
              <Traco de="tirar" />
            </button>
          </div>
        </div>
      </div>

      <Etiqueta quem={quem} look={look} foco={focada} podeVoltar={passado.length > 0} />
      <Fala />
    </section>
  );
}

/** O que acabou de mudar, para quem ouve a página. */
function Fala() {
  const fala = useGuarda("fala");
  return (
    <p className="vt-sr" aria-live="polite">
      {fala}
    </p>
  );
}

/** As peças vestidas que não estão no tamanho certo para as medidas de agora. */
const useAjustes = () => {
  const quem = useGuarda("quem");
  const look = useGuarda("look");
  const corpo = useGuarda("medidas")[quem];
  return itensDe(look).flatMap((i) => {
    const c = caimento(quem, corpo, i);
    return c && c.estado !== "certo" ? [{ id: i.id, c }] : [];
  });
};
function AjustarTudo() {
  if (!useAjustes().some((a) => a.c.sugerido !== a.c.tam)) return null;
  return (
    <button type="button" className="ap-usar" onClick={guarda.ajustarTudo}>
      Ajustar tamanhos
    </button>
  );
}

/** O que não está servindo, em uma linha, e o toque que resolve. */
function Recado() {
  const ajustes = useAjustes();
  const tem = itensDe(useGuarda("look")).some((i) => i.tam);
  return (
    <div className="ap-recado">
      <p>{ajustes.length ? ajustes.map((a) => `${peca(a.id).nome} ${a.c.tam}: ${a.c.curto.toLowerCase()}`).join(". ") + "." : tem ? "Os tamanhos escolhidos servem." : "Vista uma peça para ver o caimento."}</p>
      <AjustarTudo />
    </div>
  );
}

function Ficou({ quem, item }: { quem: Pessoa; item: Item }) {
  const c = caimento(quem, useGuarda("medidas")[quem], item);
  return c && <Situacao c={c} />;
}

function Etiqueta({ quem, look, foco, podeVoltar }: { quem: Pessoa; look: Look; foco: string | null; podeVoltar: boolean }) {
  const titulo = useGuarda("titulo");
  const itens = itensDe(look);
  return (
    <div id="ap-look" className="ap-etiqueta" role="region" aria-labelledby="ap-look-t">
      <Medidas quem={quem} />
      <div className="ap-l-cab">
        <h2 id="ap-look-t">{titulo}</h2>
        <AjustarTudo />
      </div>
      {itens.length ? (
        <ul>
          {itens.map((i) => {
            const p = peca(i.id);
            return (
              <li key={i.id} data-foco={foco === i.id ? "" : undefined}>
                <button type="button" className="ap-linha" aria-expanded={foco === i.id} onClick={() => guarda.focar(foco === i.id ? null : i.id)}>
                  <span>
                    {p.nome} {i.tam && <em>{i.tam}</em>} <small>{corDe(p, i.cor).nome}</small>
                    {foco !== i.id && <Ficou quem={quem} item={i} />}
                  </span>
                  <span>{reais(p.preco)}</span>
                </button>
                <button type="button" className="ap-x" onClick={() => guarda.tirar(i.id)} aria-label={`Tirar ${p.nome}`}>
                  <Traco de="tirar" />
                </button>
                {foco === i.id && <Cores id={i.id} cor={i.cor} />}
                {foco === i.id && <Tamanhos quem={quem} item={i} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="ap-vazio">Nenhuma peça ainda. Puxe uma da arara.</p>
      )}
      <div className="ap-conta">
        <p className="ap-total">
          <span>
            Total <small>preços de exemplo</small>
          </span>
          <b>{reais(total(look))}</b>
        </p>
        <a className="ap-zap" href={waLook(look)} target="_blank" rel="noopener noreferrer" aria-disabled={!itens.length} onClick={(e) => !itens.length && e.preventDefault()}>
          Pedir no WhatsApp<span className="vt-sr"> (abre em nova aba)</span>
        </a>
      </div>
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
