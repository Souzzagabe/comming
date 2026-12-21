/**
 * Palco 3D da garagem: three.js só é baixado quando a pessoa pede para girar o carro.
 * - Por fora: OrbitControls (arrastar gira, pinça ou Ctrl + roda aproxima; a roda sozinha continua rolando a página).
 * - Por dentro: câmera no olho do motorista; arrastar olha em volta.
 * - Desenha só quando algo muda (ou no giro automático) e para fora da tela ou com a aba escondida.
 * - Modo leve (celular): resolução até 1,5x, sem antisserrilhado em telas densas.
 */
import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  Color,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Spherical,
  Texture,
  Vector3,
  WebGLRenderer,
  type Group,
  type Object3D,
} from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

type V3 = [number, number, number];

export type ModeloPalco = {
  arquivo: string;
  giro: number;
  lataria: string;
  pneu: RegExp;
  forro?: string;
  /** [material, multiplicador da cor, rugosidade e metal opcionais] */
  ajustes?: [string, number, number?, number?][];
  cor: string;
};

export type PontoPalco = { id: string; p: V3; n?: V3; dentro?: boolean; el: HTMLElement };

export type Palco = {
  carregar: (m: ModeloPalco, aoProgresso: (f: number) => void) => Promise<void>;
  pontos: (lista: PontoPalco[]) => void;
  vista: (az: number, el: number, dist?: number) => void;
  focar: (cam: V3, alvo: V3) => void;
  entrar: (olho: V3, olhar: V3) => void;
  sair: () => void;
  olharPara: (p: V3) => void;
  girar: (dAz: number, dEl: number) => void;
  aproximar: (f: number) => void;
  cor: (hex: string) => void;
  autoGiro: (ligado: boolean) => void;
  aoInteragir: (fn: () => void) => void;
  destruir: () => void;
};

const ALVO_FORA = new Vector3(0, 0.62, 0);
const DIST = 7.2;
/* por fora: em telas estreitas abre o ângulo vertical para o carro caber de lado a lado */
const fovFora = (aspecto: number) =>
  aspecto >= 1.6 ? 30 : (2 * Math.atan((Math.tan((15 * Math.PI) / 180) * 1.6) / aspecto) * 180) / Math.PI;

export function criarPalco(caixa: HTMLElement, opcoes: { leve: boolean; reduzir: boolean }): Palco {
  const { leve, reduzir } = opcoes;
  const dpr = Math.min(window.devicePixelRatio || 1, leve ? 1.5 : 1.75);
  const render = new WebGLRenderer({
    antialias: !leve || dpr < 1.5,
    alpha: true,
    powerPreference: leve ? "low-power" : "high-performance",
  });
  render.setPixelRatio(dpr);
  render.toneMapping = ACESFilmicToneMapping;
  render.toneMappingExposure = 0.97;
  render.outputColorSpace = SRGBColorSpace;
  render.setClearColor(0x000000, 0);
  const tela = render.domElement;
  tela.className = "ps-g-tela";
  tela.setAttribute("aria-hidden", "true");
  caixa.prepend(tela);

  const cena = new Scene();
  const pmrem = new PMREMGenerator(render);
  const sala = new RoomEnvironment();
  const ambiente = pmrem.fromScene(sala, 0.04).texture;
  cena.environment = ambiente;
  sala.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as Material).dispose();
    }
  });
  pmrem.dispose();

  const camera = new PerspectiveCamera(30, 1, 0.02, 60);
  camera.position.set(Math.sin(0.6) * DIST, 2.1, Math.cos(0.6) * DIST);

  const controles = new OrbitControls(camera, tela);
  controles.target.copy(ALVO_FORA);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.enablePan = false;
  controles.minDistance = 4.2;
  controles.maxDistance = 12;
  controles.minPolarAngle = 0.15;
  controles.maxPolarAngle = Math.PI / 2 - 0.04;
  controles.rotateSpeed = 0.7;
  controles.autoRotateSpeed = 0.9;
  controles.update();

  /* a roda do mouse sem Ctrl rola a página; com Ctrl (ou pinça no trackpad) aproxima */
  const filtrarRoda = (e: WheelEvent) => {
    if (!e.ctrlKey) e.stopImmediatePropagation();
  };
  caixa.addEventListener("wheel", filtrarRoda, { capture: true });

  /* sombra de contato: um degradê no chão, sem luz de sombra (barato no celular) */
  const sombraTela = document.createElement("canvas");
  sombraTela.width = sombraTela.height = 128;
  const ctx = sombraTela.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.62)");
    g.addColorStop(0.55, "rgba(0,0,0,0.32)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const sombraTex = new CanvasTexture(sombraTela);
  const sombra = new Mesh(
    new PlaneGeometry(2.9, 5.6),
    new MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false }),
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.003;
  cena.add(sombra);

  const cache = new Map<string, Promise<GLTF>>();
  const carregador = new GLTFLoader();
  carregador.setMeshoptDecoder(MeshoptDecoder);

  let atual: Group | null = null;
  let lataria: MeshStandardMaterial[] = [];
  let lista: PontoPalco[] = [];
  let dentro = false;
  let visivel = true;
  let pedido = 0;
  let giroLigado = false;
  let interagiu: (() => void) | null = null;
  let largura = 0;
  let altura = 0;

  /* viagem da câmera: posição e alvo com curva suave */
  type Viagem = { de: Vector3; para: Vector3; alvoDe: Vector3; alvoPara: Vector3; t: number; dur: number };
  let viagem: Viagem | null = null;

  /* olhar em volta (por dentro) */
  const olho = new Vector3();
  let guinada = 0;
  let arfagem = 0;
  let alvoGuinada = 0;
  let alvoArfagem = 0;

  const pedir = () => {
    if (!pedido && visivel) pedido = requestAnimationFrame(quadro);
  };

  const medir = () => {
    const r = caixa.getBoundingClientRect();
    largura = Math.max(1, Math.round(r.width));
    altura = Math.max(1, Math.round(r.height));
    render.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    if (!dentro) camera.fov = fovFora(camera.aspect);
    camera.updateProjectionMatrix();
    pedir();
  };
  const ro = new ResizeObserver(medir);
  ro.observe(caixa);
  medir();

  const io = new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting && !document.hidden;
    if (visivel) pedir();
  });
  io.observe(caixa);
  const aoEsconder = () => {
    visivel = !document.hidden;
    if (visivel) pedir();
  };
  document.addEventListener("visibilitychange", aoEsconder);

  controles.addEventListener("change", pedir);
  controles.addEventListener("start", () => {
    viagem = null;
    if (giroLigado) {
      giroLigado = false;
      controles.autoRotate = false;
    }
    interagiu?.();
  });

  /* arrastar por dentro */
  let arrastando = false;
  let ux = 0;
  let uy = 0;
  const aoApertar = (e: PointerEvent) => {
    if (!dentro) return;
    arrastando = true;
    ux = e.clientX;
    uy = e.clientY;
    tela.setPointerCapture(e.pointerId);
    viagem = null;
    interagiu?.();
  };
  const aoMover = (e: PointerEvent) => {
    if (!dentro || !arrastando) return;
    const k = (camera.fov / altura) * (Math.PI / 180) * 1.1;
    alvoGuinada += (e.clientX - ux) * k;
    alvoArfagem = Math.max(-1.1, Math.min(0.9, alvoArfagem + (e.clientY - uy) * k));
    ux = e.clientX;
    uy = e.clientY;
    pedir();
  };
  const aoSoltar = () => {
    arrastando = false;
  };
  const aoRodar = (e: WheelEvent) => {
    if (!dentro || !e.ctrlKey) return;
    e.preventDefault();
    camera.fov = Math.max(40, Math.min(85, camera.fov + e.deltaY * 0.05));
    camera.updateProjectionMatrix();
    pedir();
  };
  tela.addEventListener("pointerdown", aoApertar);
  tela.addEventListener("pointermove", aoMover);
  tela.addEventListener("pointerup", aoSoltar);
  tela.addEventListener("pointercancel", aoSoltar);
  tela.addEventListener("wheel", aoRodar, { passive: false });

  const tmp = new Vector3();
  const dir = new Vector3();
  const nrm = new Vector3();
  const ate = new Vector3();
  const ultimo = new WeakMap<HTMLElement, string>();
  const facil = (t: number) => 1 - Math.pow(1 - t, 3);
  let antes = performance.now();

  function posicionarPontos() {
    const meia = { x: largura / 2, y: altura / 2 };
    camera.getWorldDirection(dir);
    for (const p of lista) {
      const daVez = Boolean(p.dentro) === dentro;
      let mostra = daVez;
      tmp.set(p.p[0], p.p[1], p.p[2]);
      if (mostra && p.n && !dentro) {
        nrm.set(p.n[0], p.n[1], p.n[2]).normalize();
        mostra = nrm.dot(ate.copy(camera.position).sub(tmp)) > 0.15;
      }
      if (mostra && dentro) mostra = ate.copy(tmp).sub(camera.position).dot(dir) > 0.05;
      tmp.project(camera);
      if (mostra) mostra = Math.abs(tmp.x) < 0.96 && Math.abs(tmp.y) < 0.94;
      /* só mexe no DOM quando muda: mudar atributo à toa recalcula estilo a cada quadro */
      const oculto = mostra ? "0" : "1";
      if (p.el.dataset.oculto !== oculto) p.el.dataset.oculto = oculto;
      if (!mostra) continue;
      const tr = `translate3d(${(tmp.x * meia.x + meia.x).toFixed(1)}px, ${(-tmp.y * meia.y + meia.y).toFixed(1)}px, 0)`;
      if (ultimo.get(p.el) !== tr) {
        ultimo.set(p.el, tr);
        p.el.style.transform = tr;
      }
    }
  }

  function quadro(agora: number) {
    pedido = 0;
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    let continuar = false;

    if (viagem) {
      viagem.t = Math.min(1, viagem.t + dt / viagem.dur);
      const k = facil(viagem.t);
      camera.position.lerpVectors(viagem.de, viagem.para, k);
      controles.target.lerpVectors(viagem.alvoDe, viagem.alvoPara, k);
      if (dentro) camera.lookAt(controles.target);
      if (viagem.t >= 1) {
        viagem = null;
        if (dentro) {
          /* chegou no banco: daqui em diante quem manda é o olhar em volta */
          olho.copy(camera.position);
          const d = controles.target.clone().sub(olho).normalize();
          guinada = alvoGuinada = Math.atan2(d.x, d.z);
          arfagem = alvoArfagem = Math.asin(Math.max(-1, Math.min(1, d.y)));
        }
      }
      continuar = true;
    } else if (dentro) {
      const s = reduzir ? 1 : 1 - Math.pow(0.0008, dt);
      guinada += (alvoGuinada - guinada) * s;
      arfagem += (alvoArfagem - arfagem) * s;
      camera.position.copy(olho);
      tmp.set(Math.sin(guinada) * Math.cos(arfagem), Math.sin(arfagem), Math.cos(guinada) * Math.cos(arfagem)).add(olho);
      camera.lookAt(tmp);
      continuar = Math.abs(alvoGuinada - guinada) > 0.0005 || Math.abs(alvoArfagem - arfagem) > 0.0005;
    }
    if (!dentro && !viagem) continuar = controles.update(dt) || giroLigado;

    render.render(cena, camera);
    posicionarPontos();
    if (continuar) pedir();
  }

  function viajar(para: V3 | Vector3, alvo: V3 | Vector3, dur = 1.1) {
    const p = para instanceof Vector3 ? para.clone() : new Vector3(...para);
    const a = alvo instanceof Vector3 ? alvo.clone() : new Vector3(...alvo);
    if (reduzir) {
      camera.position.copy(p);
      controles.target.copy(a);
      viagem = { de: p, para: p, alvoDe: a, alvoPara: a, t: 1, dur: 0.001 };
    } else {
      viagem = { de: camera.position.clone(), para: p, alvoDe: controles.target.clone(), alvoPara: a, t: 0, dur };
    }
    pedir();
  }

  function liberar(o: Object3D) {
    o.traverse((x) => {
      const m = x as Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof Texture) v.dispose();
        mat.dispose();
      }
    });
  }

  return {
    async carregar(m, aoProgresso) {
      let promessa = cache.get(m.arquivo);
      if (!promessa) {
        promessa = carregador.loadAsync(m.arquivo, (e) => {
          if (e.total) aoProgresso(e.loaded / e.total);
        });
        cache.set(m.arquivo, promessa);
        promessa.catch(() => cache.delete(m.arquivo));
      }
      const gltf = await promessa;
      if (atual) cena.remove(atual);
      const raiz = gltf.scene;
      if (!raiz.userData.pronto) {
        raiz.rotation.y = m.giro;
        raiz.updateMatrixWorld(true);
        let caixaM = new Box3().setFromObject(raiz);
        const tam = caixaM.getSize(new Vector3());
        raiz.scale.multiplyScalar(4.5 / Math.max(tam.x, tam.z));
        raiz.updateMatrixWorld(true);
        caixaM = new Box3().setFromObject(raiz);
        const centro = caixaM.getCenter(new Vector3());
        const pneus = new Box3();
        const feitos = new Set<MeshStandardMaterial>();
        raiz.traverse((o) => {
          const malha = o as Mesh;
          if (!malha.isMesh) return;
          const mat = malha.material as MeshStandardMaterial;
          if (m.pneu.test(mat.name)) pneus.expandByObject(malha);
          if (feitos.has(mat)) return;
          feitos.add(mat);
          if (m.forro && mat.name === m.forro) mat.color.multiplyScalar(0.42);
          const aj = m.ajustes?.find(([nome]) => nome === mat.name);
          if (aj) {
            mat.color.multiplyScalar(aj[1]);
            if (aj[2] !== undefined) mat.roughness = aj[2];
            if (aj[3] !== undefined) mat.metalness = aj[3];
          }
        });
        const chao = pneus.isEmpty() ? caixaM.min.y : pneus.min.y;
        raiz.position.set(-centro.x, -chao, -centro.z);
        raiz.userData.pronto = true;
      }
      lataria = [];
      raiz.traverse((o) => {
        const malha = o as Mesh;
        if (!malha.isMesh) return;
        const mat = malha.material as MeshStandardMaterial;
        if (mat.name === m.lataria && !lataria.includes(mat)) lataria.push(mat);
      });
      for (const mat of lataria) mat.color.set(m.cor);
      atual = raiz;
      cena.add(raiz);
      /* sobe texturas e compila shaders antes do primeiro quadro: o giro não engasga depois */
      if (!raiz.userData.subiu) {
        raiz.traverse((o) => {
          const malha = o as Mesh;
          if (!malha.isMesh) return;
          for (const v of Object.values(malha.material as MeshStandardMaterial)) if (v instanceof Texture) render.initTexture(v);
        });
        raiz.userData.subiu = true;
      }
      await render.compileAsync(cena, camera);
      pedir();
    },
    pontos(l) {
      lista = l;
      pedir();
    },
    vista(az, el, dist = DIST) {
      const s = new Spherical(dist, Math.PI / 2 - el, az);
      viajar(new Vector3().setFromSpherical(s).add(ALVO_FORA), ALVO_FORA);
    },
    focar(cam, alvo) {
      viajar(cam, alvo);
    },
    entrar(o, olhar) {
      if (giroLigado) {
        giroLigado = false;
        controles.autoRotate = false;
      }
      dentro = true;
      controles.enabled = false;
      camera.fov = leve ? 70 : 62;
      camera.near = 0.01;
      camera.updateProjectionMatrix();
      sombra.visible = false;
      viajar(o, olhar, 1.4);
    },
    sair() {
      dentro = false;
      controles.enabled = true;
      camera.fov = fovFora(camera.aspect);
      camera.near = 0.02;
      camera.updateProjectionMatrix();
      sombra.visible = true;
      const s = new Spherical(DIST, 1.3, 0.75);
      viajar(new Vector3().setFromSpherical(s).add(ALVO_FORA), ALVO_FORA, 1.2);
    },
    olharPara(p) {
      if (!dentro) return;
      const d = new Vector3(...p).sub(olho).normalize();
      let g = Math.atan2(d.x, d.z);
      while (g - alvoGuinada > Math.PI) g -= Math.PI * 2;
      while (g - alvoGuinada < -Math.PI) g += Math.PI * 2;
      alvoGuinada = g;
      alvoArfagem = Math.asin(Math.max(-1, Math.min(1, d.y)));
      if (reduzir) {
        guinada = alvoGuinada;
        arfagem = alvoArfagem;
      }
      pedir();
    },
    girar(dAz, dEl) {
      if (dentro) {
        alvoGuinada += dAz;
        alvoArfagem = Math.max(-1.1, Math.min(0.9, alvoArfagem + dEl));
        if (reduzir) {
          guinada = alvoGuinada;
          arfagem = alvoArfagem;
        }
        pedir();
        return;
      }
      viagem = null;
      const off = camera.position.clone().sub(controles.target);
      const s = new Spherical().setFromVector3(off);
      s.theta += dAz;
      s.phi = Math.max(controles.minPolarAngle, Math.min(controles.maxPolarAngle, s.phi - dEl));
      camera.position.copy(controles.target).add(new Vector3().setFromSpherical(s));
      controles.update();
      pedir();
    },
    aproximar(f) {
      if (dentro) {
        camera.fov = Math.max(40, Math.min(85, camera.fov * f));
        camera.updateProjectionMatrix();
        pedir();
        return;
      }
      viagem = null;
      const off = camera.position.clone().sub(controles.target);
      const d = Math.max(controles.minDistance, Math.min(controles.maxDistance, off.length() * f));
      camera.position.copy(controles.target).add(off.setLength(d));
      controles.update();
      pedir();
    },
    cor(hex) {
      const c = new Color(hex);
      for (const mat of lataria) mat.color.copy(c);
      pedir();
    },
    autoGiro(ligado) {
      giroLigado = ligado && !reduzir && !dentro;
      controles.autoRotate = giroLigado;
      pedir();
    },
    aoInteragir(fn) {
      interagiu = fn;
    },
    destruir() {
      cancelAnimationFrame(pedido);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", aoEsconder);
      caixa.removeEventListener("wheel", filtrarRoda, { capture: true });
      tela.removeEventListener("pointerdown", aoApertar);
      tela.removeEventListener("pointermove", aoMover);
      tela.removeEventListener("pointerup", aoSoltar);
      tela.removeEventListener("pointercancel", aoSoltar);
      tela.removeEventListener("wheel", aoRodar);
      controles.dispose();
      for (const p of cache.values()) p.then((g) => liberar(g.scene)).catch(() => {});
      cache.clear();
      sombra.geometry.dispose();
      (sombra.material as Material).dispose();
      sombraTex.dispose();
      ambiente.dispose();
      render.dispose();
      tela.remove();
    },
  };
}
