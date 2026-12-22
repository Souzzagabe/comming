/**
 * Lata de spray em canvas 2D: névoa, respingos e tinta que escorre quando a mão para.
 * Só desenha enquanto há traço ou escorrido em andamento.
 */
export type Spray = {
  inicio: (x: number, y: number) => void;
  mover: (x: number, y: number) => void;
  fim: () => void;
  cor: (hex: string) => void;
  limpar: () => void;
  medir: (w: number, h: number) => void;
  destruir: () => void;
};

type Gota = { x: number; y: number; ate: number; r: number; v: number; cor: string };

export function criarSpray(canvas: HTMLCanvasElement, raio: () => number): Spray {
  const g = canvas.getContext("2d")!;
  let escala = 1;
  let cor = "#ff4f2e";
  let ponta: HTMLCanvasElement | null = null;
  let pontaChave = "";
  let ultimo: { x: number; y: number } | null = null;
  let alvo: { x: number; y: number } | null = null;
  let parado = 0;
  let gotas: Gota[] = [];
  let quadro = 0;

  /** Carimbo da névoa, refeito só quando muda a cor ou o tamanho. */
  function carimbo(r: number) {
    const chave = `${cor}${r}`;
    if (ponta && pontaChave === chave) return ponta;
    const c = document.createElement("canvas");
    c.width = c.height = Math.ceil(r * 2);
    const q = c.getContext("2d")!;
    const gr = q.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, `${cor}ff`);
    gr.addColorStop(0.45, `${cor}cc`);
    gr.addColorStop(0.75, `${cor}3a`);
    gr.addColorStop(1, `${cor}00`);
    q.fillStyle = gr;
    q.fillRect(0, 0, c.width, c.height);
    ponta = c;
    pontaChave = chave;
    return c;
  }

  function jato(x: number, y: number) {
    const r = raio();
    g.globalAlpha = 0.5;
    g.drawImage(carimbo(r), x - r, y - r);
    g.fillStyle = cor;
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = r * (0.6 + Math.random() ** 2 * 1.5);
      g.globalAlpha = 0.3 + Math.random() * 0.6;
      g.beginPath();
      g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.5 + Math.random() * r * 0.055, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function tracar(de: { x: number; y: number }, para: { x: number; y: number }) {
    const d = Math.hypot(para.x - de.x, para.y - de.y);
    const passos = Math.max(1, Math.ceil(d / (raio() * 0.28)));
    for (let i = 1; i <= passos; i++) {
      const f = i / passos;
      jato(de.x + (para.x - de.x) * f, de.y + (para.y - de.y) * f);
    }
    if (Math.random() < d / 420) escorrer(para.x, para.y);
  }

  function escorrer(x: number, y: number) {
    if (gotas.length > 40) return;
    const r = raio();
    gotas.push({
      x: x + (Math.random() - 0.5) * r,
      y: y + r * 0.3,
      ate: y + r * (1.2 + Math.random() * 3.6),
      r: r * (0.05 + Math.random() * 0.06),
      v: 1.2 + Math.random() * 1.6,
      cor,
    });
  }

  function loop() {
    quadro = 0;
    if (alvo && ultimo) {
      if (alvo.x === ultimo.x && alvo.y === ultimo.y) {
        parado++;
        if (parado % 3 === 0) jato(alvo.x, alvo.y);
        if (parado % 14 === 0) escorrer(alvo.x, alvo.y);
      } else {
        parado = 0;
        tracar(ultimo, alvo);
        ultimo = alvo;
      }
    }
    gotas = gotas.filter((p) => {
      g.fillStyle = p.cor;
      g.globalAlpha = 0.92;
      g.fillRect(p.x - p.r, p.y, p.r * 2, p.v + 1);
      p.y += p.v;
      p.v *= 0.988;
      if (p.y < p.ate && p.v > 0.25) return true;
      g.beginPath();
      g.arc(p.x, p.y, p.r * 1.5, 0, 7);
      g.fill();
      return false;
    });
    g.globalAlpha = 1;
    if (alvo || gotas.length) pedir();
  }
  const pedir = () => {
    if (!quadro) quadro = requestAnimationFrame(loop);
  };

  return {
    inicio(x, y) {
      ultimo = alvo = { x, y };
      parado = 0;
      jato(x, y);
      pedir();
    },
    mover(x, y) {
      if (alvo) alvo = { x, y };
    },
    fim() {
      if (alvo && ultimo && alvo !== ultimo) tracar(ultimo, alvo);
      alvo = ultimo = null;
    },
    cor(hex) {
      cor = hex;
    },
    limpar() {
      gotas = [];
      g.clearRect(0, 0, canvas.width / escala, canvas.height / escala);
    },
    medir(w, h) {
      // Uma parede inteira num canvas só: limita a área para não estourar a memória do celular.
      const nova = Math.min(1.25, window.devicePixelRatio || 1, Math.sqrt(9_000_000 / (w * h)), 8000 / w);
      let copia: HTMLCanvasElement | null = null;
      if (canvas.width > 1 && canvas.height > 1) {
        copia = document.createElement("canvas");
        copia.width = canvas.width;
        copia.height = canvas.height;
        copia.getContext("2d")!.drawImage(canvas, 0, 0);
      }
      escala = nova;
      canvas.width = Math.round(w * escala);
      canvas.height = Math.round(h * escala);
      if (copia) g.drawImage(copia, 0, 0, canvas.width, canvas.height);
      g.setTransform(escala, 0, 0, escala, 0, 0);
    },
    destruir() {
      cancelAnimationFrame(quadro);
      gotas = [];
      alvo = null;
    },
  };
}
