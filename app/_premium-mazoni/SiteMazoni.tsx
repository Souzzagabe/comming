import type { CSSProperties, ReactNode } from "react";
import Aberto, { Semana } from "./Aberto";
import Agenda from "./Agenda";
import Barra from "./Barra";
import { linkWhats, reais } from "./conta";
import { AVALIACOES, CASA, CORTES, EQUIPE, FOTO_AVALIACOES, LINKS, PLANOS } from "./dados";
import { numeros, texto, titulo } from "./fontes";
import Foto from "./Foto";
import Ganchos from "./Ganchos";
import Logo from "./Logo";
import Mapa from "./Mapa";
import Maquina from "./Maquina";
import "./mazoni.css";
import Menu from "./Menu";
import Palco from "./palco/Palco";
import Titulo from "./Titulo";
import Video from "./Video";

const POSTER = "/modelos/mazoni/poster/";
const SO_CELULAR = "(max-aspect-ratio: 4/5)";
const FORA = { target: "_blank", rel: "noopener noreferrer" } as const;
const NovaAba = () => <span className="mz-oculto"> (abre em nova aba)</span>;

const SECOES = [
  { href: "#cortes", nome: "Cortes" },
  { href: "#precos", nome: "Preços" },
  { href: "#equipe", nome: "Quem corta" },
  { href: "#chegar", nome: "Onde fica" },
] as const;

/** Sem JavaScript: some o que não funciona, e o menu do celular (que aí não se fecha sozinho) vira uma lista curta no canto, sem tapar o destino do link. */
const SEM_JS = [
  ".mz-comanda__vivo,.mz-comanda__topo p,.mz-quem,.mz-item__marca,.mz-item__guia,.mz-menu__folha>:not(nav){display:none!important}",
  ".mz-topo{background:#0a0a0b!important}.mz-topo__marcar{visibility:visible!important;transform:none!important}.mz-topo__aberto{transform:none!important}",
  ".mz-item{grid-template-columns:1fr auto auto!important}",
  // sem 3D as cenas não têm o que contar presas na tela
  ".mz-cena{height:100svh!important}.mz-cena--navalha{height:130svh!important}",
  ".mz-menu__folha{left:auto!important;width:11.5rem;height:auto!important;padding:.5rem 1.25rem!important}",
  ".mz-menu__folha nav a{display:flex;align-items:center;min-height:2.75rem;font-size:1.5rem!important}",
].join("");

function Poster({ cena, primeiro }: { cena: string; primeiro?: boolean }) {
  return (
    <picture className="mz-poster">
      <source media={SO_CELULAR} srcSet={`${POSTER}${cena}-m.webp`} width={780} height={1688} />
      <img src={`${POSTER}${cena}-d.webp`} width={1920} height={1080} alt="" decoding="async" {...(primeiro ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} />
    </picture>
  );
}

/** Seção com 3D atrás: alta, transparente, com o texto preso na tela. */
function Cena({ id, cena, titulo: rotulo, children }: { id: string; cena: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} data-cena={cena} data-palco="3d" className={`mz-cena mz-cena--${cena}`} aria-labelledby={rotulo}>
      <div className="mz-segura">
        <div className="mz-fixo">
          <Poster cena={cena} primeiro={cena === "abertura"} />
          <div className="mz-veu" aria-hidden="true" data-p={cena === "z" || cena === "abertura" ? "" : undefined} />
          {children}
        </div>
      </div>
    </section>
  );
}

export default function SiteMazoni() {
  return (
    <div className={`mz mz-na-abertura mz-no-inicio ${titulo.variable} ${texto.variable} ${numeros.variable}`}>
      <link rel="preload" as="image" href={`${POSTER}abertura-m.webp`} media={SO_CELULAR} fetchPriority="high" />
      <link rel="preload" as="image" href={`${POSTER}abertura-d.webp`} media="(min-aspect-ratio: 4/5)" fetchPriority="high" />
      <noscript>
        <style>{SEM_JS}</style>
      </noscript>
      <a className="mz-pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Palco />

      <header className="mz-topo">
        <a className="mz-topo__logo" href="#topo">
          <Logo titulo={`${CASA.nome}, voltar ao começo`} />
        </a>
        <nav className="mz-topo__nav" aria-label="Seções">
          {SECOES.map((s) => (
            <a key={s.href} href={s.href}>
              {s.nome}
            </a>
          ))}
        </nav>
        <Aberto className="mz-topo__aberto" />
        <a className="mz-btn mz-btn--luz mz-topo__marcar" href="#horario">
          Marcar horário
        </a>
        <Menu>
          <nav aria-label="Menu">
            {SECOES.map((s) => (
              <a key={s.href} href={s.href}>
                {s.nome}
              </a>
            ))}
            <a href="#horario">Marcar horário</a>
          </nav>
          <Aberto />
        </Menu>
        <div className="mz-progresso" aria-hidden="true">
          <i />
          <b />
        </div>
      </header>

      <main id="conteudo" tabIndex={-1}>
        <Cena id="topo" cena="abertura" titulo="mz-t-abertura">
          <div className="mz-abertura" data-p="">
            <Titulo como="h1" id="mz-t-abertura" className="mz-abertura__frase" antes={`${CASA.nome}, barbearia em Porto Alegre.`} linhas={["Na", "régua."]} />
            <div className="mz-abertura__pe">
              <p>
                Corte, barba e sinuca no Santa Tereza.
                <span>{CASA.rua}, Porto Alegre</span>
              </p>
              <div className="mz-abertura__acoes">
                <a className="mz-btn mz-btn--luz mz-btn--g" href="#horario">
                  Marcar horário
                </a>
                <a className="mz-btn mz-btn--g" href="#precos">
                  Ver preços
                </a>
              </div>
              <a className="mz-nota" href={LINKS.agenda} {...FORA}>
                <b>{CASA.nota}</b>
                <span>
                  em {CASA.avaliacoes} avaliações
                  <br />
                  na Fresha, {CASA.vistoEm}
                </span>
                <NovaAba />
              </a>
            </div>
          </div>
        </Cena>

        <Cena id="z" cena="z" titulo="mz-t-z">
          <Logo id="mz-logo-z" avatar />
          <div className="mz-z" data-p="">
            <Titulo id="mz-t-z" linhas={["Olhe para cima."]} />
            <p>O LED do teto faz <span className="mz-junto">zigue-zague</span> na sala inteira. Do ponto certo, ele vira o{"\u00a0"}Z do nosso logo.</p>
          </div>
          <p className="mz-z__fecho" data-p="">Mesmo traço no teto, na placa e na camisa.</p>
        </Cena>

        <Cena id="navalha" cena="navalha" titulo="mz-t-navalha">
          <div className="mz-navalha">
            <Titulo id="mz-t-navalha" linhas={["A navalha", "dá a palavra", "final."]} />
            <p>Ela assina o logo, o contorno e a barba. Você só precisa ficar parado.</p>
          </div>
        </Cena>

        <section id="cortes" data-cena="cortes" data-palco="nao" className="mz-cortes" aria-labelledby="mz-t-cortes">
          <div className="mz-cortes__trilho" aria-hidden="true" />
          <div className="mz-cortes__folha">
            <div className="mz-cortes__cabeca">
              <Titulo id="mz-t-cortes" linhas={["Saiu daqui", "assim."]} />
              <p>Nenhuma foto de banco de imagem. Toque no corte que você quer e ele já entra na sua conta.</p>
            </div>
            <ul className="mz-galeria">
              {CORTES.map((c, i) => {
                const temPreco = c.quero.length > 0;
                const alvo = temPreco
                  ? { href: "#horario", "data-quero": c.quero.join(" ") }
                  : { href: linkWhats("Oi! Quero fazer um desenho no cabelo. Quanto fica e que horário vocês têm?"), ...FORA };
                return (
                  <li key={c.foto} className={`mz-corte mz-corte--${i + 1}`} data-ver="">
                    <a {...alvo}>
                      <Foto nome={c.foto} foco={c.foco} zoom={c.zoom} />
                      <span className="mz-corte__pe">
                        <b>{c.nome}</b>
                        <span>
                          {temPreco ? "Quero assim" : "Quanto custa?"}
                          {temPreco ? null : <NovaAba />}
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <Cena id="maquina" cena="maquina" titulo="mz-t-maquina">
          <div className="mz-maquina">
            <div className="mz-maquina__texto">
              <Titulo id="mz-t-maquina" linhas={["Passe a", "máquina."]} />
              <p>Do três ao zero, sem degrau no meio. Parece fácil até a sua vez.</p>
            </div>
            <Maquina />
          </div>
        </Cena>

        <section id="horario" data-cena="horario" data-palco="nao" className="mz-secao mz-horario" aria-labelledby="mz-t-horario">
          <div className="mz-cabeca">
            <Titulo id="mz-t-horario" className="mz-titulo--larga" linhas={["Monte seu", "horário."]} />
            <p>Marque o que vai fazer. Quando o combo sai mais barato, a conta troca sozinha.</p>
          </div>
          <Agenda logo={<Logo />} />
        </section>

        <section id="mensal" data-cena="mensal" data-palco="nao" className="mz-secao mz-mensal mz-claro" aria-labelledby="mz-t-mensal">
          <div className="mz-cabeca">
            <div className="mz-parede" aria-hidden="true" />
            <Titulo id="mz-t-mensal" className="mz-titulo--dupla" linhas={["Quatro cortes,", "preço de três."]} />
            <p>
              Planos do mês para quem não deixa o degradê vencer. Valem na <strong>segunda, terça e quarta</strong>.
            </p>
          </div>
          <ul className="mz-planos">
            {PLANOS.map((p, i) => (
              <li key={p.id} data-ver="" style={{ "--n": i } as CSSProperties}>
                <h3>{p.nome}</h3>
                <p className="mz-plano__inclui">
                  {p.inclui}
                  <small>{p.conta}</small>
                </p>
                <p className="mz-plano__preco">
                  <strong>{reais(p.preco)}</strong>
                  <span>{p.avulso ? `${reais(p.avulso - p.preco)} a menos por mês` : "por mês"}</span>
                </p>
                {p.avulso ? <span className="mz-plano__regua" style={{ "--paga": p.preco / p.avulso } as CSSProperties} aria-hidden="true" /> : null}
                <a className="mz-btn" href={linkWhats(`Oi! Quero saber do plano mensal ${p.nome} (${p.inclui.toLowerCase()}, R$ ${p.preco}). Como faço para começar?`)} {...FORA}>
                  Quero o plano {p.nome}
                  <NovaAba />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="equipe" data-cena="equipe" data-palco="nao" className="mz-secao mz-equipe" aria-labelledby="mz-t-equipe">
          <div className="mz-cabeca">
            <Titulo id="mz-t-equipe" linhas={["Quem corta."]} />
            <p>Três barbeiros, os três com nota 5,0 na Fresha. Escolha pelo corte, pela conversa ou por quem estiver livre.</p>
          </div>
          <ul className="mz-time">
            {EQUIPE.map((b, i) => (
              <li key={b.id} className={`mz-barbeiro mz-barbeiro--${b.id}`} data-ver="" style={{ "--n": i } as CSSProperties}>
                <div className="mz-retrato">
                  <Foto nome={b.id} />
                  <i className="mz-tubo" aria-hidden="true" />
                </div>
                <div className="mz-barbeiro__pe">
                  <Titulo como="h3" linhas={[b.completo]} />
                  <a className="mz-barbeiro__insta" href={b.instagram} {...FORA}>
                    {b.arroba}
                    <NovaAba />
                  </a>
                  <a className="mz-seta" href="#horario" data-com={b.id}>
                    <span>
                      Marcar<span className="mz-barbeiro__com"> com o {b.nome}</span>
                    </span>
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <Cena id="espaco" cena="sinuca" titulo="mz-t-espaco">
          <div className="mz-espaco">
            <Titulo id="mz-t-espaco" className="mz-titulo--dupla" linhas={["Depois do corte,", "sinuca."]} />
            <p>
              <span className="mz-espaco__mais">A mesa tem o nosso logo no pano e o sofá fica do lado. </span>Se perder, diz que veio só cortar o cabelo.
            </p>
          </div>
        </Cena>

        <section id="avaliacoes" data-cena="avaliacoes" data-palco="nao" className="mz-secao mz-avaliacoes mz-claro" aria-labelledby="mz-t-avaliacoes">
          <div className="mz-parede" aria-hidden="true">
            <i />
          </div>
          <div className="mz-placar">
            <h2 id="mz-t-avaliacoes">
              <b>{CASA.nota}</b> <span>em {CASA.avaliacoes} avaliações na Fresha</span>
            </h2>
            <p>
              <span>Nota vista em {CASA.vistoEm}. </span>
              <span>As frases estão do jeito que o cliente escreveu.</span>
            </p>
            <a className="mz-seta" href={LINKS.agenda} {...FORA}>
              Ler todas na Fresha
              <NovaAba />
            </a>
          </div>
          <Foto nome={FOTO_AVALIACOES} className="mz-avaliacoes__foto" />
          <ul className="mz-frases">
            {AVALIACOES.map((a) => (
              <li key={a.nome} className={a.frase.length < 14 ? "is-grande" : undefined} data-ver="">
                <blockquote>
                  <p>“{a.frase}”</p>
                </blockquote>
                <p className="mz-frases__quem">
                  <b>{a.nome}</b>
                  {a.sobre ? `, ${a.sobre}` : null}, <time dateTime={a.data}>{a.dia}</time>
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="contato" data-cena="contato" data-palco="nao" className="mz-contato" aria-labelledby="mz-t-contato">
          <div id="chegar" className="mz-vao">
            <div className="mz-porta" aria-hidden="true">
              <span />
            </div>
            <div className="mz-vao__dentro">
              <div className="mz-ida">
                <div className="mz-chegar">
                  <Titulo id="mz-t-contato" className="mz-titulo--larga" linhas={["Chega aí."]} />
                  <address>
                    {CASA.rua}
                    <br />
                    {CASA.bairro}
                    <br />
                    CEP {CASA.cep}
                  </address>
                  <p>Na porta está escrito: “Entre, ar climatizado”.</p>
                  <div className="mz-chegar__botoes">
                    <a className="mz-btn mz-btn--luz" href={LINKS.rota} {...FORA}>
                      Ver como chegar
                      <NovaAba />
                    </a>
                    <a className="mz-btn" href={linkWhats("Oi! Vim pelo site do Studio Mazoni.")} {...FORA}>
                      Chamar no WhatsApp
                      <NovaAba />
                    </a>
                    <a className="mz-btn" href={LINKS.instagram} {...FORA}>
                      Abrir o Instagram
                      <NovaAba />
                    </a>
                  </div>
                </div>
                <div className="mz-quando">
                  <h3>Horário</h3>
                  <Aberto />
                  <Semana />
                  <p className="mz-quando__nota">Em feriado, confirme no WhatsApp antes de&nbsp;vir.</p>
                </div>
              </div>
              <div className="mz-onde">
                <Mapa />
                <figure className="mz-chope">
                  <Video nome="chope" />
                  <figcaption>
                    <b>Chegou cedo?</b> Tem sinuca e tem chope. O&nbsp;chope é para maiores de&nbsp;18.
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mz-rodape">
        <div className="mz-rodape__porta">
          <Logo titulo={CASA.nome} />
        </div>
        <div className="mz-rodape__pe">
          <p>
            {CASA.nome}. {CASA.rua}, {CASA.bairro}.
          </p>
          <p>Prévia do site, feita por Gabriel de Souza.</p>
          <a href="#topo">Voltar ao topo</a>
        </div>
      </footer>

      <Barra />
      <Ganchos />
    </div>
  );
}
