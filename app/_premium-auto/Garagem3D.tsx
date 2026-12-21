"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Foto } from "./dados";
import { COMPARAR, CORES, FICHAS, FONTES, type Ficha, type IdFonte, type IdPonto, type Ponto3D } from "./garagem";
import type { Palco } from "./palco3d";

/**
 * Garagem em tempo real: o carro em 3D gira, abre detalhes e deixa sentar no banco do motorista.
 * A capa é uma imagem; o three.js (e o arquivo do carro) só descem quando a pessoa clica em "Girar em 3D".
 * Teclado: setas giram, + e − aproximam, Esc sai da cabine. Os pontos também ficam em botões fora do 3D.
 */
type Fase = "capa" | "carregando" | "pronto" | "erro";
type Modo = "fora" | "dentro";

const VISTAS = [
  { id: "frente", nome: "Frente", az: 0.55, el: 0.14 },
  { id: "lado", nome: "Lado", az: Math.PI / 2, el: 0.06 },
  { id: "traseira", nome: "Traseira", az: Math.PI - 0.6, el: 0.16 },
  { id: "alto", nome: "Do alto", az: 0.7, el: 0.95 },
] as const;

const fmt = (n: number, casas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

function fontesDa(f: Ficha): IdFonte[] {
  const ids: IdFonte[] = [];
  for (const b of f.blocos) for (const l of b.linhas) if (!ids.includes(l.fonte)) ids.push(l.fonte);
  return ids;
}

function Comparativo() {
  return (
    <div className="ps-g-cmp" data-rv>
      <div className="ps-g-cmp-rolo" tabIndex={0} role="region" aria-labelledby="ps-g-cmp-titulo">
        <table>
          <caption id="ps-g-cmp-titulo">
            <span className="ps-num">Lado a lado</span>
            Os três da vitrine, com números oficiais
          </caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              {FICHAS.map((f) => (
                <th key={f.id} scope="col">
                  {f.nome.split(" ")[1]}
                  <small>{f.versao.split(" · ")[0]}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARAR.map((c) => {
              const vals = FICHAS.map((f) => f.cmp[c.chave] as number);
              const maior = Math.max(...vals);
              const menor = Math.min(...vals);
              const melhor = c.neutro ? null : c.menor ? menor : maior;
              return (
                <tr key={c.chave}>
                  <th scope="row">{c.rotulo}</th>
                  {vals.map((v, i) => {
                    const larg = c.menor ? (menor / v) * 100 : (v / maior) * 100;
                    const vence = melhor !== null && v === melhor;
                    return (
                      <td key={FICHAS[i].id} data-vence={vence ? "1" : undefined}>
                        <span className="ps-g-cmp-val">
                          {fmt(v, c.casas)} <small>{c.unidade}</small>
                          {vence && <span className="ps-sr-so"> (melhor dos três)</span>}
                        </span>
                        <span className="ps-g-barra" aria-hidden="true">
                          <span style={{ width: `${larg.toFixed(1)}%` }} />
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="ps-nota">
        Tudo na gasolina, para comparar igual com igual. Fontes: Sentra, ficha Nissan MY23 e Inmetro 2023; Argo Trekking CVT,
        ficha Stellantis (linha 2023) e Inmetro 2024; Kwid Intense, catálogo Renault 2025 e Inmetro 2025. Os links de cada
        número estão na ficha de cada carro, acima. Em ouro, o melhor dos três (no 0 a 100, o menor tempo).
      </p>
    </div>
  );
}

export default function Garagem3D({ fotos }: { fotos: Record<string, Foto> }) {
  const [idx, setIdx] = useState(0);
  const [fase, setFase] = useState<Fase>("capa");
  const [progresso, setProgresso] = useState(0);
  const [modo, setModo] = useState<Modo>("fora");
  const [ponto, setPonto] = useState<IdPonto | null>(null);
  const [cores, setCores] = useState<Record<string, string>>(() =>
    Object.fromEntries(FICHAS.map((f) => [f.id, f.modelo?.corInicial ?? ""])),
  );
  const [olho, setOlho] = useState("motorista");
  const [giro, setGiro] = useState(true);
  const [dica, setDica] = useState(true);
  const [toque, setToque] = useState(false);
  const [aviso, setAviso] = useState("");

  const palco = useRef<Palco | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLButtonElement>());
  const carregado = useRef<string | null>(null);
  const reduzir = useRef(false);

  const ficha = FICHAS[idx];
  const modelo = ficha.modelo;
  const tem3d = Boolean(modelo);
  const ativo3d = fase === "pronto" && tem3d;
  const pAtivo = ficha.pontos.find((p) => p.id === ponto) ?? null;
  const fontes = useMemo(() => fontesDa(ficha), [ficha]);

  useEffect(() => {
    reduzir.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setGiro(!reduzir.current);
    setToque(window.matchMedia("(pointer: coarse)").matches);
    return () => {
      palco.current?.destruir();
      palco.current = null;
    };
  }, []);

  /* liga os pontos do carro atual ao palco (ele move os botões a cada quadro) */
  useEffect(() => {
    const p = palco.current;
    if (!p || !ativo3d) return;
    p.pontos(
      ficha.pontos
        .map((pt) => ({ id: pt.id, p: pt.p, n: pt.n, dentro: pt.dentro, el: els.current.get(`${ficha.id}-${pt.id}`) }))
        .filter((x): x is typeof x & { el: HTMLButtonElement } => Boolean(x.el)),
    );
  }, [ativo3d, ficha]);

  const abrirCarro = useCallback(
    async (f: Ficha) => {
      if (!f.modelo || !caixa.current) return;
      setFase("carregando");
      setProgresso(0);
      setAviso(`Abrindo o ${f.nome} em 3D.`);
      try {
        if (!palco.current) {
          const { criarPalco } = await import("./palco3d");
          const leve = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
          palco.current = criarPalco(caixa.current, { leve, reduzir: reduzir.current });
          palco.current.aoInteragir(() => {
            setDica(false);
            setGiro(false);
          });
        }
        const m = f.modelo;
        await palco.current.carregar(
          { arquivo: m.arquivo, giro: m.giro, lataria: m.lataria, pneu: m.pneu, forro: m.forro, ajustes: m.ajustes, cor: cores[f.id] || m.corInicial },
          setProgresso,
        );
        carregado.current = f.id;
        palco.current.autoGiro(!reduzir.current);
        setGiro(!reduzir.current);
        setFase("pronto");
        setAviso(`${f.nome} em 3D pronto. Arraste ou use as setas para girar.`);
        // o botão "Girar em 3D" some: leva o foco para o palco em vez de perder no body
        requestAnimationFrame(() => {
          const a = document.activeElement;
          if (!a || a === document.body || !a.isConnected) caixa.current?.focus({ preventScroll: true });
        });
      } catch {
        setFase("erro");
        setAviso("Não deu para abrir o 3D neste aparelho. A ficha continua ao lado.");
      }
    },
    [cores],
  );

  const trocarCarro = (i: number) => {
    if (i === idx) return;
    setPonto(null);
    if (modo === "dentro") {
      palco.current?.sair();
      setModo("fora");
    }
    setIdx(i);
    const f = FICHAS[i];
    if (palco.current && f.modelo && carregado.current !== f.id && fase !== "capa") void abrirCarro(f);
    else if (palco.current && f.modelo) {
      palco.current.vista(VISTAS[0].az, VISTAS[0].el);
      setFase("pronto");
    }
    if (!f.modelo) palco.current?.autoGiro(false);
  };

  const entrar = (id = "motorista") => {
    const o = modelo?.olhos?.find((x) => x.id === id);
    if (!o || !palco.current) return;
    palco.current.entrar(o.p, o.olhar);
    setModo("dentro");
    setOlho(id);
    setGiro(false);
    setPonto(null);
    setAviso(`Você está no ${o.nome.toLowerCase() === "motorista" ? "banco do motorista" : o.nome.toLowerCase()}. Arraste ou use as setas para olhar em volta. Esc para sair.`);
  };

  const sair = () => {
    palco.current?.sair();
    setModo("fora");
    setPonto(null);
    setAviso("Você saiu do carro.");
  };

  const escolher = (pt: Ponto3D) => {
    setPonto(pt.id);
    setDica(false);
    const p = palco.current;
    if (pt.id === "cabine" && modelo?.olhos) {
      if (ativo3d) entrar();
      return;
    }
    if (!p || !ativo3d) return;
    if (pt.dentro) p.olharPara(pt.p);
    else if (pt.cam && pt.alvo) p.focar(pt.cam, pt.alvo);
    p.autoGiro(false);
    setGiro(false);
  };

  /* rola só o painel da ficha (no computador ele tem rolagem própria); a página não pula */
  useEffect(() => {
    const pn = painel.current;
    if (!pn || !pAtivo || pn.scrollHeight <= pn.clientHeight + 4) return;
    const alvo = pn.querySelector<HTMLElement>(`[data-grupo="${pAtivo.grupo}"]`);
    if (alvo) pn.scrollTo({ top: alvo.offsetTop - 12, behavior: reduzir.current ? "auto" : "smooth" });
  }, [pAtivo]);

  const teclado = (e: React.KeyboardEvent) => {
    const p = palco.current;
    if (!p || !ativo3d) return;
    const passo = e.shiftKey ? 0.6 : 0.26;
    const mapa: Record<string, () => void> = {
      ArrowLeft: () => p.girar(modo === "dentro" ? passo : -passo, 0),
      ArrowRight: () => p.girar(modo === "dentro" ? -passo : passo, 0),
      ArrowUp: () => p.girar(0, 0.12),
      ArrowDown: () => p.girar(0, -0.12),
      "+": () => p.aproximar(0.88),
      "=": () => p.aproximar(0.88),
      "-": () => p.aproximar(1.14),
      Escape: () => modo === "dentro" && sair(),
    };
    const fn = mapa[e.key];
    if (!fn) return;
    e.preventDefault();
    fn();
    if (giro) {
      p.autoGiro(false);
      setGiro(false);
    }
    setDica(false);
  };

  const fotoKwid = fotos.kwid;

  return (
    <section id="tempo-real" className="ps-garagem" aria-labelledby="ps-g-titulo">
      <div className="ps-g-cabeca">
        <div data-rv>
          <p className="ps-num">03 / Em tempo real</p>
          <h2 id="ps-g-titulo" className="ps-titulo">
            Gire, abra,
            <em>sente no banco.</em>
          </h2>
        </div>
        <p className="ps-corpo" data-rv>
          O carro em 3D, direto no navegador: gire por todos os lados, toque nos pontos dourados para ver rodas, motor e faróis,
          e entre na cabine. Cada detalhe abre a ficha técnica oficial ao lado.
        </p>
      </div>

      <div className="ps-g-abas" role="tablist" aria-label="Escolha o carro">
        {FICHAS.map((f, i) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            id={`ps-g-aba-${f.id}`}
            aria-selected={i === idx}
            aria-controls="ps-g-conteudo"
            tabIndex={i === idx ? 0 : -1}
            className="ps-g-aba"
            onClick={() => trocarCarro(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const n = (idx + (e.key === "ArrowRight" ? 1 : -1) + FICHAS.length) % FICHAS.length;
              trocarCarro(n);
              document.getElementById(`ps-g-aba-${FICHAS[n].id}`)?.focus();
            }}
          >
            <span>{f.nome.split(" ")[1]}</span>
            <small>{f.modelo ? "3D + ficha" : "Ficha"}</small>
          </button>
        ))}
      </div>

      <div id="ps-g-conteudo" className="ps-g-grade" role="tabpanel" aria-labelledby={`ps-g-aba-${ficha.id}`}>
        <div className="ps-g-coluna">
          <div
            ref={caixa}
            className="ps-g-palco"
            data-fase={fase}
            data-modo={modo}
            data-tem3d={tem3d ? "1" : "0"}
            tabIndex={ativo3d ? 0 : -1}
            role={ativo3d ? "application" : undefined}
            aria-roledescription={ativo3d ? "visualizador 3D" : undefined}
            aria-label={
              ativo3d
                ? `${ficha.nome} em 3D. Setas giram, mais e menos aproximam${modo === "dentro" ? ", Esc sai da cabine" : ""}.`
                : undefined
            }
            onKeyDown={teclado}
          >
            {/* capa: imagem leve até a pessoa pedir o 3D */}
            {modelo && fase !== "pronto" && (
              <Image
                key={modelo.capa}
                src={modelo.capa}
                alt={`${ficha.nome} em 3D, parado: clique em Girar em 3D para mexer`}
                width={1280}
                height={800}
                sizes="(min-width: 1000px) 58vw, 94vw"
                className="ps-g-capa"
              />
            )}
            {!modelo && fotoKwid && (
              <figure className="ps-g-semmodelo">
                <Image src={fotoKwid.src} alt={fotoKwid.alt} width={fotoKwid.w} height={fotoKwid.h} sizes="(min-width: 1000px) 58vw, 94vw" />
                <figcaption>{ficha.semModelo}</figcaption>
              </figure>
            )}

            {/* pontos dourados que acompanham o carro (para mouse e toque; no teclado, os botões abaixo) */}
            {ativo3d && (
              <div className="ps-g-pontos">
                {ficha.pontos.map((pt) => (
                  <button
                    key={`${ficha.id}-${pt.id}`}
                    ref={(el) => {
                      const k = `${ficha.id}-${pt.id}`;
                      if (el) els.current.set(k, el);
                      else els.current.delete(k);
                    }}
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    className="ps-g-ponto"
                    data-ativo={ponto === pt.id ? "1" : "0"}
                    data-oculto="1"
                    onClick={() => escolher(pt)}
                  >
                    <span className="ps-g-ponto-anel" />
                    <span className="ps-g-ponto-nome">{pt.nome}</span>
                  </button>
                ))}
              </div>
            )}

            {modelo && (fase === "capa" || fase === "erro") && (
              <div className="ps-g-chamada">
                <button
                  type="button"
                  className="ps-btn ps-btn-ouro"
                  onClick={() => void abrirCarro(ficha)}
                  onPointerEnter={() => void import("./palco3d")}
                  onFocus={() => void import("./palco3d")}
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M3 12a9 4 0 1 0 18 0 9 4 0 1 0-18 0" fill="none" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M17 9.5l2.6 2.4-2.6 2.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                  Girar em 3D
                </button>
                <span>{fase === "erro" ? "Não abriu neste aparelho. Tente de novo." : `Arquivo de ${modelo.peso}, baixa só agora`}</span>
              </div>
            )}

            {fase === "carregando" && (
              <div className="ps-g-carga" role="progressbar" aria-label="Carregando o carro em 3D" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progresso * 100)}>
                <span className="ps-g-carga-trilho">
                  <span style={{ transform: `scaleX(${Math.max(0.04, progresso)})` }} />
                </span>
                <span>{progresso > 0.98 ? "Montando o carro…" : `Trazendo o carro · ${Math.round(progresso * 100)}%`}</span>
              </div>
            )}

            {ativo3d && dica && (
              <p className="ps-g-dica" aria-hidden="true">
                {toque ? "Arraste para girar · pinça para aproximar" : "Arraste para girar · Ctrl + roda para aproximar"}
              </p>
            )}

            {ativo3d && pAtivo && (pAtivo.id !== "cabine" || !modelo?.olhos) && (
              <div className="ps-g-legenda">
                <p className="ps-num">{pAtivo.nome}</p>
                <p>{pAtivo.texto}</p>
                {pAtivo.id === "cabine" && ficha.id === "argo" && (
                  <button type="button" className="ps-btn ps-btn-linha" data-explorar="argo" data-aba="dentro" aria-haspopup="dialog">
                    Ver a cabine real
                  </button>
                )}
              </div>
            )}
          </div>

          {/* comandos do 3D: tudo também no teclado */}
          {ativo3d && (
            <div className="ps-g-comandos">
              {modo === "fora" ? (
                <>
                  <div className="ps-g-grupo" role="group" aria-label="Ângulo">
                    {VISTAS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        className="ps-g-chip"
                        onClick={() => {
                          palco.current?.vista(v.az, v.el);
                          palco.current?.autoGiro(false);
                          setGiro(false);
                          setPonto(null);
                        }}
                      >
                        {v.nome}
                      </button>
                    ))}
                  </div>
                  <div className="ps-g-grupo" role="group" aria-label="Aproximar e girar">
                    <button type="button" className="ps-g-chip ps-g-icone" aria-label="Afastar" onClick={() => palco.current?.aproximar(1.14)}>
                      −
                    </button>
                    <button type="button" className="ps-g-chip ps-g-icone" aria-label="Aproximar" onClick={() => palco.current?.aproximar(0.88)}>
                      +
                    </button>
                    <button
                      type="button"
                      className="ps-g-chip"
                      aria-pressed={giro}
                      onClick={() => {
                        palco.current?.autoGiro(!giro);
                        setGiro(!giro);
                      }}
                    >
                      Giro automático
                    </button>
                  </div>
                  <div className="ps-g-grupo ps-g-cores" role="group" aria-label="Cor da lataria (ilustrativa)">
                    {CORES.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        className="ps-g-cor"
                        style={{ "--c": c.hex } as React.CSSProperties}
                        aria-pressed={cores[ficha.id] === c.hex}
                        aria-label={c.nome}
                        title={c.nome}
                        onClick={() => {
                          setCores((v) => ({ ...v, [ficha.id]: c.hex }));
                          palco.current?.cor(c.hex);
                        }}
                      />
                    ))}
                    <span className="ps-g-cores-nota">cores ilustrativas</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="ps-g-grupo" role="group" aria-label="Lugar na cabine">
                    {modelo?.olhos?.map((o) => (
                      <button key={o.id} type="button" className="ps-g-chip" aria-pressed={olho === o.id} onClick={() => entrar(o.id)}>
                        {o.nome}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="ps-btn ps-btn-linha ps-g-sair" onClick={sair}>
                    Sair do carro
                  </button>
                </>
              )}
            </div>
          )}

          {/* pontos de interesse em botões de verdade: acessíveis e úteis no celular */}
          {tem3d && (
            <div className="ps-g-grupo ps-g-lista" role="group" aria-label={modo === "dentro" ? "Pontos da cabine" : "Pontos do carro"}>
              {ficha.pontos
                .filter((pt) => Boolean(pt.dentro) === (modo === "dentro"))
                .map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    className="ps-g-chip ps-g-chip-ponto"
                    aria-pressed={ponto === pt.id}
                    disabled={!ativo3d && pt.id !== "cabine"}
                    onClick={() => (ativo3d ? escolher(pt) : void abrirCarro(ficha))}
                  >
                    <span className="ps-g-chip-ponto-o" aria-hidden="true" />
                    {pt.nome}
                  </button>
                ))}
            </div>
          )}

          {modelo && (
            <p className="ps-nota ps-g-credito">
              {modelo.aviso} Modelo 3D:{" "}
              <a href={modelo.credito.url} target="_blank" rel="noopener noreferrer">
                “{modelo.credito.titulo}”
              </a>
              , de {modelo.credito.autor}, licença{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener noreferrer">
                {modelo.credito.licenca}
              </a>
              ; comprimido e com a cor da lataria alterável nesta prévia.
            </p>
          )}
        </div>

        {/* ficha técnica: acende o grupo do ponto escolhido */}
        <div ref={painel} className="ps-g-ficha" aria-label={`Ficha técnica do ${ficha.nome}`} role="region" tabIndex={0}>
          <p className="ps-num">Ficha técnica oficial</p>
          <h3 className="ps-g-ficha-nome">
            {ficha.nome} <em>{ficha.versao}</em>
          </h3>
          {ficha.blocos.map((b) => (
            <div key={b.grupo} className="ps-g-bloco" data-grupo={b.grupo} data-aceso={pAtivo?.grupo === b.grupo ? "1" : "0"}>
              <h4>{b.titulo}</h4>
              <dl>
                {b.linhas.map((l) => (
                  <div key={l.rotulo} data-aceso={l.ponto && l.ponto === ponto ? "1" : "0"}>
                    <dt>{l.rotulo}</dt>
                    <dd>
                      {l.valor}
                      {l.nota && <small> ({l.nota})</small>}
                      <a href={`#ps-g-fonte-${ficha.id}-${l.fonte}`} className="ps-g-ref" aria-label={`fonte ${fontes.indexOf(l.fonte) + 1}`}>
                        {fontes.indexOf(l.fonte) + 1}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <ol className="ps-g-fontes">
            {fontes.map((id) => (
              <li key={id} id={`ps-g-fonte-${ficha.id}-${id}`}>
                <span className="ps-g-tipo">{FONTES[id].tipo}</span>
                <a href={FONTES[id].url} target="_blank" rel="noopener noreferrer">
                  {FONTES[id].nome}
                </a>
              </li>
            ))}
          </ol>
          <p className="ps-g-ficha-nota">
            Dados da versão de fábrica. Opcionais e estado do carro anunciado a confirmar com a Platinum.
          </p>
        </div>
      </div>

      <Comparativo />

      <p className="ps-sr-so" aria-live="polite">
        {aviso}
      </p>
    </section>
  );
}
