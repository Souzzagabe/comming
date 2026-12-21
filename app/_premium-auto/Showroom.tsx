"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Carro, Ponto, Vista } from "./dados";

type Props = { carros: Carro[]; whatsapp: string | null; direct: string };
type Aba = "fora" | "dentro" | "ficha";

const ABAS: { id: Aba; nome: string }[] = [
  { id: "fora", nome: "Por fora" },
  { id: "dentro", nome: "Por dentro" },
  { id: "ficha", nome: "Procedência" },
];

/* posição da câmera em volta do carro (graus), na ordem frente, lateral, traseira */
const GRAUS = [140, 40, -8];

const km = (n: number | null) => (n == null ? "A confirmar" : `${n.toLocaleString("pt-BR")} km`);
const chave = (v: Vista, i: number) => `${v.id}-${i}`;
/* a cena tem a proporção exata da foto, para os pontos caírem no lugar certo */
const proporcao = (v: Vista) =>
  ({ aspectRatio: `${v.foto.w} / ${v.foto.h}`, "--r": (v.foto.w / v.foto.h).toFixed(4) }) as React.CSSProperties;

function useReduzido() {
  const [reduzido, setReduzido] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ver = () => setReduzido(mq.matches);
    ver();
    mq.addEventListener("change", ver);
    return () => mq.removeEventListener("change", ver);
  }, []);
  return reduzido;
}

function PontoBotao({ p, k, ativo, visto, aoVer }: { p: Ponto; k: string; ativo: boolean; visto: boolean; aoVer: (k: string) => void }) {
  return (
    <button
      type="button"
      className="ps-sr-ponto"
      style={{ left: `${p.x}%`, top: `${p.y}%` }}
      data-lado={p.x > 70 ? "esq" : p.x < 30 ? "dir" : undefined}
      data-baixo={p.y < 18 || undefined}
      aria-pressed={ativo}
      data-visto={visto || undefined}
      onClick={() => aoVer(k)}
    >
      <span className="ps-sr-ponto-nucleo" aria-hidden="true" />
      <span className="ps-sr-ponto-rotulo">{p.titulo}</span>
    </button>
  );
}

/**
 * Showroom virtual: abre por cima da página quando alguém toca em "Explorar o carro".
 * Por fora: arrastar gira o carro pelos 3 ângulos do anúncio. Por dentro: uma lanterna segue o dedo pela cabine.
 * Os pontos dourados só citam itens da legenda do anúncio.
 */
export default function Showroom({ carros, whatsapp, direct }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const abridor = useRef<HTMLElement | null>(null);
  const palco = useRef<HTMLDivElement>(null);
  const cabine = useRef<HTMLDivElement>(null);
  const arrasto = useRef<{ x: number; dx: number } | null>(null);
  const quadro = useRef(0);
  const reduzido = useReduzido();

  const [idx, setIdx] = useState<number | null>(null);
  const [aba, setAba] = useState<Aba>("fora");
  const [angulo, setAngulo] = useState(0);
  const [anterior, setAnterior] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const [ativo, setAtivo] = useState<string | null>(null);
  const [vistos, setVistos] = useState<Set<string>>(() => new Set());
  const [luz, setLuz] = useState(true);
  const [mexeu, setMexeu] = useState(false);
  const [aviso, setAviso] = useState("");

  const carro = idx == null ? null : carros[idx];
  const fora = carro ? carro.vistas.filter((v) => v.id !== "interior") : [];
  const dentro = carro?.vistas.find((v) => v.id === "interior") ?? null;
  const total = carro ? carro.vistas.reduce((s, v) => s + v.pontos.length, 0) : 0;
  const pontoAtivo = (() => {
    if (!carro || !ativo) return null;
    for (const v of carro.vistas) for (let i = 0; i < v.pontos.length; i++) if (chave(v, i) === ativo) return v.pontos[i];
    return null;
  })();

  const abrir = useCallback(
    (i: number, aba: "fora" | "dentro" = "fora") => {
      setIdx(i);
      setAba(aba);
      setAngulo(0);
      setAnterior(null);
      setAtivo(null);
      setVistos(new Set());
      setLuz(!reduzido);
      setMexeu(false);
      setAviso("");
    },
    [reduzido],
  );

  /* os botões "Explorar o carro" estão no HTML do servidor: um ouvinte só para todos */
  useEffect(() => {
    const aoClicar = (e: MouseEvent) => {
      const b = (e.target as Element | null)?.closest?.<HTMLElement>("[data-explorar]");
      if (!b) return;
      const i = carros.findIndex((c) => c.id === b.dataset.explorar);
      if (i < 0) return;
      e.preventDefault();
      abridor.current = b;
      abrir(i, b.dataset.aba === "dentro" ? "dentro" : "fora");
    };
    document.addEventListener("click", aoClicar);
    return () => document.removeEventListener("click", aoClicar);
  }, [carros, abrir]);

  useEffect(() => {
    const d = dialogo.current;
    if (d && idx != null && !d.open) {
      d.showModal();
      document.documentElement.classList.add("ps-sr-aberto");
    }
  }, [idx]);

  useEffect(() => () => document.documentElement.classList.remove("ps-sr-aberto"), []);

  const fechou = () => {
    document.documentElement.classList.remove("ps-sr-aberto");
    setIdx(null);
    abridor.current?.focus({ preventScroll: true });
  };
  const fechar = () => dialogo.current?.close();

  const trocarCarro = (passo: number) => {
    if (idx == null) return;
    abrir((idx + passo + carros.length) % carros.length);
  };

  const ver = (k: string) => {
    setAtivo(k);
    setVistos((s) => (s.has(k) ? s : new Set(s).add(k)));
  };

  const girar = (passo: number) => {
    if (!fora.length) return;
    setDir(passo);
    setAnterior(angulo);
    setAngulo((angulo + passo + fora.length) % fora.length);
  };
  const irPara = (i: number) => {
    if (i === angulo) return;
    setDir(i > angulo ? 1 : -1);
    setAnterior(angulo);
    setAngulo(i);
  };

  /* arrastar a foto gira o carro */
  const pegar = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest(".ps-sr-ponto") || e.button !== 0) return;
    arrasto.current = { x: e.clientX, dx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.arrastando = "";
  };
  const arrastar = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current;
    if (!a) return;
    a.dx = e.clientX - a.x;
    e.currentTarget.style.setProperty("--dx", String(Math.max(-220, Math.min(220, a.dx))));
  };
  const soltar = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current;
    if (!a) return;
    arrasto.current = null;
    delete e.currentTarget.dataset.arrastando;
    e.currentTarget.style.setProperty("--dx", "0");
    if (a.dx < -48) girar(1);
    else if (a.dx > 48) girar(-1);
  };

  /* lanterna e olhar em volta na cabine */
  const iluminar = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cabine.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const ny = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    if (!mexeu) setMexeu(true);
    cancelAnimationFrame(quadro.current);
    quadro.current = requestAnimationFrame(() => {
      el.style.setProperty("--lx", `${(nx * 100).toFixed(1)}%`);
      el.style.setProperty("--ly", `${(ny * 100).toFixed(1)}%`);
      el.style.setProperty("--px", nx.toFixed(3));
      el.style.setProperty("--py", ny.toFixed(3));
    });
  };

  const teclaAba = (e: React.KeyboardEvent, i: number) => {
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % ABAS.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + ABAS.length) % ABAS.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = ABAS.length - 1;
    if (n < 0) return;
    e.preventDefault();
    setAba(ABAS[n].id);
    document.getElementById(`ps-sr-aba-${ABAS[n].id}`)?.focus();
  };

  const interesse = async () => {
    if (!carro) return;
    const msg = `Olá, Platinum! Vi no showroom do site o ${carro.marca} ${carro.modelo} ${carro.versao} ${carro.ano} (${carro.preco}). Ainda está disponível?`;
    if (whatsapp) {
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      await navigator.clipboard.writeText(msg);
      setAviso("Mensagem copiada. No Direct que abriu, é só colar e enviar.");
    } catch {
      setAviso("O Direct abriu. Conte qual carro viu e pergunte se ainda está disponível.");
    }
    window.open(direct, "_blank", "noopener,noreferrer");
  };

  const g = GRAUS[angulo] ?? 0;
  const camX = 150 + 118 * Math.cos((g * Math.PI) / 180);
  const camY = 44 + 26 * Math.sin((g * Math.PI) / 180);

  return (
    <dialog
      ref={dialogo}
      className="ps-sr"
      aria-labelledby="ps-sr-titulo"
      onClose={fechou}
      data-lenis-prevent=""
    >
      {carro && (
        <div className="ps-sr-quadro">
          <header className="ps-sr-topo">
            <div className="ps-sr-nome">
              <p className="ps-num">
                Showroom virtual{" "}
                <span className="ps-sr-conta">
                  · {String((idx ?? 0) + 1).padStart(2, "0")} / {String(carros.length).padStart(2, "0")}
                </span>
              </p>
              <h2 id="ps-sr-titulo">
                {carro.marca} {carro.modelo} <em>{carro.versao}</em>
              </h2>
            </div>
            <div className="ps-sr-topo-acoes">
              <button type="button" className="ps-sr-redondo" onClick={() => trocarCarro(-1)} aria-label="Carro anterior">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
              <button type="button" className="ps-sr-redondo" onClick={() => trocarCarro(1)} aria-label="Próximo carro">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <button type="button" className="ps-sr-redondo ps-sr-fechar" onClick={fechar} aria-label="Fechar o showroom">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </header>

          <div className="ps-sr-abas" role="tablist" aria-label="Partes do carro">
            {ABAS.map((a, i) => (
              <button
                key={a.id}
                id={`ps-sr-aba-${a.id}`}
                type="button"
                role="tab"
                aria-selected={aba === a.id}
                aria-controls={`ps-sr-painel-${a.id}`}
                tabIndex={aba === a.id ? 0 : -1}
                onClick={() => setAba(a.id)}
                onKeyDown={(e) => teclaAba(e, i)}
              >
                {a.nome}
              </button>
            ))}
          </div>

          <div className="ps-sr-corpo">
            {aba === "fora" && (
              <div id="ps-sr-painel-fora" role="tabpanel" aria-labelledby="ps-sr-aba-fora" className="ps-sr-painel">
                <div
                  ref={palco}
                  className="ps-sr-palco"
                  tabIndex={0}
                  role="group"
                  aria-roledescription="visualizador"
                  aria-label={`${carro.modelo} por fora, ângulo ${fora[angulo]?.nome}. Use as setas para girar.`}
                  style={{ "--dir": dir } as React.CSSProperties}
                  data-girou={anterior != null || undefined}
                  onPointerDown={pegar}
                  onPointerMove={arrastar}
                  onPointerUp={soltar}
                  onPointerCancel={soltar}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                    e.preventDefault();
                    girar(e.key === "ArrowRight" ? 1 : -1);
                  }}
                >
                  {fora.map((v, i) => (
                    <figure
                      key={`${carro.id}-${v.id}`}
                      className="ps-sr-vista"
                      data-estado={i === angulo ? "atual" : i === anterior ? "saindo" : "fora"}
                      aria-hidden={i !== angulo}
                    >
                      <div className="ps-sr-cena" style={proporcao(v)}>
                        <Image
                          src={v.foto.src}
                          alt={v.foto.alt}
                          width={v.foto.w}
                          height={v.foto.h}
                          sizes="(min-width: 1000px) 62vw, 100vw"
                          draggable={false}
                        />
                        {i === angulo &&
                          v.pontos.map((p, j) => (
                            <PontoBotao
                              key={j}
                              p={p}
                              k={chave(v, j)}
                              ativo={ativo === chave(v, j)}
                              visto={vistos.has(chave(v, j))}
                              aoVer={ver}
                            />
                          ))}
                      </div>
                    </figure>
                  ))}
                  <p className="ps-sr-dica" aria-hidden="true">
                    <svg viewBox="0 0 48 16">
                      <path d="M2 8h44M8 2L2 8l6 6M40 2l6 6-6 6" />
                    </svg>
                    Arraste para girar
                  </p>
                </div>

                <div className="ps-sr-giro">
                  <svg viewBox="0 0 300 88" aria-hidden="true" className="ps-sr-mesa">
                    <ellipse cx="150" cy="44" rx="118" ry="26" className="ps-sr-mesa-aro" />
                    <ellipse cx="150" cy="44" rx="92" ry="17" className="ps-sr-mesa-aro ps-sr-mesa-aro-b" />
                    <rect x="124" y="35" width="52" height="18" rx="8" className="ps-sr-mesa-carro" />
                    <g className="ps-sr-mesa-camera" style={{ transform: `translate(${camX.toFixed(1)}px, ${camY.toFixed(1)}px)` }}>
                      <circle r="11" className="ps-sr-mesa-halo" />
                      <circle r="5.5" />
                    </g>
                  </svg>
                  <div className="ps-sr-angulos" role="group" aria-label="Ângulos">
                    {fora.map((v, i) => (
                      <button key={v.id} type="button" aria-pressed={i === angulo} onClick={() => irPara(i)}>
                        {v.nome}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {aba === "dentro" && dentro && (
              <div id="ps-sr-painel-dentro" role="tabpanel" aria-labelledby="ps-sr-aba-dentro" className="ps-sr-painel">
                <div
                  ref={cabine}
                  className="ps-sr-cabine"
                  data-luz={luz ? "on" : "off"}
                  data-mexeu={mexeu || undefined}
                  onPointerMove={iluminar}
                  onPointerDown={iluminar}
                  style={{ "--fundo": `url(${dentro.foto.src})` } as React.CSSProperties}
                >
                  <div className="ps-sr-cabine-cena" style={proporcao(dentro)}>
                    <Image
                      src={dentro.foto.src}
                      alt={dentro.foto.alt}
                      width={dentro.foto.w}
                      height={dentro.foto.h}
                      sizes="(min-width: 1000px) 40vw, 100vw"
                      draggable={false}
                    />
                  </div>
                  <span className="ps-sr-lanterna" aria-hidden="true" />
                  {/* os pontos ficam numa camada igual por cima da lanterna, para nunca sumirem no escuro */}
                  <div className="ps-sr-cabine-cena ps-sr-cabine-pontos" style={proporcao(dentro)}>
                    {dentro.pontos.map((p, j) => (
                      <PontoBotao
                        key={j}
                        p={p}
                        k={chave(dentro, j)}
                        ativo={ativo === chave(dentro, j)}
                        visto={vistos.has(chave(dentro, j))}
                        aoVer={ver}
                      />
                    ))}
                  </div>
                </div>
                <div className="ps-sr-giro ps-sr-giro-cabine">
                  <p>{luz ? "Mova o dedo ou o mouse: a lanterna mostra a cabine." : "Cabine toda acesa."}</p>
                  <button type="button" className="ps-sr-luz" aria-pressed={!luz} onClick={() => setLuz((l) => !l)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
                    </svg>
                    {luz ? "Acender a cabine" : "Usar a lanterna"}
                  </button>
                </div>
              </div>
            )}

            {aba === "ficha" && (
              <div id="ps-sr-painel-ficha" role="tabpanel" aria-labelledby="ps-sr-aba-ficha" className="ps-sr-painel">
                <div className="ps-sr-certidao">
                  <div className="ps-sr-certidao-topo">
                    <p className="ps-num">Ficha do anúncio</p>
                    <p className="ps-sr-certidao-ano">{carro.ano}</p>
                  </div>
                  <ul className="ps-sr-checklist">
                    {[...new Set([...carro.selos.filter((s) => !/km$/.test(s)), ...carro.itens])].map((item, i) => (
                      <li key={item} style={{ "--i": i } as React.CSSProperties}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <circle cx="12" cy="12" r="10.5" />
                          <path d="M7 12.5l3.2 3.2L17 9" pathLength="1" />
                        </svg>
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="ps-sr-certidao-pe">
                    Itens como estão na legenda do anúncio, publicado em {carro.anunciado}. Disponibilidade e documentos
                    confirmados no atendimento.
                  </p>
                </div>
              </div>
            )}

            <aside className="ps-sr-lado" aria-label="Detalhes do carro">
              <div className="ps-sr-detalhe" aria-live="polite">
                {pontoAtivo ? (
                  <>
                    <p className="ps-num">Detalhe</p>
                    <h3>{pontoAtivo.titulo}</h3>
                    <p>{pontoAtivo.texto}</p>
                  </>
                ) : aba === "ficha" ? (
                  <>
                    <p className="ps-num">Procedência</p>
                    <p>Tudo o que o anúncio informa sobre este carro, item por item.</p>
                  </>
                ) : (
                  <>
                    <p className="ps-num">Como explorar</p>
                    <p>
                      {aba === "fora"
                        ? "Arraste a foto para girar o carro e toque nos pontos dourados."
                        : "Passeie pela cabine e toque nos pontos dourados."}
                    </p>
                  </>
                )}
              </div>

              <div className="ps-sr-progresso">
                <p>
                  Você viu <strong>{vistos.size}</strong> de {total} detalhes
                </p>
                <span style={{ "--p": total ? vistos.size / total : 0 } as React.CSSProperties} aria-hidden="true" />
              </div>

              <dl className="ps-sr-ficha">
                <div>
                  <dt>Ano</dt>
                  <dd>{carro.ano}</dd>
                </div>
                <div>
                  <dt>Quilometragem</dt>
                  <dd>{km(carro.km)}</dd>
                </div>
                <div>
                  <dt>Motor</dt>
                  <dd>{carro.motor}</dd>
                </div>
                <div>
                  <dt>Câmbio</dt>
                  <dd>{carro.cambio}</dd>
                </div>
                <div>
                  <dt>Onde</dt>
                  <dd>{carro.local}</dd>
                </div>
              </dl>

              <div className="ps-sr-fecho">
                <p className="ps-preco">
                  <span>Anunciado por</span>
                  {carro.preco}
                </p>
                <button type="button" className="ps-btn ps-btn-ouro" onClick={interesse}>
                  Tenho interesse neste
                </button>
                <p className="ps-sr-aviso" role="status">
                  {aviso}
                </p>
              </div>

              <p className="ps-sr-nota">
                Prévia com as fotos do anúncio no Instagram. No site final entram fotos próprias e um tour 360° feito no
                pátio.
              </p>
            </aside>
          </div>
        </div>
      )}
    </dialog>
  );
}
