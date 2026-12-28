/**
 * Prévias com endereço próprio dentro do domínio: nome.souzzagabe.com.br abre /demo/<slug>.
 *
 * Para criar outra: 1) acrescente uma linha aqui; 2) no DNS do domínio, crie um CNAME com o nome;
 * 3) na Vercel, adicione o endereço ao projeto. Sem curinga (*) no DNS: cada nome é criado à mão,
 * para ninguém de fora conseguir usar um nome livre do domínio.
 *
 * O endereço fica fácil de adivinhar e aparece em listas públicas de certificados, ao contrário
 * do link com código em /demo. Use só para quem já topou receber a prévia.
 */
export const DOMINIO = "souzzagabe.com.br";

export const PREVIAS = {
  studiomazoni: "studio-mazoni-w4tn",
} as const;

/** Endereço completo da prévia, por exemplo https://studiomazoni.souzzagabe.com.br */
export function enderecoDaPrevia(nome: keyof typeof PREVIAS): string {
  return `https://${nome}.${DOMINIO}`;
}
