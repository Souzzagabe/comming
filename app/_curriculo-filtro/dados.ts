/** Textos da página de vendas "Currículo que Passa no Filtro". Nada de promessa de emprego ou número inventado. */

/** Link do checkout (Kiwify). Vazio enquanto a conta não existe: os botões levam para a oferta. */
export const CHECKOUT_URL = "";

export const PRECO = "19,90";

/** Preço "de" mostrado riscado na oferta. */
export const PRECO_DE = "59,90";

export type Modelo = {
  id: string;
  nome: string;
  paraQuem: string;
  destaque: string;
  img: string;
};

export const MODELOS: Modelo[] = [
  {
    id: "m1",
    nome: "Primeiro emprego e estágio",
    paraQuem: "Para quem ainda tem pouca ou nenhuma experiência formal.",
    destaque: "Formação e projetos vêm primeiro, para mostrar o que você já sabe fazer.",
    img: "/modelos/curriculo/previa-modelo-1.png",
  },
  {
    id: "m2",
    nome: "Profissional",
    paraQuem: "Para quem já tem experiência e quer subir de cargo ou trocar de empresa.",
    destaque: "Experiência em destaque, com espaço para resultados e números do seu trabalho.",
    img: "/modelos/curriculo/previa-modelo-2.png",
  },
  {
    id: "m3",
    nome: "Transição de carreira",
    paraQuem: "Para quem está mudando de área.",
    destaque:
      "Competências e projetos da área nova vêm antes da experiência antiga, sem esconder a sua história.",
    img: "/modelos/curriculo/previa-modelo-3.png",
  },
];

export const PROMPT_GRATIS = `Vou colar o texto de uma vaga. Liste:
1) as 15 palavras-chave mais importantes (cargos, ferramentas, competências);
2) o que é obrigatório e o que é diferencial;
3) as 5 entregas principais que essa pessoa vai fazer.
Responda em lista curta.

VAGA:
[cole aqui o texto da vaga]`;

export const FAQ: { p: string; r: string }[] = [
  {
    p: "Funciona na Gupy e em outros sites de vagas?",
    r: "Os modelos seguem o formato simples que os sistemas de triagem leem melhor: uma coluna, títulos comuns, sem tabelas, ícones ou caixas de texto. Isso ajuda o seu conteúdo a ser lido. Mas ninguém controla a decisão da empresa: o resultado depende da vaga, do seu perfil e do recrutador.",
  },
  {
    p: "Vocês garantem que eu vou ser chamado para entrevista?",
    r: "Não. Quem promete isso está mentindo. O kit resolve a parte que está na sua mão: um currículo legível e ajustado para cada vaga, e você mais preparado para a entrevista.",
  },
  {
    p: "Preciso pagar o ChatGPT?",
    r: "Não. Os prompts foram escritos para a versão grátis do ChatGPT e também funcionam no Gemini e no Copilot. Todos pedem para a IA usar só as informações que você passou, sem inventar nada.",
  },
  {
    p: "Abre no Google Docs ou só no Word?",
    r: "Nos dois. Os modelos vêm em Word (.docx), que abre direto no Google Docs, e também em PDF para você ver como fica.",
  },
  {
    p: "Como eu recebo?",
    r: "Logo depois do pagamento, chega no seu e-mail o acesso para baixar tudo. Não tem mensalidade: você paga uma vez e os arquivos são seus.",
  },
  {
    p: "O que vem no bônus?",
    r: "O Kit Entrevista: 30 perguntas mais comuns e como responder, o método SAR para contar suas experiências, como falar de pretensão salarial, perguntas para fazer no final, 5 prompts para treinar com IA e um checklist do dia. Ele já vem junto, sem custo a mais.",
  },
];
