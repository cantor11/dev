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

/**
 * Station choreography in model space (week 13 GLSL, no extra draw calls):
 * - STUDIO_CHOREO_RACK: the six Uplanner blades slide out in a cascade while
 *   the rack is hovered (vents, handles and LEDs travel with each blade).
 * - STUDIO_CHOREO_PLATES: the six year plates of the Skills totem turn slowly
 *   in alternate directions and line up again on hover.
 * Both read uStudioScan (damped hover, 0 when ambient motion is paused).
 */
const CHOREO_VERTEX_PARS = `
#if defined(STUDIO_CHOREO_RACK) || defined(STUDIO_CHOREO_PLATES)
uniform float uStudioTime;
uniform float uStudioScan;
#endif
#ifdef STUDIO_CHOREO_PLATES
float studioPlateAngle(vec3 p) {
  for (int r = 0; r < 6; r++) {
    float y = 0.52 + float(r) * 0.29;
    float radius = 0.44 - float(r) * 0.024 + 0.02;
    float d = length(vec2(p.x, p.z + 0.05));
    if (abs(p.y - y) < 0.045 && d < radius) {
      float dir = mod(float(r), 2.0) < 0.5 ? 1.0 : -1.0;
      float a = mod(uStudioTime * (0.16 + 0.035 * float(r)) * dir, 6.2831853);
      if (a > 3.1415926) a -= 6.2831853;
      return mix(a, 0.0, uStudioScan);
    }
  }
  return 0.0;
}
vec3 studioTurnY(vec3 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}
#endif
`;

const CHOREO_NORMAL = `
#ifdef STUDIO_CHOREO_PLATES
float studioPlateTurn = studioPlateAngle(position);
objectNormal = studioTurnY(objectNormal, studioPlateTurn);
#endif
`;

const CHOREO_VERTEX = `
#ifdef STUDIO_CHOREO_RACK
if (abs(transformed.x) < 0.5 && transformed.z > 0.33) {
  float slot = clamp(floor((transformed.y - 0.365) / 0.31), 0.0, 5.0);
  float bladeY = 0.52 + slot * 0.31;
  if (abs(transformed.y - bladeY) < 0.105) {
    float wave = 0.55 + 0.45 * sin(uStudioTime * 2.2 - slot * 0.8);
    transformed.z += uStudioScan * 0.05 * wave;
  }
}
#endif
#ifdef STUDIO_CHOREO_PLATES
if (studioPlateTurn != 0.0) {
  transformed = studioTurnY(transformed - vec3(0.0, 0.0, -0.05), studioPlateTurn) + vec3(0.0, 0.0, -0.05);
}
#endif
`;

function choreographyFor(scanKey: string, materialName: string): string {
  if (scanKey.includes('uplanner-datacenter')) return '#define STUDIO_CHOREO_RACK';
  if (scanKey.includes('skills-hub')) return '#define STUDIO_CHOREO_PLATES';
  if (materialName === 'contact-cv-screen') return '#define STUDIO_CV_SHEEN';
  return '';
}

function injectSharedChunks(shader: CompiledShader, defines = ''): void {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${defines}\n${VERTEX_PARS}\n${CHOREO_VERTEX_PARS}`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${CHOREO_NORMAL}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${CHOREO_VERTEX}\n${VERTEX_BODY}`);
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
  const choreography = choreographyFor(scanKey, material.name);
  const defines = [
    emitter === 'led' ? '#define STUDIO_PULSE_LED' : emitter === 'beacon' ? '#define STUDIO_PULSE_BEACON' : '',
    choreography,
  ].join('\n');

  material.userData.studioScanKey = scanKey;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, studioUniforms, { uStudioScan: scan });
    injectSharedChunks(shader, defines);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n${emissiveChunk}`,
    );
  };
  const choreoTag = choreography ? `-${choreography.replace('#define STUDIO_', '').toLowerCase()}` : '';
  material.customProgramCacheKey = () => `studio-surface-${emitter ?? 'base'}${choreoTag}`;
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
