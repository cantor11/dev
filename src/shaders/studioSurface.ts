import * as THREE from 'three';
import emissiveChunk from '@/shaders/studioSurface.emissive.glsl';
import parsChunk from '@/shaders/studioSurface.pars.glsl';
import revealChunk from '@/shaders/studioSurface.reveal.glsl';

/**
 * Shared GLSL material extension for every station surface (week 13).
 *
 * Instead of replacing the glTF PBR materials, `onBeforeCompile` injects small
 * chunks into MeshStandardMaterial so lighting, the baked AO (uv1), normal
 * maps and shadows keep working. The same uniforms drive four effects:
 * construction reveal, hover scan band, LED activity and beacon breathing.
 */

export type StudioEmitter = 'led' | 'beacon' | null;

export const studioUniforms = {
  uStudioTime: { value: 0 },
  uStudioReveal: { value: 0 },
  uStudioAccent: { value: new THREE.Color('#eb8647') },
  uStudioAudio: { value: 0 },
};

/** Frame delta of the ambient clock (0 while ambient motion is paused). */
export const studioClock = { delta: 0 };

const scanUniforms = new Map<string, { value: number }>();

export function getScanUniform(key: string): { value: number } {
  let uniform = scanUniforms.get(key);
  if (!uniform) {
    uniform = { value: 0 };
    scanUniforms.set(key, uniform);
  }
  return uniform;
}

export function resolveEmitter(materialName: string): StudioEmitter {
  if (materialName === 'ledSage' || materialName === 'ledCopper') return 'led';
  if (materialName === 'beaconLens' || materialName === 'copperBeacon') return 'beacon';
  return null;
}

const VERTEX_PARS = 'varying vec3 vStudioWorld;\nvarying float vStudioId;';
const VERTEX_BODY =
  'vStudioWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvStudioId = uv.x;';

type CompiledShader = Parameters<NonNullable<THREE.Material['onBeforeCompile']>>[0];

function injectSharedChunks(shader: CompiledShader, defines = ''): void {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${defines}\n${parsChunk}`)
    .replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>\n${revealChunk}`,
    );
}

export function patchStudioMaterial(material: THREE.Material, scanKey: string): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  if (material.userData.studioScanKey) return;

  const emitter = resolveEmitter(material.name);
  const scan = getScanUniform(scanKey);
  const defines =
    emitter === 'led'
      ? '#define STUDIO_PULSE_LED'
      : emitter === 'beacon'
        ? '#define STUDIO_PULSE_BEACON'
        : '';

  material.userData.studioScanKey = scanKey;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, studioUniforms, { uStudioScan: scan });
    injectSharedChunks(shader, defines);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n${emissiveChunk}`,
    );
  };
  material.customProgramCacheKey = () => `studio-surface-${emitter ?? 'base'}`;
  material.needsUpdate = true;
}

/**
 * Depth material used for shadow maps so geometry that is not built yet does
 * not cast shadows during the reveal.
 */
export const studioDepthMaterial = (() => {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, studioUniforms);
    injectSharedChunks(shader);
  };
  material.customProgramCacheKey = () => 'studio-depth';
  return material;
})();

export function applyStudioSurface(root: THREE.Object3D, scanKey: string): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) patchStudioMaterial(material, scanKey);
    child.customDepthMaterial = studioDepthMaterial;
  });
}
