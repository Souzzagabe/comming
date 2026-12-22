/** Desenha o papel de açougue com o nome da casa, em pedaços curtos. Tudo em canvas, sem imagem baixada. */
export function* desenharPapel(g: CanvasRenderingContext2D, w: number, h: number, titulo: string, mao: string) {
  let semente = 11;
  const az = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#c08f56";
  g.fillRect(0, 0, w, h);
  // fibras
  for (let i = 0; i < (w * h) / 260; i++) {
    if (i % 250 === 249) yield;
    const x = az() * w;
    const y = az() * h;
    const c = 3 + az() * 13;
    const a = az() * 6.3;
    g.strokeStyle = az() > 0.5 ? "rgb(255 226 178 / 0.16)" : "rgb(78 44 14 / 0.13)";
    g.lineWidth = 0.6 + az() * 0.7;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * c, y + Math.sin(a) * c, x + Math.cos(a + 0.6) * c * 1.5, y + Math.sin(a + 0.6) * c * 1.5);
    g.stroke();
  }
  yield;
  // vincos da dobra
  const vinco = (x0: number, y0: number, x1: number, y1: number, dx: number, dy: number) => {
    const l = g.createLinearGradient(x0 - dx, y0 - dy, x0 + dx, y0 + dy);
    l.addColorStop(0, "rgb(60 32 8 / 0)");
    l.addColorStop(0.48, "rgb(60 32 8 / 0.24)");
    l.addColorStop(0.52, "rgb(255 232 190 / 0.36)");
    l.addColorStop(1, "rgb(255 232 190 / 0)");
    g.fillStyle = l;
    g.fillRect(Math.min(x0, x1) - dx, Math.min(y0, y1) - dy, Math.abs(x1 - x0) + dx * 2, Math.abs(y1 - y0) + dy * 2);
  };
  vinco(0, h * 0.5, w, h * 0.5, 0, 16);
  vinco(w * 0.34, 0, w * 0.34, h, 16, 0);
  vinco(w * 0.67, 0, w * 0.67, h, 16, 0);
  // gordura
  for (const [x, y, r] of [[0.86, 0.24, 0.13], [0.93, 0.36, 0.05], [0.08, 0.86, 0.1]]) {
    const R = r * Math.min(w, h) * 1.3;
    const m = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, R);
    m.addColorStop(0, "rgb(92 52 14 / 0.3)");
    m.addColorStop(0.86, "rgb(92 52 14 / 0.26)");
    m.addColorStop(1, "rgb(92 52 14 / 0)");
    g.fillStyle = m;
    g.fillRect(0, 0, w, h);
  }
  const alto = w < h;
  const preto = "#1b0f08";
  const sangue = "#8d1410";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const cx = w / 2;
  // nome da casa, do tamanho que couber
  let corpo = Math.min(h * (alto ? 0.2 : 0.4), 420);
  g.font = `400 ${corpo}px ${titulo}`;
  const larg = g.measureText("TIÇÃO").width;
  corpo *= Math.min(1, (w * (alto ? 0.9 : 0.8)) / larg);
  g.font = `400 ${corpo}px ${titulo}`;
  const baixo = h < 480;
  const yb = h * (alto ? 0.43 : baixo ? 0.5 : 0.56);
  g.fillStyle = sangue;
  g.fillText("TIÇÃO", cx + corpo * 0.022, yb + corpo * 0.022);
  g.fillStyle = preto;
  g.fillText("TIÇÃO", cx, yb);
  yield;
  // falhas de tinta do carimbo
  g.save();
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 900; i++) {
    g.fillStyle = "rgb(192 143 86 / 0.75)";
    const r = 0.5 + az() ** 3 * 2.2;
    g.fillRect(cx + (az() - 0.5) * w * 0.86, yb - az() * corpo * 0.95, r * 2, r);
  }
  g.restore();
  g.fillStyle = preto;
  const meia = Math.min(w * 0.4, corpo * 1.9);
  g.fillRect(cx - meia, yb + corpo * 0.2, meia * 2, 5);
  g.fillRect(cx - meia, yb + corpo * 0.2 + 9, meia * 2, 2);
  g.font = `400 ${Math.max(20, corpo * 0.115)}px ${titulo}`;
  g.fillText("PARRILLA DE LENHA", cx, yb + corpo * 0.2 + Math.max(42, corpo * 0.2));
  // bilhete à mão
  let m = Math.max(34, Math.min(64, w * 0.09));
  g.font = `400 ${m}px ${mao}`;
  const frases = alto
    ? ["O cardápio está embaixo.", "Passe o dedo e ponha fogo."]
    : [baixo ? "Passe o dedo e ponha fogo no papel." : "O melhor está embaixo. Arraste e ponha fogo no papel."];
  m *= Math.min(1, (w * (baixo ? 0.56 : 0.86)) / Math.max(...frases.map((f) => g.measureText(f).width)));
  g.save();
  g.translate(cx, yb + corpo * 0.2 + Math.max(42, corpo * 0.2) + m * 1.45);
  g.rotate(-0.035);
  g.fillStyle = sangue;
  g.font = `400 ${m}px ${mao}`;
  frases.forEach((f, i) => g.fillText(f, baixo ? w * -0.08 : 0, i * m * 0.95));
  g.restore();
}
