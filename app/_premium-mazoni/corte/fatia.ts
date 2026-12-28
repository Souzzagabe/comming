/**
 * Trabalho pesado em fatias. Quem trabalha é um gerador: cada `yield` é um ponto onde dá para parar.
 * `yield "quadro"` separa os envios grandes para a placa (um por quadro); `yield promessa` espera por ela.
 */
export type Passos<T> = Generator<void | "quadro" | Promise<unknown>, T, void>;

export interface Folego {
  /** contrato do palco: solta quando a página está quieta ou a seção está perto */
  folga?(): Promise<void>;
  /** falso = pare e jogue fora */
  vivo(): boolean;
}

/** ms seguidos por fatia; com a sobra do último passo, fica abaixo de 6 */
const FATIA = 4.5;

/** devolve a vez ao navegador e continua logo em seguida */
function cede(): Promise<void> {
  const agenda = (globalThis as { scheduler?: { yield?(): Promise<void> } }).scheduler;
  if (agenda?.yield) return agenda.yield();
  return new Promise((ok) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = () => {
      canal.port1.close();
      ok();
    };
    canal.port2.postMessage(0);
  });
}

/** espera um quadro ir para a tela (com a aba escondida não há quadro: segue por tempo) */
function quadro(): Promise<void> {
  return new Promise((ok) => {
    const reserva = setTimeout(ok, 120);
    requestAnimationFrame(() => {
      clearTimeout(reserva);
      setTimeout(ok, 0);
    });
  });
}

/** Roda em fatias. Devolve null se `vivo()` virou falso no meio (o `finally` do gerador limpa o que ele abriu). */
export async function emFatias<T>(g: Passos<T>, { folga, vivo }: Folego): Promise<T | null> {
  let ultimo = performance.now();
  for (;;) {
    const fim = performance.now() + FATIA;
    let p = g.next();
    while (!p.done && p.value === undefined && performance.now() < fim) p = g.next();
    if (p.done) return p.value;
    if (p.value instanceof Promise) await p.value;
    if (folga) await folga();
    else if (p.value === "quadro" || performance.now() - ultimo > 12) {
      await quadro();
      ultimo = performance.now();
    } else await cede();
    if (!vivo()) {
      g.return(null as never);
      return null;
    }
  }
}

/** Roda tudo de uma vez, para quem não pode esperar. */
export function agora<T>(g: Passos<T>): T {
  for (;;) {
    const p = g.next();
    if (p.done) return p.value;
  }
}
