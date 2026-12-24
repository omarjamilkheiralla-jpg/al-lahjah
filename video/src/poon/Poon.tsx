import * as THREE from "three";
import React, { useMemo, useState, useEffect } from "react";
import { AbsoluteFill, useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BloomEffect, BrightnessContrastEffect, DepthOfFieldEffect, Effect, EffectComposer, EffectPass, HueSaturationEffect, NoiseEffect, BlendFunction, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
class Clean extends Effect { constructor() { super("Clean", "void mainImage(const in vec4 i, const in vec2 uv, out vec4 o){ vec3 c=i.rgb; if(isnan(c.r)||isnan(c.g)||isnan(c.b)||isinf(c.r)||isinf(c.g)||isinf(c.b)) c=vec3(0.); o=vec4(clamp(c,0.,40.),1.); }"); } }
import { RIM, loadProps, loadTex } from "./geo";
import { PROPS, TEX } from "./props";
import { Sea } from "./sea";
import { SHOTS } from "./shots";

export const usePoon = (): [boolean, () => void] => { const hold = React.useRef<number | null>(null); const [ok, set] = useState(false); const { delayRender, continueRender } = useDelayRender(); useEffect(() => { hold.current = delayRender("poon assets + first draw"); Promise.all([loadTex(TEX), loadProps(PROPS)]).then(() => { set(true); }); }, [delayRender]); return [ok, React.useCallback(() => { if (hold.current !== null) { continueRender(hold.current); hold.current = null; } }, [continueRender])]; };

/** one shot = one scene, driven only by time; everything (lights, sea, characters, lens) is set here every frame */
const Stage: React.FC<{ shot: string; t: number; drawn: () => void }> = ({ shot, t, drawn }) => {
  const { gl, scene, camera, size } = useThree(); const cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    const root = new THREE.Group(); const sea = new Sea(); root.add(sea.g); const S = SHOTS[shot](); root.add(S.root);
    const sun = new THREE.DirectionalLight("#fff", 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -4.2; c.right = c.top = 4.2; c.near = 1; c.far = 60; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.018; sun.shadow.radius = 3; const fill = new THREE.DirectionalLight("#fff", 1); const hemi = new THREE.HemisphereLight("#fff", "#000", 1); const fire = new THREE.PointLight("#f80", 0, 0, 2); root.add(sun, sun.target, fill, hemi, fire);
    const soft = /swiftshader/i.test(String(gl.getContext().getParameter((gl.getContext().getExtension('WEBGL_debug_renderer_info') as any)?.UNMASKED_RENDERER_WEBGL ?? 7937))); const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: soft ? 0 : 4 }); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new EffectPass(camera, new Clean())); const dof = new DepthOfFieldEffect(cam, { worldFocusDistance: 5, worldFocusRange: 3, bokehScale: 1, resolutionScale: 0.75 }); composer.addPass(new EffectPass(camera, dof));
    const bloom = new BloomEffect({ intensity: 0.75, luminanceThreshold: 0.95, luminanceSmoothing: 0.35, mipmapBlur: true, radius: 0.78 }); const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }); const hs = new HueSaturationEffect({ saturation: 0.08 }); const bc = new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.13 }); const vg = new VignetteEffect({ offset: 0.28, darkness: 0.48 }); const ns = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false }); ns.blendMode.opacity.value = 0.09; composer.addPass(new EffectPass(camera, bloom, tone)); composer.addPass(new EffectPass(camera, hs, bc, vg, ns));
    return { root, sea, S, sun, fill, hemi, fire, composer, dof };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot, gl, scene, camera]);
  useEffect(() => () => W.composer.dispose(), [W]);
  const draw = () => {
    W.composer.setSize(size.width, size.height, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; const f0 = W.S.tick(t, cam); cam.fov = f0.fov; cam.near = 0.08; cam.far = 6000; cam.position.set(...f0.p); cam.up.set(Math.sin(f0.roll ?? 0), Math.cos(f0.roll ?? 0), 0); cam.lookAt(...f0.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); const f = W.S.tick(t, cam);
    const e = f.env; W.sea.set(e); W.sea.tick(t); const u = W.sea.seaMat.uniforms; u.uRaft.value.set(...(f.raft ?? [0, 0, 0, 0])); u.uBoat.value.set(...(f.boat ?? [0, 0, 0, 0])); if (f.fire) { u.uFire.value.set(...f.fire.p); u.uFireC.value.set(f.fire.c); W.fire.position.set(...f.fire.p); W.fire.color.set(f.fire.c); W.fire.intensity = f.fire.i; }
    const s = new THREE.Vector3(...e.sun).normalize(); const tg = new THREE.Vector3(f.l[0], 0.4, 0); W.sun.position.copy(tg).addScaledVector(s, 25); W.sun.target.position.copy(tg); W.sun.color.set(e.sunCol); W.sun.intensity = e.sunI; W.fill.position.set(...f.fill.d); W.fill.color.set(f.fill.c); W.fill.intensity = f.fill.i; W.hemi.color.set(e.hemiSky); W.hemi.groundColor.set(e.hemiGnd); W.hemi.intensity = e.hemiI; RIM.c.set(e.rim); RIM.k.value = e.rimI; RIM.dir.value.copy(f.fire ? new THREE.Vector3(...f.fire.p).normalize() : s); gl.toneMappingExposure = e.exposure;
    const cm = (W.dof as any).circleOfConfusionMaterial; cm.worldFocusDistance = f.focus; cm.worldFocusRange = f.range; W.dof.bokehScale = f.bokeh; W.composer.render();
  };
  useFrame(() => {}, 1); useEffect(() => { draw(); drawn(); });
  return <primitive object={W.root} />;
};
export const PoonShot: React.FC<{ shot: string; t0?: number }> = ({ shot, t0 = 1 }) => { const f = useCurrentFrame(); const { width, height, fps } = useVideoConfig(); const [ok, drawn] = usePoon(); if (!ok) return <AbsoluteFill style={{ background: "#000" }} />; return <AbsoluteFill style={{ background: "#000" }}><ThreeCanvas width={width} height={height} flat shadows camera={{ fov: 40, position: [0, 2, 6] }} gl={{ antialias: true, preserveDrawingBuffer: true }}><Stage key={shot} shot={shot} t={t0 + f / fps} drawn={drawn} /></ThreeCanvas></AbsoluteFill>; };
