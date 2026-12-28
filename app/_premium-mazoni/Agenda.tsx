"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { alterna, avisaTroca, calcula, junta, limpa, linkAgenda, linkWhats, lista, mensagem, nomeNaFrase, reais, temTudo, tempo } from "./conta";
import { CASA, COMBOS, EQUIPE, GRUPOS, LINKS, SERVICOS, type Barbeiro } from "./dados";

/** Avisa a barra do celular do total escolhido. */
export interface AvisoConta {
  total: number;
  minutos: number;
}

const semAviso = () => () => undefined;

function Item({ id, nome, obs, preco, min, marcado, noCombo, aoMudar }: {
  id: string;
  nome: string;
  obs?: string;
  preco: number;
  min: number;
  marcado: boolean;
  /** Já está pago dentro do combo: o preço avulso sai de cena para a soma bater com os olhos. */
  noCombo?: boolean;
  aoMudar: () => void;
}) {
  return (
    <li>
      <label className="mz-item" data-servico={id}>
        <input type="checkbox" checked={marcado} onChange={aoMudar} />
        <span className="mz-item__marca" aria-hidden="true" />
        <span className="mz-item__nome">
          {nome.split(/(?<=,) /).map((parte, i) => (
            <span key={parte}>
              {i ? " " : null}
              {parte}
            </span>
          ))}
          {obs ? <small>{obs}</small> : null}
        </span>
        <span className="mz-item__guia" style={{ "--cinco": min / 5 } as CSSProperties} aria-hidden="true" />
        <span className="mz-item__tempo">{tempo(min)}</span>
        {noCombo ? <span className="mz-item__preco is-no-combo">no combo</span> : <span className="mz-item__preco">{reais(preco)}</span>}
      </label>
    </li>
  );
}

/** Régua de tempo: um traço a cada 5 minutos, número a cada meia hora, um pedaço por serviço. */
function Regua({ partes, minutos }: { partes: { id: string; min: number }[]; minutos: number }) {
  const escala = Math.max(60, Math.ceil(minutos / 30) * 30);
  const pontos = Array.from({ length: escala / 30 + 1 }, (_, i) => i * 30);
  return (
    <div className="mz-tempo" style={{ "--traco": `${(5 / escala) * 100}%`, "--maior": `${(30 / escala) * 100}%` } as CSSProperties} aria-hidden="true">
      <div className="mz-tempo__trilho">
        {partes.map((x, i) => {
          const ini = partes.slice(0, i).reduce((n, y) => n + y.min, 0);
          return (
            <i key={x.id} style={{ left: `${(ini / escala) * 100}%`, width: `${(x.min / escala) * 100}%` }} />
          );
        })}
      </div>
      <div className="mz-tempo__numeros">
        {pontos.map((n) => (
          <span key={n} style={{ left: `${(n / escala) * 100}%` }}>
            {n === 0 ? "0" : tempo(n)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** "Monte seu horário": marca, soma, troca pelo combo quando sai mais barato e leva para a agenda ou o WhatsApp. */
export default function Agenda({ logo }: { /** Vem pronto do servidor, para o desenho não pesar no JavaScript. */ logo: ReactNode }) {
  const [{ ids, troca }, setEscolha] = useState<{ ids: string[]; troca: string | null }>({ ids: [], troca: null });
  const setIds = useCallback((muda: (atual: string[]) => string[]) => {
    setEscolha((e) => {
      const novo = muda(e.ids);
      return { ids: novo, troca: avisaTroca(e.ids, novo) };
    });
  }, []);
  const [com, setCom] = useState<Barbeiro["id"] | null>(null);
  const conta = useMemo(() => calcula(ids), [ids]);
  const barbeiro = EQUIPE.find((b) => b.id === com) ?? null;
  const destino = linkAgenda(conta);
  const vazio = conta.linhas.length === 0;
  // antes de o JavaScript ligar os botões são links de verdade; depois, com a comanda vazia, eles levam à lista
  const ligado = useSyncExternalStore(semAviso, () => true, () => false);
  const espera = ligado && vazio;
  const [chama, setChama] = useState(false);
  const quadro = useRef<HTMLDivElement>(null);
  const pede = useRef(false);
  const juntos = COMBOS.find((c) => c.id === conta.combo?.id)?.junta ?? [];
  const comanda = useRef<HTMLDivElement>(null);

  // comanda mais alta que a tela: ela gruda pelo pé, com os dois botões sempre à vista
  useEffect(() => {
    const el = comanda.current;
    if (!el) return;
    const mede = new ResizeObserver(() => el.style.setProperty("--alto", `${el.offsetHeight}px`));
    mede.observe(el);
    return () => mede.disconnect();
  }, []);

  // fotos da galeria e "marcar com o Léo" já chegam aqui com a escolha feita
  useEffect(() => {
    const clique = (ev: MouseEvent) => {
      if (!(ev.target instanceof Element)) return;
      const quero = ev.target.closest<HTMLElement>("[data-quero]")?.dataset.quero;
      if (quero) setIds((a) => junta(a, limpa(quero.split(" "))));
      const quem = ev.target.closest<HTMLElement>("[data-com]")?.dataset.com;
      const b = EQUIPE.find((x) => x.id === quem);
      if (b) setCom(b.id);
    };
    document.addEventListener("click", clique);
    return () => document.removeEventListener("click", clique);
  }, [setIds]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent<AvisoConta>("mz:conta", { detail: { total: conta.total, minutos: conta.minutos } }));
  }, [conta]);

  // o foco vai para a primeira caixinha, mesmo quando a rolagem suave termina e foca o quadro da lista
  const primeira = () => quadro.current?.querySelector("input")?.focus({ preventScroll: true });
  const mostraLista = () => {
    setChama(true);
    pede.current = true;
    requestAnimationFrame(primeira);
  };
  const recebeFoco = (ev: FocusEvent<HTMLDivElement>) => {
    if (!pede.current || ev.target !== ev.currentTarget) return;
    pede.current = false;
    primeira();
  };

  const trocaCombo = (partes: readonly string[], ligado: boolean) =>
    setIds((a) => (ligado ? limpa(a.filter((x) => !partes.includes(x))) : junta(partes.includes("sobrancelha") ? a : a.filter((x) => x !== "sobrancelha"), partes)));

  return (
    <div className="mz-agenda">
      <div ref={quadro} className={`mz-lista ${chama ? "is-chama" : ""}`} id="precos" onFocus={recebeFoco} onAnimationEnd={() => setChama(false)}>
        <fieldset className="mz-grupo mz-grupo--combo">
          <legend>Combos da casa</legend>
          <ul>
            {[...COMBOS].reverse().map((c) => {
              const ligado = conta.combo?.id === c.id;
              return (
                <Item key={c.id} id={c.id} nome={c.nome} preco={c.preco} min={c.min} marcado={ligado} aoMudar={() => trocaCombo(c.junta, ligado)} />
              );
            })}
          </ul>
        </fieldset>
        {GRUPOS.map((g) => (
          <fieldset key={g.id} className="mz-grupo">
            <legend>{g.nome}</legend>
            <ul>
              {SERVICOS.filter((s) => s.grupo === g.id).map((s) => (
                <Item key={s.id} id={s.id} nome={s.nome} obs={s.obs} preco={s.preco} min={s.min} marcado={ids.includes(s.id)} noCombo={juntos.includes(s.id)} aoMudar={() => setIds((a) => alterna(a, s.id))} />
              ))}
            </ul>
          </fieldset>
        ))}
      </div>

      <div ref={comanda} className="mz-comanda mz-claro" id="comanda">
        <div className="mz-comanda__topo">
          {logo}
          <p>
            <b>Comanda</b>
            {barbeiro ? `com o ${barbeiro.nome}` : "com quem estiver livre"}
          </p>
        </div>
        <div className="mz-comanda__vivo" role="status">
          <Regua partes={conta.linhas} minutos={conta.minutos} />
          {vazio ? (
            <p className="mz-comanda__vazia">Marque na lista o que você quer fazer. A soma, o tempo e o desconto do combo saem na hora, e os botões acendem.</p>
          ) : (
            <>
              <ul className="mz-comanda__itens">
                {conta.linhas.map((l) => (
                  <li key={l.id}>
                    <span>{l.nome}</span>
                    <span>{reais(l.preco)}</span>
                  </li>
                ))}
              </ul>
              <p className="mz-comanda__total">
                <strong>{reais(conta.total)}</strong>
                <span>{tempo(conta.minutos)} na cadeira</span>
                {conta.economia > 0 ? <em>O combo tirou {reais(conta.economia)} da conta</em> : null}
              </p>
              {troca ? <p className="mz-comanda__dica">{troca}</p> : null}
              {temTudo(ids, ["tesoura", "barba"]) ? (
                <p className="mz-comanda__dica">Pergunte se o corte só tesoura entra no Corte e barba, que sai por {reais(60)}.</p>
              ) : null}
            </>
          )}
        </div>

        <fieldset className="mz-quem">
          <legend>Com quem?</legend>
          <div>
            {[null, ...EQUIPE].map((b) => (
              <label key={b?.id ?? "tanto"} data-barbeiro={b?.id ?? "tanto-faz"}>
                <input type="radio" name="mz-barbeiro" checked={com === (b?.id ?? null)} onChange={() => setCom(b?.id ?? null)} />
                <span>{b?.nome ?? "Tanto faz"}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mz-comanda__botoes">
          {[
            { nome: "Marcar na agenda online", url: destino.url, classe: "mz-btn mz-btn--luz" },
            { nome: "Mandar no WhatsApp", url: linkWhats(mensagem(conta, barbeiro?.nome)), classe: "mz-btn" },
          ].map((b) =>
            espera ? (
              <a key={b.nome} className={`${b.classe} is-espera`} href="#precos" onClick={mostraLista}>
                {b.nome}
                <span className="mz-oculto"> (primeiro marque um serviço, este link leva à lista)</span>
              </a>
            ) : (
              <a key={b.nome} className={b.classe} href={b.url} target="_blank" rel="noopener noreferrer">
                {b.nome}
                <span className="mz-oculto"> (abre em nova aba)</span>
              </a>
            ),
          )}
        </div>
        {espera ? (
          <p className="mz-comanda__nota">
            Prefere escolher por lá?{" "}
            <a href={LINKS.agenda} target="_blank" rel="noopener noreferrer">
              Abra a agenda online<span className="mz-oculto"> (abre em nova aba)</span>
            </a>
          </p>
        ) : null}
        {destino.abreEm && (destino.resto.length > 0 || barbeiro) ? (
          <p className="mz-comanda__nota">
            {destino.resto.length > 0
              ? `A agenda online abre em ${nomeNaFrase(destino.abreEm)}. Para juntar ${lista(destino.resto.map(nomeNaFrase))}, o WhatsApp resolve de uma vez. `
              : null}
            {barbeiro ? `Na agenda online, escolha o ${barbeiro.nome} ao marcar.` : null}
          </p>
        ) : null}
        <p className="mz-comanda__nota">Valores da agenda online em {CASA.vistoEm}. Dinheiro, crédito ou débito.</p>
      </div>
    </div>
  );
}
