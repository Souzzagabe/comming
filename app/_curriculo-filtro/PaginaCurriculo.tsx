import Image from "next/image";
import { Bricolage_Grotesque, Inter_Tight } from "next/font/google";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Check,
  ClipboardPaste,
  Download,
  FileText,
  Gift,
  GraduationCap,
  ListChecks,
  MessagesSquare,
  Repeat,
  ScanLine,
  Sparkles,
  X,
} from "lucide-react";
import CopiarPrompt from "./CopiarPrompt";
import LeituraRobo from "./LeituraRobo";
import Modelos from "./Modelos";
import { CHECKOUT_URL, FAQ, MODELOS, PRECO, PRECO_DE, PROMPT_GRATIS } from "./dados";
import "./curriculo.css";

/** Página de vendas do produto low ticket "Currículo que Passa no Filtro". Prévia privada em /demo. */
const titulo = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--cv-titulo",
  display: "swap",
});
const texto = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--cv-texto",
  display: "swap",
});

function BotaoCompra({ grande = false }: { grande?: boolean }) {
  const classe = `cv-btn${grande ? " cv-btn-grande" : ""}`;
  if (CHECKOUT_URL) {
    return (
      <a href={CHECKOUT_URL} className={classe} rel="noopener noreferrer">
        Quero o meu por R$ {PRECO} <ArrowRight size={18} aria-hidden="true" />
      </a>
    );
  }
  return (
    <a href="#oferta" className={classe}>
      Quero o meu por R$ {PRECO} <ArrowRight size={18} aria-hidden="true" />
    </a>
  );
}

const ITENS = [
  {
    icone: FileText,
    titulo: "3 modelos prontos",
    texto:
      "Primeiro emprego, profissional e transição de carreira. Em Word e Google Docs, com exemplos para você trocar pelos seus dados.",
  },
  {
    icone: Sparkles,
    titulo: "20 prompts de IA",
    texto:
      "Cole a vaga e o seu currículo no ChatGPT grátis e ajuste resumo, experiências e palavras-chave para cada vaga.",
  },
  {
    icone: ScanLine,
    titulo: "Guia: como o robô lê",
    texto:
      "O que faz um currículo ser lido e o que faz ele virar texto embaralhado. Curto e direto.",
  },
  {
    icone: ListChecks,
    titulo: "Checklists",
    texto:
      "Um para conferir o currículo antes de enviar e outro para deixar o seu LinkedIn mais fácil de achar.",
  },
];

const BONUS = [
  "30 perguntas mais comuns, com o que o recrutador quer saber e como responder",
  "Método SAR para contar suas experiências sem travar",
  "Como falar de pretensão salarial",
  "Perguntas boas para fazer no final",
  "5 prompts para treinar, incluindo um simulador de entrevista com IA",
  "Checklist do dia da entrevista",
];

const EVITE = [
  "Duas colunas e caixas de texto",
  "Ícones, estrelinhas e barras de habilidade",
  "Foto, tabelas e cabeçalho com dados",
  "O mesmo currículo para todas as vagas",
];
const FACA = [
  "Uma coluna, de cima para baixo",
  "Títulos comuns: Experiência, Formação",
  "Palavras que aparecem na vaga",
  "Resultados reais, com números quando tiver",
];

export default function PaginaCurriculo() {
  return (
    <div className={`cv ${titulo.variable} ${texto.variable}`}>
      <a href="#conteudo" className="cv-pular">
        Pular para o conteúdo
      </a>

      <header className="cv-topo">
        <a href="#inicio" className="cv-marca" aria-label="Currículo que Passa no Filtro, início">
          <span className="cv-marca-ic" aria-hidden="true">
            <FileText size={18} />
            <Check size={12} className="cv-marca-check" />
          </span>
          <span>
            Currículo que <b>Passa no Filtro</b>
          </span>
        </a>
        <a href="#oferta" className="cv-topo-cta">
          R$ {PRECO}
        </a>
      </header>

      <main id="conteudo">
        {/* HERO */}
        <section className="cv-hero" id="inicio">
          <div className="cv-hero-texto">
            <p className="cv-selo">
              <ScanLine size={15} aria-hidden="true" /> Para vagas com triagem automática
            </p>
            <h1>
              Seu currículo pode estar sendo descartado{" "}
              <span className="cv-marcador">antes de alguém ler.</span>
            </h1>
            <p className="cv-hero-sub">
              Muitas empresas usam sistemas que leem o currículo antes do recrutador. Este kit deixa
              o seu no formato que esses sistemas conseguem ler e traz 20 prompts para adaptar o
              currículo a cada vaga em minutos, com IA grátis.
            </p>
            <div className="cv-hero-acoes">
              <BotaoCompra grande />
              <a href="#robo" className="cv-link">
                Ver como o robô lê
              </a>
            </div>
            <ul className="cv-hero-fatos">
              <li>
                <Check size={16} aria-hidden="true" /> Word e Google Docs
              </li>
              <li>
                <Check size={16} aria-hidden="true" /> Acesso na hora, por e-mail
              </li>
              <li>
                <Check size={16} aria-hidden="true" /> Bônus: Kit Entrevista
              </li>
            </ul>
          </div>

          <div className="cv-hero-visual" aria-hidden="true">
            <div className="cv-hero-folha">
              <Image
                src="/modelos/curriculo/previa-modelo-2.png"
                alt=""
                width={640}
                height={905}
                priority
                sizes="(min-width: 960px) 420px, 80vw"
                className="cv-folha-img"
              />
              <span className="cv-scan" />
            </div>
            <span className="cv-chip cv-chip-1">
              <Check size={14} /> Conciliação bancária
            </span>
            <span className="cv-chip cv-chip-2">
              <Check size={14} /> Fechamento mensal
            </span>
            <span className="cv-chip cv-chip-3">
              <Check size={14} /> Excel avançado
            </span>
          </div>
        </section>

        {/* PROBLEMA */}
        <section className="cv-sec cv-problema">
          <div className="cv-cabeca">
            <p className="cv-olho">O problema</p>
            <h2>Currículo bonito nem sempre é currículo legível.</h2>
            <p>
              Modelos cheios de colunas, ícones e barrinhas ficam lindos no Canva. Só que o sistema
              de triagem lê texto, de cima para baixo. Quando o layout atrapalha, cargo, datas e
              habilidades podem sair misturados, e o seu currículo perde pontos antes de uma pessoa
              abrir.
            </p>
          </div>
          <div className="cv-compara">
            <div className="cv-compara-col is-evite">
              <h3>
                <X size={18} aria-hidden="true" /> O que atrapalha
              </h3>
              <ul>
                {EVITE.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="cv-compara-col is-faca">
              <h3>
                <Check size={18} aria-hidden="true" /> O que ajuda
              </h3>
              <ul>
                {FACA.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ROBÔ */}
        <section className="cv-sec cv-escuro" id="robo">
          <div className="cv-cabeca">
            <p className="cv-olho">Na prática</p>
            <h2>Veja o mesmo conteúdo pelos olhos do robô.</h2>
            <p>
              Troque entre os dois currículos e compare o texto que sobra depois da leitura
              automática.
            </p>
          </div>
          <LeituraRobo />
        </section>

        {/* O QUE VEM */}
        <section className="cv-sec" id="kit">
          <div className="cv-cabeca">
            <p className="cv-olho">O que vem no kit</p>
            <h2>Tudo para montar, ajustar e enviar.</h2>
          </div>
          <div className="cv-itens">
            {ITENS.map(({ icone: Icone, titulo: t, texto: d }) => (
              <article key={t} className="cv-item">
                <span className="cv-item-ic">
                  <Icone size={22} aria-hidden="true" />
                </span>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>

          <div className="cv-bonus">
            <div className="cv-bonus-texto">
              <p className="cv-bonus-tag">Bônus incluso</p>
              <h3>
                <MessagesSquare size={22} aria-hidden="true" /> Kit Entrevista
              </h3>
              <p>
                Passou na triagem? Agora é com você. O kit ajuda a chegar na entrevista sabendo o
                que dizer.
              </p>
              <ul>
                {BONUS.map((b) => (
                  <li key={b}>
                    <Check size={16} aria-hidden="true" /> {b}
                  </li>
                ))}
              </ul>
            </div>
            <div className="cv-bonus-folha" aria-hidden="true">
              <Image
                src="/modelos/curriculo/previa-kit-entrevista.png"
                alt=""
                width={640}
                height={905}
                sizes="(min-width: 960px) 340px, 70vw"
                className="cv-folha-img"
              />
            </div>
          </div>
        </section>

        {/* MODELOS */}
        <section className="cv-sec cv-papel" id="modelos">
          <div className="cv-cabeca">
            <p className="cv-olho">Os 3 modelos</p>
            <h2>Escolha o que combina com o seu momento.</h2>
            <p>
              Os exemplos dentro dos modelos são fictícios. Você troca pelos seus dados em poucos
              minutos.
            </p>
          </div>
          <Modelos modelos={MODELOS} />
        </section>

        {/* PROMPT GRÁTIS */}
        <section className="cv-sec" id="prompt">
          <div className="cv-prompt-grade">
            <div className="cv-cabeca cv-cabeca-esq">
              <p className="cv-olho">Teste agora, de graça</p>
              <h2>Um dos 20 prompts, para você usar hoje.</h2>
              <p>
                Copie, cole no ChatGPT com o texto de uma vaga e veja as palavras-chave que o seu
                currículo precisa ter. Os outros 19 ajudam a reescrever resumo, experiências e
                LinkedIn, sempre sem inventar nada.
              </p>
            </div>
            <CopiarPrompt texto={PROMPT_GRATIS} />
          </div>
        </section>

        {/* COMO FUNCIONA */}
        <section className="cv-sec cv-papel">
          <div className="cv-cabeca">
            <p className="cv-olho">Como funciona</p>
            <h2>Três passos, cada vaga.</h2>
          </div>
          <ol className="cv-passos">
            <li>
              <span className="cv-passo-ic">
                <Download size={22} aria-hidden="true" />
              </span>
              <h3>Baixe e preencha</h3>
              <p>
                Escolha o modelo e troque os exemplos pelos seus dados no Word ou no Google Docs.
              </p>
            </li>
            <li>
              <span className="cv-passo-ic">
                <ClipboardPaste size={22} aria-hidden="true" />
              </span>
              <h3>Cole a vaga e o prompt</h3>
              <p>
                A IA mostra o que a vaga pede e sugere como ajustar o seu texto, só com o que você
                passou.
              </p>
            </li>
            <li>
              <span className="cv-passo-ic">
                <Repeat size={22} aria-hidden="true" />
              </span>
              <h3>Revise e envie</h3>
              <p>Confira com o checklist, salve uma versão para essa vaga e repita na próxima.</p>
            </li>
          </ol>
        </section>

        {/* PARA QUEM */}
        <section className="cv-sec">
          <div className="cv-cabeca">
            <p className="cv-olho">Para quem é</p>
            <h2>Feito para quem está mandando currículo agora.</h2>
          </div>
          <div className="cv-quem">
            <div>
              <GraduationCap size={26} aria-hidden="true" />
              <h3>Primeiro emprego ou estágio</h3>
              <p>
                Não tem muita experiência e quer mostrar formação, cursos e projetos do jeito certo.
              </p>
            </div>
            <div>
              <Briefcase size={26} aria-hidden="true" />
              <h3>Quem já trabalha</h3>
              <p>Manda currículo e não recebe retorno, ou quer trocar de empresa ou de cargo.</p>
            </div>
            <div>
              <Repeat size={26} aria-hidden="true" />
              <h3>Quem está mudando de área</h3>
              <p>
                Precisa mostrar que o que já fez serve na área nova, sem parecer que está começando
                do zero.
              </p>
            </div>
          </div>
        </section>

        {/* OFERTA */}
        <section className="cv-sec cv-escuro" id="oferta">
          <div className="cv-oferta">
            <div className="cv-oferta-texto">
              <p className="cv-olho">Acesso completo</p>
              <h2>Preço de lanche, para usar em todas as vagas daqui pra frente.</h2>
              <ul>
                <li>
                  <Check size={18} aria-hidden="true" /> 3 modelos em Word e Google Docs
                </li>
                <li>
                  <Check size={18} aria-hidden="true" /> Guia: como o robô lê o seu currículo
                </li>
                <li>
                  <Check size={18} aria-hidden="true" /> 20 prompts para adaptar a cada vaga
                </li>
                <li>
                  <Check size={18} aria-hidden="true" /> Checklist do currículo e do LinkedIn
                </li>
                <li>
                  <Check size={18} aria-hidden="true" /> <b>Bônus:</b> Kit Entrevista completo
                </li>
              </ul>
            </div>
            <div className="cv-preco">
              <p className="cv-preco-rot">Pagamento único</p>
              <p className="cv-preco-de">
                De <s>R$ {PRECO_DE}</s> por
              </p>
              <p className="cv-preco-valor">
                <small>R$</small>
                {PRECO}
              </p>
              <p className="cv-preco-sub">Pix ou cartão · sem mensalidade</p>
              <p className="cv-preco-bonus">
                <Gift size={18} aria-hidden="true" /> + Bônus Kit Entrevista incluso
              </p>
              {CHECKOUT_URL ? (
                <BotaoCompra grande />
              ) : (
                <>
                  <span className="cv-btn cv-btn-grande is-previa" aria-disabled="true">
                    Quero o meu por R$ {PRECO} <ArrowRight size={18} aria-hidden="true" />
                  </span>
                  <p className="cv-previa">
                    Prévia: o botão de compra entra aqui quando o checkout estiver pronto.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="cv-sec" id="duvidas">
          <div className="cv-cabeca">
            <p className="cv-olho">Dúvidas</p>
            <h2>Perguntas frequentes</h2>
          </div>
          <div className="cv-faq">
            {FAQ.map((f) => (
              <details key={f.p}>
                <summary>{f.p}</summary>
                <p>{f.r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="cv-final">
          <BadgeCheck size={30} aria-hidden="true" />
          <h2>A próxima vaga pode receber um currículo melhor.</h2>
          <BotaoCompra grande />
        </section>
      </main>

      <footer className="cv-rodape">
        <p>Currículo que Passa no Filtro · produto digital.</p>
        <p>
          Nenhum material garante entrevista ou contratação. Gupy, ChatGPT, Gemini, Copilot, Word,
          Google Docs e Canva são marcas de seus donos, sem ligação com este produto.
        </p>
        <p className="cv-rodape-previa">Prévia de página de vendas feita por Gabriel de Souza.</p>
      </footer>
    </div>
  );
}
