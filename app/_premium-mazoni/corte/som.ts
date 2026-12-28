/** Motor da máquina sintetizado: zumbido de 60 Hz com harmônicos, mais o chiado do dente no cabelo. */
export class SomMotor {
  private ctx: AudioContext | null = null;
  private saida: GainNode | null = null;
  private chiado: GainNode | null = null;
  private filtro: BiquadFilterNode | null = null;
  private oscs: OscillatorNode[] = [];
  private fontes: AudioScheduledSourceNode[] = [];
  ligado = false;

  liga(sim: boolean) {
    this.ligado = sim;
    if (sim && !this.ctx) this.monta();
    if (sim) void this.ctx?.resume();
    if (!sim) this.nivel(0, 0, 0);
  }

  private monta() {
    if (typeof AudioContext === "undefined") return;
    const c = new AudioContext();
    this.ctx = c;
    const saida = c.createGain();
    saida.gain.value = 0;
    const comp = c.createDynamicsCompressor();
    saida.connect(comp).connect(c.destination);
    const filtro = c.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 900;
    filtro.Q.value = 0.8;
    const corpo = c.createBiquadFilter();
    corpo.type = "peaking";
    corpo.frequency.value = 240;
    corpo.gain.value = 7;
    filtro.connect(corpo).connect(saida);
    for (const [f, tipo, g] of [[120, "sawtooth", 0.34], [120.7, "square", 0.14], [240, "triangle", 0.2], [60, "sine", 0.3]] as const) {
      const o = c.createOscillator();
      o.type = tipo;
      o.frequency.value = f;
      const vg = c.createGain();
      vg.gain.value = g;
      o.connect(vg).connect(filtro);
      o.start();
      this.oscs.push(o);
      this.fontes.push(o);
    }
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const r = c.createBufferSource();
    r.buffer = n;
    r.loop = true;
    const agudo = c.createBiquadFilter();
    agudo.type = "bandpass";
    agudo.frequency.value = 3400;
    agudo.Q.value = 0.6;
    const chiado = c.createGain();
    chiado.gain.value = 0;
    r.connect(agudo).connect(chiado).connect(saida);
    r.start();
    this.fontes.push(r);
    this.saida = saida;
    this.filtro = filtro;
    this.chiado = chiado;
  }

  /** motor 0..1, velocidade 0..1, corte 0..1 (quanto cabelo está saindo) */
  nivel(motor: number, velocidade: number, corte: number) {
    if (!this.ctx || !this.saida || !this.filtro || !this.chiado) return;
    const t = this.ctx.currentTime;
    const on = this.ligado ? motor : 0;
    this.saida.gain.setTargetAtTime(on * (0.045 + 0.03 * velocidade), t, 0.06);
    // carga segura o motor: o tom cai um pouco quando corta
    const carga = 1 - 0.05 * corte + 0.025 * velocidade;
    this.oscs.forEach((o, i) => o.frequency.setTargetAtTime([120, 120.7, 240, 60][i] * carga, t, 0.05));
    this.filtro.frequency.setTargetAtTime(700 + 900 * velocidade, t, 0.05);
    this.chiado.gain.setTargetAtTime(on * corte * 0.5, t, 0.03);
  }

  dispose() {
    this.fontes.forEach((o) => o.stop());
    this.fontes = [];
    void this.ctx?.close();
    this.ctx = null;
  }
}
