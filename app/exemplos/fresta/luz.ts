/** Cores e posição do sol para cada hora do dia, entre 6h e 22h. */
type Cor = [number, number, number];
type Chave = { h: number; alto: Cor; baixo: Cor; parede: Cor; tinta: Cor; luz: Cor; forca: number; noite: number };

const c = (hex: string): Cor => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Cor;
const CHAVES: Chave[] = [
  { h: 6, alto: c("#5b6fae"), baixo: c("#ffb48f"), parede: c("#8b90b4"), tinta: c("#0d1430"), luz: c("#ffb27d"), forca: 0.35, noite: 0.25 },
  { h: 8, alto: c("#6fb3e8"), baixo: c("#ffe3b8"), parede: c("#d6d9e6"), tinta: c("#10264a"), luz: c("#ffe2a8"), forca: 0.8, noite: 0 },
  { h: 12, alto: c("#2f94e6"), baixo: c("#c7eaff"), parede: c("#e8f0f5"), tinta: c("#0f2b4d"), luz: c("#fff6d6"), forca: 1, noite: 0 },
  { h: 16, alto: c("#4ba0de"), baixo: c("#ffe6ae"), parede: c("#efe4d2"), tinta: c("#2a2340"), luz: c("#ffd98a"), forca: 1, noite: 0 },
  { h: 18, alto: c("#7d5bb0"), baixo: c("#ff9a4d"), parede: c("#e8a67e"), tinta: c("#2c1236"), luz: c("#ff9440"), forca: 0.95, noite: 0.1 },
  { h: 19.2, alto: c("#2f2c6e"), baixo: c("#d9628a"), parede: c("#5c4a80"), tinta: c("#fff0e2"), luz: c("#e0709a"), forca: 0.3, noite: 0.7 },
  { h: 20.5, alto: c("#0a1238"), baixo: c("#26356f"), parede: c("#2a3260"), tinta: c("#fff0d2"), luz: c("#7c95e0"), forca: 0.16, noite: 1 },
  { h: 22, alto: c("#060b26"), baixo: c("#152254"), parede: c("#1d2550"), tinta: c("#fff0d2"), luz: c("#7c95e0"), forca: 0.16, noite: 1 },
];

const rgb = (x: Cor) => `rgb(${x.map(Math.round).join(" ")})`;

export function luzDaHora(h: number) {
  const i = Math.max(0, Math.min(CHAVES.length - 2, CHAVES.findIndex((k) => k.h > h) - 1));
  const a = h >= 22 ? CHAVES[CHAVES.length - 1] : CHAVES[i];
  const b = CHAVES[Math.min(CHAVES.length - 1, i + 1)];
  const f = b.h === a.h ? 0 : Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
  const mix = (p: Cor, q: Cor) => rgb(p.map((v, k) => v + (q[k] - v) * f) as Cor);
  const num = (p: number, q: number) => p + (q - p) * f;
  // o texto muda de escuro para claro de uma vez, para nunca ficar sem contraste
  const tinta = rgb(h < 18.75 ? (h < 18 ? a.tinta : CHAVES[4].tinta) : CHAVES[5].tinta);
  const dia = (h - 5.5) / 13.5; // 0 nasce, 1 se põe
  return {
    alto: mix(a.alto, b.alto),
    baixo: mix(a.baixo, b.baixo),
    parede: mix(a.parede, b.parede),
    luz: mix(a.luz, b.luz),
    tinta,
    forca: num(a.forca, b.forca),
    noite: num(a.noite, b.noite),
    solX: 6 + dia * 88,
    solY: 70 - Math.sin(Math.max(0, Math.min(1, dia)) * Math.PI) * 60 + (dia > 1 ? (dia - 1) * 300 : 0),
    inclina: (0.5 - Math.min(1.05, dia)) * 92,
  };
}

export const horaTexto = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;
