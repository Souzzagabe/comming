/** Foto do próprio salão em cubo HDR, tirada uma vez: vira o reflexo de couro, cromado, aço e espelhos. */
import {
  CubeCamera,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  PMREMGenerator,
  WebGLCubeRenderTarget,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { Comuns } from "./sombreador";

export interface Ambiente {
  /** versão filtrada para as peças com material padrão do three (navalha, máquina) */
  pmrem: Texture;
  dispose(): void;
}

export function fotografaAmbiente(renderer: WebGLRenderer, cena: Scene, comuns: Comuns, lado: number): Ambiente {
  const cubo = new WebGLCubeRenderTarget(lado, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  });
  const cam = new CubeCamera(0.05, 30, cubo);
  cam.position.copy(comuns.uEnvPos.value);
  const { x: w, y: h } = comuns.uRes.value;
  comuns.uTela.value = 0;
  comuns.uRes.value.set(lado, lado);
  comuns.uEnv.value = null;
  comuns.uEnvGanho.value = 0;
  cam.update(renderer, cena);
  comuns.uTela.value = 1;
  comuns.uRes.value.set(w, h);
  comuns.uEnv.value = cubo.texture;
  comuns.uEnvGanho.value = 1;
  comuns.uEnvLado.value = lado;
  const gerador = new PMREMGenerator(renderer);
  const alvo = gerador.fromCubemap(cubo.texture);
  gerador.dispose();
  return {
    pmrem: alvo.texture,
    dispose() {
      cubo.dispose();
      alvo.dispose();
    },
  };
}
