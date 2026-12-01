import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { studioUniforms } from '@/shaders/studioSurface';

const TOWER_COUNT = 64;
const CENTER: [number, number] = [0, -5];

interface TowerSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  yaw: number;
}

/** Deterministic ring of towers (seeded LCG so the skyline never reshuffles). */
function buildSkyline(count = TOWER_COUNT, seed = 7): TowerSpec[] {
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const towers: TowerSpec[] = [];
  let slot = 0;
  // Walk the ring and leave random gaps so the horizon breathes between blocks
  while (towers.length < count) {
    const angle = (slot / (count * 1.25)) * Math.PI * 2 + (random() - 0.5) * 0.05;
    slot += 1;
    if (random() < 0.2) continue;
    const radius = 72 + random() * 22;
    const tall = random() < 0.15;
    towers.push({
      x: CENTER[0] + Math.cos(angle) * radius,
      z: CENTER[1] + Math.sin(angle) * radius,
      width: 4 + random() * 4,
      depth: 4 + random() * 4,
      height: tall ? 11 + random() * 5 : 3.5 + random() * 5.5,
      // Face the campus so window grids read straight on
      yaw: -angle + Math.PI / 2,
    });
  }
  return towers;
}

const VERTEX_PARS = /* glsl */ `
varying vec3 vTowerLocal;
varying vec3 vTowerNormal;
varying vec3 vTowerSize;
varying float vTowerSeed;
`;

const VERTEX_BODY = /* glsl */ `
vTowerLocal = position;
vTowerNormal = normal;
#ifdef USE_INSTANCING
  vTowerSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vTowerSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
#else
  vTowerSize = vec3(1.0);
  vTowerSeed = 0.0;
#endif
`;

const FRAGMENT_PARS = /* glsl */ `
uniform float uStudioTime;
uniform vec3 uWindowColor;
uniform vec3 uGlassColor;
uniform float uWindowStrength;
uniform float uWindowMotion;
varying vec3 vTowerLocal;
varying vec3 vTowerNormal;
varying vec3 vTowerSize;
varying float vTowerSeed;

float towerHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
`;

// Window grid on the side faces, rooftop beacon on the tallest towers.
const FRAGMENT_BODY = /* glsl */ `
float towerSide = 1.0 - step(0.5, abs(vTowerNormal.y));
vec2 facade = abs(vTowerNormal.x) > 0.5
  ? vec2(vTowerLocal.z * vTowerSize.z, vTowerLocal.y * vTowerSize.y)
  : vec2(vTowerLocal.x * vTowerSize.x, vTowerLocal.y * vTowerSize.y);
vec2 cell = facade / vec2(1.0, 1.25);
vec2 cellId = floor(cell);
vec2 cellUv = fract(cell);
float pane = step(0.2, cellUv.x) * step(cellUv.x, 0.8) * step(0.28, cellUv.y) * step(cellUv.y, 0.78);
// Ground floor and parapet stay blank; far windows fade before they alias
float floors = step(1.0, cellId.y) * step(cellId.y, floor(vTowerSize.y / 1.25) - 1.0);
float aliasFade = 1.0 - smoothstep(0.35, 0.8, max(fwidth(cell.x), fwidth(cell.y)));
pane *= towerSide * floors * aliasFade;

float faceKey = dot(vTowerNormal, vec3(1.0, 2.0, 3.0));
float shift = floor(uStudioTime * 0.22 * uWindowMotion + towerHash(cellId + faceKey) * 7.0);
float lit = step(0.84, towerHash(cellId * 1.37 + vec2(vTowerSeed * 91.0 + faceKey, shift)));

diffuseColor.rgb = mix(diffuseColor.rgb, uGlassColor, pane * 0.5);
float beacon = step(12.5, vTowerSize.y) * step(0.5, vTowerNormal.y)
  * (1.0 - smoothstep(0.08, 0.16, length(vTowerLocal.xz)))
  * (0.35 + 0.65 * step(0.82, fract(uStudioTime * 0.5 + vTowerSeed)));
vec3 towerGlow = uWindowColor * (pane * lit * uWindowStrength + beacon * 1.6);
`;

interface ServerSkylineProps {
  isDark: boolean;
  /** Animated windows (off on the performance preset). */
  animated: boolean;
}

/**
 * Data-centre skyline ringing the horizon: 64 instanced boxes in one draw
 * call. Windows are procedural (per-instance hash), so no textures are used.
 */
export function ServerSkyline({ isDark, animated }: ServerSkylineProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const towers = useMemo(() => buildSkyline(), []);

  const geometry = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    return box;
  }, []);

  const windowUniforms = useMemo(
    () => ({
      uWindowColor: { value: new THREE.Color('#eb8647') },
      uGlassColor: { value: new THREE.Color('#0c0b0a') },
      uWindowStrength: { value: 0.75 },
      uWindowMotion: { value: 1 },
    }),
    [],
  );

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.12 });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, windowUniforms, { uStudioTime: studioUniforms.uStudioTime });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
        .replace('#include <map_fragment>', `#include <map_fragment>\n${FRAGMENT_BODY}`)
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += towerGlow;',
        );
    };
    mat.customProgramCacheKey = () => 'server-skyline';
    return mat;
  }, [windowUniforms]);

  useEffect(() => {
    material.color.set(isDark ? '#1b1917' : '#d9d1c2');
    windowUniforms.uGlassColor.value.set(isDark ? '#0c0b0a' : '#a79f91');
    windowUniforms.uWindowColor.value.set(isDark ? '#eb8647' : '#b84a14');
    windowUniforms.uWindowStrength.value = isDark ? 0.75 : 0.3;
  }, [isDark, material, windowUniforms]);

  useEffect(() => {
    windowUniforms.uWindowMotion.value = animated ? 1 : 0;
  }, [animated, windowUniforms]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    towers.forEach((tower, i) => {
      dummy.position.set(tower.x, 0, tower.z);
      dummy.rotation.set(0, tower.yaw, 0);
      dummy.scale.set(tower.width, tower.height, tower.depth);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
  }, [towers]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, towers.length]}
      name="backdrop-skyline"
    />
  );
}
