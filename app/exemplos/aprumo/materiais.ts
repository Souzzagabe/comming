import * as THREE from "three";
import type { Cor, Peca } from "./dados";
import type { Cabecalho } from "./formato";
import { calca, detalhe, estampa, trama } from "./tecido";

type U = Record<string, THREE.IUniform>;

/** Respiração, balanço do corpo e virada da cabeça: função da posição, então pele e roupa andam juntas. */
export const vivos = () =>
  ({
    uResp: { value: 0 },
    uPende: { value: 0 },
    uTorax: { value: 1.25 },
    uCab: { value: new THREE.Vector4(0, 0, 1.45, 1.53) },
    uPivo: { value: new THREE.Vector3(0, 1.5, 0) },
    uGiro: { value: new THREE.Vector2() },
    uLuz: { value: new THREE.Color(1, 1, 1) },
  }) satisfies U;
export type Vivos = ReturnType<typeof vivos>;

const VIDA = /* glsl */ `
uniform float uResp; uniform float uPende; uniform float uTorax; uniform vec4 uCab; uniform vec3 uPivo;
vec3 rotX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void vida(inout vec3 p, inout vec3 n, float cab){
  if(cab>0.){ float w=cab*smoothstep(uCab.z,uCab.w,p.y); vec3 q=p-uPivo; p=uPivo+rotY(rotX(q,uCab.y*w),uCab.x*w); n=rotY(rotX(n,uCab.y*w),uCab.x*w); }
  float r=(p.y-uTorax)/.16; p.z+=uResp*exp(-r*r)*smoothstep(-.06,.08,p.z); p.y+=uResp*.4*smoothstep(uTorax-.25,uTorax+.12,p.y);
  p.x+=uPende*pow(clamp(p.y/1.5,0.,1.3),1.5);
}`;
const FRENTE = /* glsl */ `
{ float dd=length(mvPosition.xyz); vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.-camada/dd),1.); gl_Position.z=q.z/q.w*gl_Position.w; }`;
const FINURA = /* glsl */ `
vec3 empurra(vec3 N, vec2 dh){ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,N), r2=cross(N,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dh.x*r1+dh.y*r2); return normalize(abs(det)*N-g); }`;

export type Tecido = THREE.MeshStandardMaterial & { u: ReturnType<typeof camposTecido> };

const camposTecido = (vivo: Vivos) => ({
  ...vivo,
  uCamada: { value: 0.004 },
  uCorpo: { value: 1 },
  uBarra: { value: 0 },
  /** Manga de baixo recolhida: ombro, cotovelo, punho e se está ligada. */
  uOmbro: { value: new THREE.Vector3() },
  uCotovelo: { value: new THREE.Vector4() },
  uPunho: { value: new THREE.Vector3() },
  uTopo: { value: new THREE.Vector2(1.5, 1) },
  uB1: { value: new THREE.Vector3() },
  uB2: { value: new THREE.Vector3() },
  uOnda: { value: new THREE.Vector4() },
  tDet: { value: null as THREE.Texture | null },
  tFio: { value: null as THREE.Texture | null },
  tEst: { value: null as THREE.Texture | null },
  uArea: { value: new THREE.Vector4(1, 0, 1, 512) },
  uFio: { value: new THREE.Vector4() },
  uEst: { value: new THREE.Vector3(1, 0, 0) },
  uCor: { value: new THREE.Color() },
  uDetalhe: { value: new THREE.Color() },
  uBotao: { value: new THREE.Color() },
  uLinha: { value: new THREE.Color() },
  uT1: { value: new THREE.Color() },
  uT2: { value: new THREE.Color() },
  uT3: { value: new THREE.Color() },
  uTipo: { value: new THREE.Vector2() },
  /** Calça: o molde passa do meio do corpo, então o lado vem da perna e não do molde. */
  uPerna: { value: 0 },
  /** Quanto o avesso das bainhas recua para não furar o lado de fora. */
  uForro: { value: 0 },
});

/** Cores prontas para a placa de vídeo, com os padrões de cada peça. */
export function tintas(p: Peca, c: Cor) {
  const base = new THREE.Color(c.hex);
  const l = base.r * 0.3 + base.g * 0.59 + base.b * 0.11;
  const tom = (k: number) => base.clone().multiplyScalar(k);
  return {
    uCor: base,
    uDetalhe: c.detalhe ? new THREE.Color(c.detalhe) : tom(0.92),
    uBotao: c.botao ? new THREE.Color(c.botao) : tom(0.5),
    uLinha: c.linha ? new THREE.Color(c.linha) : l < 0.06 ? tom(2.2).addScalar(0.02) : tom(0.72),
    uT1: new THREE.Color(c.tintas?.[0] ?? c.hex),
    uT2: new THREE.Color(c.tintas?.[1] ?? c.hex),
    uT3: new THREE.Color(c.tintas?.[2] ?? c.hex),
  };
}

export function tecido(p: Peca, cab: Cabecalho, vivo: Vivos, px: number, leve: boolean): Tecido {
  const u = camposTecido(vivo);
  const fio = trama(p.trama);
  const d = detalhe(cab, p.id, px);
  u.tDet.value = d.mapa;
  u.uArea.value.copy(d.area);
  u.tFio.value = fio.mapa;
  u.uFio.value.set(1 / fio.passo, fio.altura, fio.tom, fio.aspero);
  u.uTipo.value.set(p.lugar === "pes" ? 1 : 0, p.id === "jeans" || p.id === "jaqueta" ? 1 : 0);
  u.uPerna.value = calca(p.id) ? 1 : 0;
  u.uForro.value = p.lugar === "cima" || p.lugar === "baixo" || p.lugar === "inteiro" ? 0.014 : 0;
  u.uEst.value.z = fio.felpa;
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }) as Tecido;
  m.u = u;
  vestirCor(m, p, p.cores[0], leve);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute vec2 aU; attribute vec4 aM; varying vec2 vU; varying vec4 vM; varying float vL; uniform float uCamada,uCorpo,uBarra,uForro; uniform vec4 uCotovelo; uniform vec3 uPunho,uOmbro; uniform vec2 uTopo,uGiro; uniform vec3 uB1,uB2; uniform vec4 uOnda;${VIDA}`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `vU=aU; vL=position.x; vM=vec4(aM.xy,aM.z,aM.w*255.);
{ vec3 q=vec3(abs(position.x),position.yz), a=q-uCotovelo.xyz, e=normalize(uPunho-uCotovelo.xyz), b=q-uOmbro, f=normalize(uCotovelo.xyz-uOmbro); float s=dot(a,e), t=dot(b,f);
  float fora=dot(b-f*t,normalize(vec3(-f.y,f.x,0.)));
  vM.y=uCotovelo.w*max(smoothstep(-.03,.0,s)*step(length(a-e*s),.1), smoothstep(.0,.03,t)*smoothstep(-.075,-.055,fora)*smoothstep(-.01,.012,q.x-uOmbro.x)); }
vec3 transformed=position; vec3 objectNormal=normal;
if(uCorpo>.5) vida(transformed,objectNormal,0.);
{ float t=clamp((uTopo.x-position.y)*uTopo.y,0.,1.2), so=aM.y;
  float g=uGiro.x*so*t; transformed=rotY(transformed,g); objectNormal=rotY(objectNormal,g);
  transformed.xz*=1.+abs(uGiro.y)*so*t*t*.16;
  transformed+=uB1*t+uB2*t*t;
  float o=length(uB2); transformed+=objectNormal*sin(t*9.-uOnda.x*11.+position.x*7.)*o*.10*t*so;
  transformed+=objectNormal*uOnda.y*(.25+so)*(.35+.65*t); transformed.y+=uOnda.z*t*so; }`,
      )
      .replace("#include <begin_vertex>", "")
      .replace("#include <project_vertex>", `#include <project_vertex>\nfloat camada=uCamada+uBarra*(1.-smoothstep(.13,.22,position.y))-uForro*step(2.5,vM.w);${FRENTE}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vU; varying vec4 vM; varying float vL; uniform float uPerna; bool dentro; uniform sampler2D tDet,tFio,tEst; uniform vec4 uArea,uFio; uniform vec3 uEst,uCor,uDetalhe,uBotao,uLinha,uT1,uT2,uT3,uLuz; uniform vec2 uTipo;
vec2 uvD(vec2 u){ float x=abs(u.x); if(uPerna>.5) x=u.x*vL<0.?min(abs(vL),.018):mix(abs(vL),x,smoothstep(.008,.034,x)); return vec2(clamp(x*uArea.x,.001,.997)*.5+(vM.z<.5?.5:0.),(u.y-uArea.y)*uArea.z); }
float relevo(vec2 u,float f){ return (texture2D(tDet,uvD(u)).r-.5)*.0042+texture2D(tFio,u*uFio.x).r*uFio.y*f; }`,
      )
      .replace("#include <clipping_planes_pars_fragment>", `#include <clipping_planes_pars_fragment>\n${FINURA}`)
      .replace(
        "#include <color_fragment>",
        `if(vM.y>.5) discard;
float mK=floor(vM.w+.5); vec4 det=texture2D(tDet,uvD(vU)); float fio=texture2D(tFio,vU*uFio.x).g-.5; float ehBotao=step(1.5,mK)*step(mK,2.5), ehDet=step(.5,mK)*step(mK,1.5);
float elast=uTipo.x*smoothstep(.4,.6,det.b); float solto=max(ehBotao,ehDet*uTipo.x);
vec3 cor=mix(uCor,uDetalhe,max(ehDet,elast));
if(uEst.y>.5&&ehBotao<.5&&ehDet<.5){ vec3 e=texture2D(tEst,vU*uEst.x).rgb; cor=mix(cor,uT1,e.r); cor=mix(cor,uT2,e.g); cor=mix(cor,uT3,e.b); }
cor*=1.+fio*2.*uFio.z*(1.-solto);
float alt=det.r-.5; cor=mix(cor,cor*1.28+.035,uTipo.y*smoothstep(.02,.10,alt)*(1.-solto)); cor*=mix(1.,mix(.62,1.,smoothstep(-.28,-.02,alt)),1.-solto);
float lin=max(det.g,uTipo.x>.5?0.:det.b*step(0.,vU.x)); cor=mix(cor,uLinha,clamp(lin*1.1,0.,.92)*(1.-solto)*step(mK,2.5));
cor=mix(cor,uBotao,ehBotao); dentro=!gl_FrontFacing&&dot(vNormal,vViewPosition)<.12*length(vViewPosition); if(dentro) cor*=.55; if(mK>2.5) cor*=.72;
diffuseColor.rgb=cor*mix(.62,1.,vM.x);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `if(!gl_FrontFacing&&!dentro) normal=-normal;
{ vec2 dx=dFdx(vU),dy=dFdy(vU); float perto=1.-smoothstep(.0012,.0035,max(length(dx),length(dy))); float f=(1.-solto)*perto; float h=relevo(vU,f); vec2 dh=vec2(relevo(vU+dx,f)-h,relevo(vU+dy,f)-h)*(1.-ehBotao); normal=empurra(normal,dh); }`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(uFio.w,.32,ehBotao); roughnessFactor=mix(roughnessFactor,.7,ehDet*uTipo.x);")
      .replace(
        "#include <aomap_fragment>",
        `reflectedLight.indirectDiffuse*=mix(.45,1.,vM.x); reflectedLight.indirectSpecular*=vM.x;
{ float borda=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.2); reflectedLight.indirectDiffuse+=(cor*.8+.05)*uLuz*borda*uEst.z*(1.-solto)*vM.x; }`,
      );
  };
  m.customProgramCacheKey = () => "ap-tecido";
  return m;
}

export function vestirCor(m: Tecido, p: Peca, c: Cor, leve: boolean) {
  const t = tintas(p, c);
  for (const k of Object.keys(t) as (keyof typeof t)[]) m.u[k].value.copy(t[k]);
  prepararEstampa(m, c, leve);
}
export function prepararEstampa(m: Tecido, c: Cor, leve: boolean) {
  const e = c.estampa ? estampa(c.estampa, leve) : null;
  m.u.uEst.value.y = e ? 1 : 0;
  if (e) {
    m.u.tEst.value = e.mapa;
    m.u.uEst.value.x = 1 / e.passo;
  } else if (!m.u.tEst.value) m.u.tEst.value = m.u.tFio.value;
}

/** Pele: cor por ponto, brilho macio e um pouco de luz atravessando. */
export function pele(vivo: Vivos, base = false) {
  const u = { ...vivo, uNua: { value: 0 }, uPele: { value: new THREE.Color() }, uMalha: { value: new THREE.Color("#cbbfae") }, uCorte: { value: 0.95 }, uPeito: { value: 9 } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.56 }) as THREE.MeshStandardMaterial & { u: typeof u };
  m.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 aC; attribute vec2 aP; varying vec4 vC; varying vec3 vP; uniform float uNua,uPeito;${VIDA}`)
      .replace("#include <beginnormal_vertex>", "vC=aC; vP=position; vec3 transformed=position; vec3 objectNormal=normal; vida(transformed,objectNormal,aP.y);" + (base ? " transformed-=objectNormal*uNua*.014*(1.-smoothstep(-.06,-.01,position.y-uPeito));" : ""))
      .replace("#include <begin_vertex>", "")
      .replace("#include <project_vertex>", `#include <project_vertex>\nfloat camada=${base ? "-uNua*.022" : "aP.x*.022"};${FRENTE}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec4 vC; varying vec3 vP; uniform vec3 uLuz,uPele,uMalha; uniform float uNua,uCorte;
float acaso(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ruido(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(acaso(i),acaso(i+vec3(1,0,0)),f.x),mix(acaso(i+vec3(0,1,0)),acaso(i+vec3(1,1,0)),f.x),f.y),mix(mix(acaso(i+vec3(0,0,1)),acaso(i+vec3(1,0,1)),f.x),mix(acaso(i+vec3(0,1,1)),acaso(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
      )
      .replace(
        "#include <color_fragment>",
        base
          ? "float nua=uNua*step(uCorte,vP.y); diffuseColor.rgb=mix(uMalha,uPele,nua)*mix(.6,1.,vC.a);"
          : "float nua=1.; float man=ruido(vP*46.)*.6+ruido(vP*13.)*.4; diffuseColor.rgb=vC.rgb*vC.rgb*(.95+.10*man)*mix(.62,1.,vC.a);",
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.92,roughness,nua);")
      .replace(
        "#include <aomap_fragment>",
        `reflectedLight.indirectDiffuse*=mix(vec3(.5,.42,.38),vec3(1.),vC.a); reflectedLight.indirectSpecular*=vC.a*vC.a;
{ float b=1.-saturate(dot(normal,normalize(vViewPosition))); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.5,.36)*uLuz*(.05+.30*pow(b,2.6))*nua*vC.a; }`,
      );
  };
  m.customProgramCacheKey = () => (base ? "ap-base" : "ap-pele");
  return m;
}
