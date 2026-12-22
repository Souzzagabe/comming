/**
 * Papel que pega fogo.
 * A queima é uma grade pequena calculada aqui (cerca de 170 células no lado maior);
 * o WebGL só desenha: papel, borda queimada, brasa, chama e fagulhas. Parado, não gasta nada.
 */
export type Fogo = {
  acenderTudo: () => void;
  papelNovo: () => void;
  ativo: (sim: boolean) => void;
  destruir: () => void;
};

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform sampler2D uPapel, uGrade;
uniform vec2 uRaz;
uniform float uT;
float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return n(p)*.55 + n(p*2.1+7.)*.3 + n(p*4.3+3.)*.15; }
void main(){
  vec2 q = v*uRaz;
  float r = fbm(q*17.);
  vec2 torto = (vec2(n(q*26.), n(q*26.+40.))-.5)*.012/uRaz;
  vec4 g = texture2D(uGrade, v+torto);
  float b = g.r + (r-.5)*.5*smoothstep(0.,.12,g.r)*(1.-smoothstep(.93,1.,g.r));
  float furo = smoothstep(.56,.6,b);
  float quente = g.b;
  vec3 papel = texture2D(uPapel, v).rgb;
  float tosta = smoothstep(.1,.85,g.a + (r-.5)*.24);
  papel *= mix(vec3(1.), vec3(.5,.27,.12), tosta);
  papel = mix(papel, vec3(.035,.022,.018), smoothstep(.2,.5,b));
  float brasa = smoothstep(.4,.55,b)*(1.-furo)*quente;
  float faisca = .55+.45*n(q*60.+uT*2.);
  papel += (vec3(1.,.28,.03)*brasa*2.2 + vec3(1.,.75,.3)*smoothstep(.5,.57,b)*(1.-furo)*quente)*faisca;
  float a = 1.-furo;
  // chama: a grade de calor subindo, deformada por ruído
  vec2 s = vec2(n(q*9.+vec2(0.,uT*2.6)), n(q*13.+vec2(5.,uT*3.4)))-.5;
  float f = texture2D(uGrade, v + s*vec2(.03,.05)/uRaz).g;
  f *= .62+.75*n(q*vec2(20.,11.)+vec2(0.,uT*4.2));
  f = smoothstep(.1,.95,f);
  vec3 c = mix(vec3(.75,.06,.0), vec3(1.,.36,.02), smoothstep(.05,.42,f));
  c = mix(c, vec3(1.,.8,.26), smoothstep(.36,.72,f));
  c = mix(c, vec3(1.,.97,.8), smoothstep(.74,1.,f));
  float fa = smoothstep(.02,.4,f);
  vec3 cor = papel*a*(1.-fa*.85) + c*fa;
  float luz = quente*.16;
  gl_FragColor = vec4(cor + vec3(1.,.35,.06)*luz, max(a, fa*.92));
}`;
const VERT_P = `attribute vec3 p; uniform float uD; varying float k; void main(){ k=p.z; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.); gl_PointSize=uD*(1.5+4.*p.z); }`;
const FRAG_P = `precision mediump float; varying float k; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.1,d)*min(1.,k*2.); gl_FragColor=vec4(vec3(1.,.35+.5*k,.08+.3*k)*a, a*.4); }`;

export async function criarFogo(
  tela: HTMLCanvasElement,
  op: { calmo: boolean; desenhar: (g: CanvasRenderingContext2D, w: number, h: number) => Iterable<unknown>; aoQueimar: (fracao: number) => void; aoPronto: () => void },
): Promise<Fogo | null> {
  const gl = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const programa = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const sh = gl.createShader(t)!;
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    return p;
  };
  // compila em paralelo quando o aparelho deixa; perguntar antes da hora travaria a página
  const paralelo = gl.getExtension("KHR_parallel_shader_compile");
  const prog = programa(VERT, FRAG);
  const progP = programa(VERT_P, FRAG_P);
  for (const p of [prog, progP]) {
    while (paralelo && !gl.isContextLost() && !gl.getProgramParameter(p, paralelo.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  }
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const bufP = gl.createBuffer();
  const textura = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]])
      gl.texParameteri(gl.TEXTURE_2D, k, val);
    return t;
  };
  const texPapel = textura();
  const texGrade = textura();
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const uRaz = u(prog, "uRaz");
  const uT = u(prog, "uT");
  const uD = u(progP, "uD");
  gl.useProgram(prog);
  gl.uniform1i(u(prog, "uPapel"), 0);
  gl.uniform1i(u(prog, "uGrade"), 1);

  let pedidoW = 0;
  let pedidoH = 0;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let gw = 0;
  let gh = 0;
  let b = new Float32Array(0); // quanto já queimou
  let e = new Float32Array(0); // força do fogo naquela célula
  let f = new Float32Array(0); // chama
  let q = new Float32Array(0); // calor da borda
  let s = new Float32Array(0); // papel tostado em volta
  let px = new Uint8Array(0);
  const fag: { x: number; y: number; vx: number; vy: number; k: number }[] = [];
  let quadro = 0;
  let ligado = true;
  let antes = 0;
  let sobra = 0;
  let calmaria = 99;
  let total = false;
  let fim = false;
  let tocou = false;
  let convite = 0;

  const zerar = () => {
    for (const a of [b, e, f, q, s]) a.fill(0);
    fag.length = 0;
    total = false;
  };
  const medir = async () => {
    const w = tela.clientWidth;
    const h = tela.clientHeight;
    if (!w || !h) return;
    const mudou = Math.abs(w - pedidoW) > 2 || Math.abs(h - pedidoH) > 90;
    if (!mudou) return;
    pedidoW = w;
    pedidoH = h;
    // o papel é desenhado aos poucos, para não travar a página; se a tela mudar no meio, vale o último pedido
    const escala = Math.min(window.devicePixelRatio || 1, w < 760 ? 1.6 : 1.5);
    const folha = document.createElement("canvas");
    folha.width = Math.round(w * escala);
    folha.height = Math.round(h * escala);
    const g = folha.getContext("2d", { willReadFrequently: true })!;
    g.scale(escala, escala);
    for (const _ of op.desenhar(g, w, h)) {
      void _;
      await new Promise((r) => setTimeout(r, 0));
      if (fim || w !== pedidoW || h !== pedidoH) return;
    }
    W = w;
    H = h;
    dpr = escala;
    tela.width = folha.width;
    tela.height = folha.height;
    const c = Math.max(w, h) / 170;
    gw = Math.ceil(w / c);
    gh = Math.ceil(h / c);
    b = new Float32Array(gw * gh);
    e = new Float32Array(gw * gh);
    f = new Float32Array(gw * gh);
    q = new Float32Array(gw * gh);
    s = new Float32Array(gw * gh);
    px = new Uint8Array(gw * gh * 4);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texPapel);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, folha);
    op.aoQueimar(0);
    acordar();
    if (convite) return;
    op.aoPronto();
    // sozinho, um canto do papel começa a queimar para mostrar o que acontece
    convite = window.setTimeout(() => {
      if (!tocou && !op.calmo && ligado) acender(W * 0.93, H * 0.1, 2.5, 0.62);
    }, 1100);
  };

  const acender = (x: number, y: number, raio: number, forca: number) => {
    if (!W) return;
    const cx = (x / W) * gw;
    const cy = (y / H) * gh;
    for (let j = Math.max(0, Math.floor(cy - raio)); j <= Math.min(gh - 1, cy + raio); j++)
      for (let i = Math.max(0, Math.floor(cx - raio)); i <= Math.min(gw - 1, cx + raio); i++) {
        if ((i - cx) ** 2 + (j - cy) ** 2 > raio * raio) continue;
        const k = j * gw + i;
        if (!b[k]) b[k] = 0.001 + Math.random() * 0.12;
        e[k] = Math.max(e[k], forca);
      }
    acordar();
  };

  const passo = () => {
    let vivo = false;
    let queimado = 0;
    for (let j = 0; j < gh; j++)
      for (let i = 0; i < gw; i++) {
        const k = j * gw + i;
        const v = b[k];
        if (v >= 1) queimado++;
        else if (v > 0) {
          vivo = true;
          b[k] = Math.min(1, v + 0.021);
          if (v > 0.28 && e[k] > 0) {
            for (let d = 0; d < 4; d++) {
              const ni = i + (d === 0 ? 1 : d === 1 ? -1 : 0);
              const nj = j + (d === 2 ? 1 : d === 3 ? -1 : 0);
              if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) continue;
              const m = nj * gw + ni;
              if (b[m] || Math.random() > (d === 3 ? 0.13 : 0.075)) continue;
              b[m] = 0.001;
              e[m] = total ? 1 : e[k] - 0.02 - Math.random() * 0.055;
            }
          }
          if (fag.length < 140 && v > 0.4 && Math.random() < 0.004)
            fag.push({ x: i / gw, y: j / gh, vx: (Math.random() - 0.5) * 0.12, vy: -0.12 - Math.random() * 0.34, k: 1 });
        }
        const ativo = v > 0 && v < 1 ? Math.sin(v * Math.PI) : 0;
        q[k] = Math.max(ativo > 0 ? 0.4 + ativo * 0.6 : 0, q[k] < 0.004 ? 0 : q[k] * 0.965);
        // célula fria e sem vizinho aceso: nada a calcular
        const embaixo = j + 1 < gh ? k + gw : k;
        if (!v && !q[k] && !f[k] && !s[k] && !s[k - 1] && !s[k + 1] && !s[k - gw] && !s[embaixo] && !f[embaixo - 1] && !f[embaixo] && !f[embaixo + 1]) continue;
        const viz = (s[k - 1] ?? 0) + (s[k + 1] ?? 0) + (s[k - gw] ?? 0) + (s[k + gw] ?? 0);
        s[k] = Math.max(v, s[k] * 0.999, Math.min(1, viz * 0.225));
        if (s[k] < 0.004) s[k] = 0;
        // chama sobe da linha de baixo, com desvio aleatório
        const abaixo = j + 1 < gh ? f[Math.min(gh * gw - 1, Math.max(0, k + gw + ((Math.random() * 3) | 0) - 1))] : 0;
        const nova = Math.max(ativo * (0.65 + Math.random() * 0.5), abaixo * 0.93 - Math.random() * 0.035);
        f[k] = Math.max(0, f[k] * 0.35 + nova * 0.65);
        if (f[k] < 0.004) f[k] = 0;
        if (f[k] > 0.03 || q[k] > 0.03) vivo = true;
      }
    for (let i = fag.length - 1; i >= 0; i--) {
      const p = fag[i];
      p.x += (p.vx + Math.sin(p.y * 40 + i) * 0.04) / 60;
      p.y += p.vy / 60;
      p.k -= 0.011;
      if (p.k <= 0) fag.splice(i, 1);
    }
    const fr = queimado / (gw * gh);
    if (fr > 0.42 && !total) {
      total = true;
      for (let k = 0; k < b.length; k++) if (b[k] > 0 && b[k] < 1) e[k] = 1;
      // garante que o resto pegue mesmo se o fogo estiver acabando
      for (let i = 0; i < 9; i++) acender(Math.random() * W, H * (0.4 + Math.random() * 0.6), 2, 1);
    }
    calmaria = vivo || fag.length ? 0 : calmaria + 1;
    return fr;
  };

  const pintar = (t: number) => {
    for (let k = 0, m = 0; k < b.length; k++, m += 4) {
      px[m] = b[k] * 255;
      px[m + 1] = Math.min(1, f[k]) * 255;
      px[m + 2] = q[k] * 255;
      px[m + 3] = s[k] * 255;
    }
    gl.viewport(0, 0, tela.width, tela.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texGrade);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const m = Math.min(W, H);
    gl.uniform2f(uRaz, W / m, H / m);
    gl.uniform1f(uT, t % 600);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (fag.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(progP);
      gl.uniform1f(uD, dpr);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(fag.flatMap((p) => [p.x, p.y, p.k])), gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, fag.length);
    }
  };

  const girar = (agora: number) => {
    quadro = 0;
    sobra += Math.min(50, agora - (antes || agora));
    antes = agora;
    let fr = -1;
    while (sobra >= 16) {
      sobra -= 16;
      fr = passo();
    }
    if (fr >= 0) op.aoQueimar(fr);
    pintar(agora / 1000);
    if (calmaria < 20) acordar();
    else antes = 0;
  };
  function acordar() {
    if (calmaria >= 20) calmaria = 0;
    if (W && !quadro && ligado && !document.hidden) quadro = requestAnimationFrame(girar);
  }

  /* arrastar (ou passar o mouse devagar) põe fogo */
  let ux = -1;
  let uy = -1;
  const mover = (ev: PointerEvent) => {
    const r = tela.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const y = ev.clientY - r.top;
    if (ev.pointerType !== "mouse" || ev.buttons & 1) {
      const n = ux < 0 ? 1 : Math.max(1, Math.ceil(Math.hypot(x - ux, y - uy) / 12));
      for (let i = 1; i <= n; i++) acender(ux < 0 ? x : ux + ((x - ux) * i) / n, uy < 0 ? y : uy + ((y - uy) * i) / n, 1.8, 0.55);
    } else if (!op.calmo && ux >= 0 && Math.hypot(x - ux, y - uy) < 60) acender(x, y, 0.8, 0.22);
    ux = x;
    uy = y;
  };
  const descer = (ev: PointerEvent) => {
    tocou = true;
    ux = -1;
    uy = -1;
    if (ev.button === 0) mover(ev);
  };
  const sair = () => {
    ux = -1;
    uy = -1;
  };
  tela.addEventListener("pointermove", mover);
  tela.addEventListener("pointerdown", descer);
  tela.addEventListener("pointerleave", sair);
  document.addEventListener("visibilitychange", acordar);
  const obs = new ResizeObserver(medir);
  obs.observe(tela);
  medir();


  return {
    acenderTudo() {
      total = true;
      for (let i = 0; i < 7; i++) acender(W * ((i + 0.5) / 7), H * (0.97 - (i % 2) * 0.12), 3, 1);
      acender(W * 0.2, H * 0.4, 2, 1);
      acender(W * 0.8, H * 0.5, 2, 1);
    },
    papelNovo() {
      zerar();
      op.aoQueimar(0);
      acordar();
    },
    ativo(sim) {
      ligado = sim;
      antes = 0;
      if (sim) acordar();
    },
    destruir() {
      fim = true;
      ligado = false;
      clearTimeout(convite);
      cancelAnimationFrame(quadro);
      obs.disconnect();
      tela.removeEventListener("pointermove", mover);
      tela.removeEventListener("pointerdown", descer);
      tela.removeEventListener("pointerleave", sair);
      document.removeEventListener("visibilitychange", acordar);
      gl.deleteTexture(texPapel);
      gl.deleteTexture(texGrade);
      gl.deleteBuffer(quad);
      gl.deleteBuffer(bufP);
      gl.deleteProgram(prog);
      gl.deleteProgram(progP);
    },
  };
}
