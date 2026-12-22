"use client";

import { useEffect, useRef, useState } from "react";
import { waExemplo } from "../../_vitrine/Faixa";
import { Lanche, Letreiro, type Camada } from "./Arte";
import { criarSpray, type Spray } from "./spray";

const CORES = [
  { nome: "Coral", hex: "#ff4f2e" },
  { nome: "Turquesa", hex: "#24e0cf" },
  { nome: "Amarelo", hex: "#ffd12b" },
  { nome: "Rosa", hex: "#ff4fb4" },
  { nome: "Branco", hex: "#fff8e6" },
];

const CARDAPIO: { nome: string; frase: string; itens: string; preco: number; camadas: Camada[]; papel: string; tinta: string; giro: number }[] = [
  {
    nome: "Clássico",
    frase: "o primeiro da rua",
    itens: "Carne 120 g, queijo, tomate, alface e molho da casa",
    preco: 28,
    camadas: ["alface", "tomate", "queijo", "carne"],
    papel: "#24e0cf",
    tinta: "#120838",
    giro: -2.5,
  },
  {
    nome: "Beco Duplo",
    frase: "não cabe na mão",
    itens: "Duas carnes, dois queijos, bacon e cebola roxa",
    preco: 38,
    camadas: ["bacon", "queijo", "carne", "cebola", "queijo", "carne"],
    papel: "#ff4fb4",
    tinta: "#120838",
    giro: 1.8,
  },
  {
    nome: "Muro Verde",
    frase: "sem carne, sem papo",
    itens: "Cogumelo na chapa, queijo, tomate e muita folha",
    preco: 32,
    camadas: ["alface", "tomate", "cogumelo", "queijo", "alface"],
    papel: "#ffd12b",
    tinta: "#120838",
    giro: -1.2,
  },
  {
    nome: "Madrugada",
    frase: "cura qualquer rolê",
    itens: "Carne, bacon, cebola na chapa e queijo derretido",
    preco: 35,
    camadas: ["cebola", "bacon", "queijo", "carne"],
    papel: "#fff1d6",
    tinta: "#2b0f86",
    giro: 2.6,
  },
];

/** altura do aviso fixo no topo, em px */
const FAIXA = 44;

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Muro() {
  const secao = useRef<HTMLElement>(null);
  const janela = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const cidade = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const lata = useRef<HTMLDivElement>(null);
  const spray = useRef<Spray | null>(null);
  const [cor, setCor] = useState(0);
  const [comanda, setComanda] = useState<number[]>(() => CARDAPIO.map(() => 0));

  const itens = comanda.reduce((s, n) => s + n, 0);
  const total = comanda.reduce((s, n, i) => s + n * CARDAPIO[i].preco, 0);

  useEffect(() => {
    const sec = secao.current!;
    const jan = janela.current!;
    const tri = trilho.current!;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)");
    const raio = () => Math.max(20, Math.min(38, jan.clientHeight * 0.042));
    const s = criarSpray(tela.current!, raio);
    spray.current = s;
    let curso = 0;
    let quadro = 0;

    const posicionar = () => {
      quadro = 0;
      const x = Math.min(curso, Math.max(0, FAIXA - sec.getBoundingClientRect().top));
      tri.style.transform = `translate3d(${-x}px,0,0)`;
      cidade.current!.style.transform = `translate3d(${calmo.matches ? -x : -x * 0.32}px,0,0)`;
      jan.style.setProperty("--p", String(curso ? x / curso : 0));
    };
    const aoRolar = () => {
      if (!quadro) quadro = requestAnimationFrame(posicionar);
    };
    let larg = 0;
    let alt = 0;
    const medir = () => {
      const w = tri.scrollWidth;
      const h = tri.clientHeight;
      curso = Math.max(0, w - jan.clientWidth);
      sec.style.height = `${curso + jan.clientHeight}px`;
      if (w !== larg || Math.abs(h - alt) > 2) {
        larg = w;
        alt = h;
        s.medir(w, h);
      }
      posicionar();
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(jan);
    obs.observe(tri);
    window.addEventListener("scroll", aoRolar, { passive: true });

    // Links do menu e foco pelo teclado levam ao trecho certo da parede.
    const irPara = (el: HTMLElement, suave: boolean) => {
      const r = el.getBoundingClientRect();
      const x = r.left - tri.getBoundingClientRect().left - Math.max(24, (jan.clientWidth - r.width) / 2);
      const topo = sec.getBoundingClientRect().top + window.scrollY - FAIXA;
      window.scrollTo({ top: topo + Math.max(0, Math.min(curso, x)), behavior: suave && !calmo.matches ? "smooth" : "instant" });
    };
    const aoClicar = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#vl-"]');
      const alvo = a && document.getElementById(a.hash.slice(1));
      if (!alvo) return;
      e.preventDefault();
      irPara(alvo, true);
      alvo.focus({ preventScroll: true });
    };
    const aoFocar = (e: FocusEvent) => {
      jan.scrollLeft = 0;
      const el = e.target as HTMLElement;
      if (!tri.contains(el) || !el.matches(":focus-visible")) return;
      const r = el.getBoundingClientRect();
      if (r.left < 0 || r.right > jan.clientWidth) irPara(el, false);
    };
    jan.addEventListener("click", aoClicar);
    jan.addEventListener("focusin", aoFocar);

    // Spray: arrastar pinta; tocar em link ou botão continua clicando.
    const ponto = (e: PointerEvent) => {
      const r = tri.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    let pintando = false;
    const descer = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("a,button")) return;
      pintando = true;
      jan.classList.add("vl-pintando");
      tri.setPointerCapture(e.pointerId);
      s.inicio(...ponto(e));
    };
    const mover = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        const r = jan.getBoundingClientRect();
        lata.current!.style.transform = `translate3d(${e.clientX - r.left}px,${e.clientY - r.top}px,0)`;
        jan.classList.toggle("vl-com-lata", !(e.target as Element).closest("a,button"));
      }
      if (pintando) s.mover(...ponto(e));
    };
    const soltar = () => {
      pintando = false;
      jan.classList.remove("vl-pintando");
      s.fim();
    };
    const sair = () => jan.classList.remove("vl-com-lata");
    tri.addEventListener("pointerdown", descer);
    tri.addEventListener("pointermove", mover);
    tri.addEventListener("pointerup", soltar);
    tri.addEventListener("pointercancel", soltar);
    tri.addEventListener("pointerleave", sair);

    // Demonstração: um traço se pinta sozinho embaixo do letreiro.
    let demo = 0;
    const rabisco = () => {
      const alvo = tri.querySelector(".vl-rabisco")!.getBoundingClientRect();
      const base = tri.getBoundingClientRect();
      const ptos = Array.from({ length: 70 }, (_, i) => {
        const f = i / 69;
        return [alvo.left - base.left + f * alvo.width, alvo.top - base.top + alvo.height * (0.5 + Math.sin(f * 15) * 0.42 * (1 - f * 0.6))] as const;
      });
      s.cor("#ff4fb4");
      if (calmo.matches) {
        s.inicio(...ptos[0]);
        ptos.slice(1).forEach((p) => {
          s.mover(...p);
          s.fim();
          s.inicio(...p);
        });
        s.fim();
        s.cor(CORES[0].hex);
        return;
      }
      let i = 0;
      s.inicio(...ptos[0]);
      const passo = () => {
        i++;
        if (pintando || i >= ptos.length) {
          if (!pintando) s.fim();
          s.cor(CORES[0].hex);
          return;
        }
        s.mover(...ptos[i]);
        demo = requestAnimationFrame(passo);
      };
      demo = requestAnimationFrame(passo);
    };
    let vivo = true;
    let espera = 0;
    document.fonts.ready.then(() => {
      if (vivo) espera = window.setTimeout(rabisco, calmo.matches ? 0 : 900);
    });

    return () => {
      vivo = false;
      clearTimeout(espera);
      cancelAnimationFrame(demo);
      cancelAnimationFrame(quadro);
      obs.disconnect();
      window.removeEventListener("scroll", aoRolar);
      s.destruir();
    };
  }, []);

  const trocarCor = (i: number) => {
    setCor(i);
    spray.current?.cor(CORES[i].hex);
  };

  return (
    <main ref={secao} className="vl-secao">
      <div ref={janela} className="vl-janela" style={{ "--tinta": CORES[cor].hex } as React.CSSProperties}>
        <div ref={cidade} className="vl-cidade" aria-hidden="true" />

        <header className="vl-topo">
          <a href="#vl-inicio" className="vl-logo" aria-label="Viela, início">
            Viela
          </a>
          <nav aria-label="Seções">
            <a href="#vl-cardapio">Cardápio</a>
            <a href="#vl-parede" className="vl-so-largo">
              Sua parede
            </a>
            <a href="#vl-visita">Onde fica</a>
          </nav>
        </header>

        <div ref={trilho} className="vl-trilho">
          <div className="vl-muro" aria-hidden="true" />
          <div className="vl-calcada" aria-hidden="true" />

          <section id="vl-inicio" tabIndex={-1} className="vl-painel vl-p-inicio">
            <h1>
              <span className="vt-sr">Viela, burger de rua</span>
              <Letreiro />
            </h1>
            <div className="vl-rabisco" aria-hidden="true" />
            <p className="vl-lema">Burger de rua, feito na chapa.</p>
            <a href="#vl-cardapio" className="vl-botao">
              Ver o cardápio
            </a>
          </section>

          <section id="vl-cardapio" tabIndex={-1} className="vl-painel vl-p-cardapio" aria-label="Cardápio">
            <h2 className="vl-estencil">
              Colado <br />
              na parede
            </h2>
            <ul className="vl-cartazes">
              {CARDAPIO.map((l, i) => (
                <li
                  key={l.nome}
                  className="vl-cartaz"
                  style={{ "--papel": l.papel, "--nanquim": l.tinta, "--giro": `${l.giro}deg` } as React.CSSProperties}
                >
                  <div className="vl-folha">
                    <h3>{l.nome}</h3>
                    <p className="vl-frase">{l.frase}</p>
                    <Lanche camadas={l.camadas} tinta={l.tinta} />
                    <p className="vl-itens">{l.itens}</p>
                    <div className="vl-pe">
                      <strong>{reais(l.preco)}</strong>
                      <button
                        type="button"
                        onClick={() => setComanda((c) => c.map((n, j) => (j === i ? n + 1 : n)))}
                      >
                        {comanda[i] ? `Mais um (${comanda[i]})` : "Quero"}
                        <span className="vt-sr"> {l.nome}</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section id="vl-parede" tabIndex={-1} className="vl-painel vl-p-parede">
            <h2 className="vl-estencil">Essa parede é sua</h2>
            <p className="vl-bilhete">Escolha uma lata aqui embaixo, segure e arraste. Se parar a mão, escorre.</p>
          </section>

          <section id="vl-visita" tabIndex={-1} className="vl-painel vl-p-visita">
            <div className="vl-porta">
              <p className="vl-neon" aria-hidden="true">
                aberto
              </p>
              <h2>Cola aqui</h2>
              <dl>
                <div>
                  <dt>Quando</dt>
                  <dd>Terça a domingo, das 18h à 1h</dd>
                </div>
                <div>
                  <dt>Onde</dt>
                  <dd>Rua de Exemplo, 51, nos fundos</dd>
                </div>
              </dl>
            </div>
            <div className="vl-comanda" aria-live="polite">
              <h2>Comanda</h2>
              {itens === 0 ? (
                <p>Ainda vazia. Volte aos cartazes e escolha o seu.</p>
              ) : (
                <>
                  <ul>
                    {CARDAPIO.map((l, i) =>
                      comanda[i] ? (
                        <li key={l.nome}>
                          <span>
                            {comanda[i]}x {l.nome}
                          </span>
                          <button
                            type="button"
                            aria-label={`Tirar um ${l.nome}`}
                            onClick={() => setComanda((c) => c.map((n, j) => (j === i ? n - 1 : n)))}
                          >
                            tirar
                          </button>
                          <span>{reais(comanda[i] * l.preco)}</span>
                        </li>
                      ) : null,
                    )}
                  </ul>
                  <p className="vl-total">
                    <span>Total</span> <span>{reais(total)}</span>
                  </p>
                </>
              )}
              <small>Num site de verdade, este pedido chega pronto no WhatsApp da loja.</small>
              <a href={waExemplo("Viela")} target="_blank" rel="noopener noreferrer" className="vl-botao">
                Quero um site assim
                <span className="vt-sr"> (abre em nova aba)</span>
              </a>
            </div>
          </section>

          <canvas ref={tela} className="vl-tinta" aria-hidden="true" />
        </div>

        <div className="vl-latas" role="group" aria-label="Latas de spray">
          {CORES.map((c, i) => (
            <button
              key={c.hex}
              type="button"
              className="vl-lata"
              aria-pressed={i === cor}
              aria-label={`Spray ${c.nome}`}
              style={{ "--c": c.hex } as React.CSSProperties}
              onClick={() => trocarCor(i)}
            >
              <svg viewBox="0 0 40 84" aria-hidden="true">
                <rect x="15" y="2" width="10" height="9" rx="2" fill="#fff8e6" />
                <path d="M9 22q0-11 11-11t11 11z" fill="#c9c4d6" />
                <rect x="5" y="22" width="30" height="60" rx="4" fill="var(--c)" />
                <rect x="5" y="40" width="30" height="24" fill="#120838" />
                <path d="M12 58l8-12 8 12z" fill="var(--c)" />
                <rect x="9" y="25" width="4" height="54" rx="2" fill="#fff" opacity=".45" />
              </svg>
            </button>
          ))}
          <button type="button" className="vl-limpar" onClick={() => spray.current?.limpar()}>
            Limpar
          </button>
        </div>
        <div className="vl-progresso" aria-hidden="true" />
        <div ref={lata} className="vl-cursor" aria-hidden="true">
          <i />
        </div>
      </div>
    </main>
  );
}
