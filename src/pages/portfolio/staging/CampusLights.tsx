import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { STATIONS } from '@/data/portfolioData';
import { studioUniforms } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const LAMP_SPACING = 2.8;
const LAMP_SIDE = 0.62;
const PLAZA_LEDS = 30;

interface Light {
  x: number;
  z: number;
  /** 0 path lamp, 1 plaza LED */
  kind: 0 | 1;
  /** Station index (path to that station, or its plaza). */
  group: number;
  /** 0..1 along the path, or around the plaza ring. */
  along: number;
}

function plazaOf(index: number): { x: number; z: number; r: number } {
  const station = STATIONS[index];
  const isExperience = station.id === 'experiencia';
  return { x: isExperience ? 14.2 : station.position[0], z: station.position[2], r: isExperience ? 4.4 : 3.25 };
}

/** Lamps on both sides of every walkway (hub to station) and LEDs around every plaza. */
function buildCampusLights(): { lamps: Light[]; leds: Light[] } {
  const hub = plazaOf(0);
  const lamps: Light[] = [];
  for (let s = 1; s < STATIONS.length; s++) {
    const end = plazaOf(s);
    const dx = end.x - hub.x;
    const dz = end.z - hub.z;
    const length = Math.hypot(dx, dz);
    const ux = dx / length;
    const uz = dz / length;
    const from = hub.r + 0.9;
    const to = length - end.r - 0.9;
    const count = Math.max(1, Math.floor((to - from) / LAMP_SPACING) + 1);
    for (let i = 0; i < count; i++) {
      const d = count === 1 ? (from + to) / 2 : from + ((to - from) * i) / (count - 1);
      for (const side of [-1, 1]) {
        lamps.push({
          x: hub.x + ux * d - uz * LAMP_SIDE * side,
          z: hub.z + uz * d + ux * LAMP_SIDE * side,
          kind: 0,
          group: s,
          along: d / length,
        });
      }
    }
  }
  const leds: Light[] = [];
  STATIONS.forEach((_, s) => {
    const plaza = plazaOf(s);
    const count = s === 1 ? PLAZA_LEDS + 10 : PLAZA_LEDS;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      leds.push({ x: plaza.x + Math.cos(a) * (plaza.r + 0.34), z: plaza.z + Math.sin(a) * (plaza.r + 0.34), kind: 1, group: s, along: i / count });
    }
  });
  return { lamps, leds };
}

const VERT = /* glsl */ `
attribute vec3 aInfo;
varying float vGlow;
varying vec2 vUv;
uniform float uStudioTime;
uniform float uActive;
uniform float uMotion;
void main() {
  vUv = uv;
  float kind = aInfo.x;
  float group = aInfo.y;
  float along = aInfo.z;
  float isCurrent = 1.0 - step(0.5, abs(group - uActive));
  float pulse;
  if (kind < 0.5) {
    // Guide lights: a soft pulse walks from the hub towards each station
    float p = fract(uStudioTime * 0.16 * uMotion - along);
    pulse = smoothstep(0.0, 0.1, p) * (1.0 - smoothstep(0.1, 0.45, p));
  } else {
    // Plaza ring: a slow chase around the module
    float p = fract(uStudioTime * 0.05 * uMotion - along);
    pulse = smoothstep(0.0, 0.06, p) * (1.0 - smoothstep(0.06, 0.3, p));
  }
  vGlow = mix(0.32, 0.62, isCurrent) + pulse * mix(0.35, 0.75, isCurrent);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`;

const CAP_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uStrength;
varying float vGlow;
void main() {
  gl_FragColor = vec4(uColor * vGlow * uStrength * 1.6, 1.0);
  #include <colorspace_fragment>
}
`;

const POOL_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uStrength;
uniform float uPoolAlpha;
varying float vGlow;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float falloff = pow(max(0.0, 1.0 - d), 2.2);
  float alpha = falloff * vGlow * uPoolAlpha;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uColor * uStrength, alpha);
  #include <colorspace_fragment>
}
`;

function infoAttribute(list: Light[]): THREE.InstancedBufferAttribute {
  const data = new Float32Array(list.length * 3);
  list.forEach((light, i) => data.set([light.kind, light.group, light.along], i * 3));
  return new THREE.InstancedBufferAttribute(data, 3);
}

/**
 * Campus lighting details (balanced and ultra only): recessed ground lights
 * with light pools along the walkways and LED rings around every plaza. The animation is
 * all in the shader (no per-frame CPU work): guide pulses walk out from the
 * hub, and the path and plaza of the station in view glow brighter. Three
 * draw calls; no real lights, so the scene lighting cost does not change.
 */
export function CampusLights() {
  const isDark = usePortfolioStore((s) => s.theme === 'dark');
  const currentSection = usePortfolioStore((s) => s.currentSection);
  const ambientMotion = usePortfolioStore((s) => s.ambientMotion);
  const capsRef = useRef<THREE.InstancedMesh>(null);
  const poolsRef = useRef<THREE.InstancedMesh>(null);
  const ledsRef = useRef<THREE.InstancedMesh>(null);
  const { lamps, leds } = useMemo(buildCampusLights, []);

  const geo = useMemo(() => {
    // Recessed ground lights, flush with the walkway (no posts in the way)
    const cap = new THREE.CylinderGeometry(0.075, 0.085, 0.022, 14);
    cap.translate(0, 0.012, 0);
    cap.setAttribute('aInfo', infoAttribute(lamps));
    const pool = new THREE.PlaneGeometry(1.5, 1.5);
    pool.rotateX(-Math.PI / 2);
    pool.translate(0, 0.016, 0);
    pool.setAttribute('aInfo', infoAttribute(lamps));
    const led = new THREE.BoxGeometry(0.07, 0.02, 0.07);
    led.translate(0, 0.02, 0);
    led.setAttribute('aInfo', infoAttribute(leds));
    return { cap, pool, led };
  }, [lamps, leds]);

  const uniforms = useMemo(
    () => ({
      uStudioTime: studioUniforms.uStudioTime,
      uActive: { value: 0 },
      uMotion: { value: 1 },
      uColor: { value: new THREE.Color('#eb8647') },
      uStrength: { value: 1 },
      uPoolAlpha: { value: 0.5 },
    }),
    [],
  );

  useEffect(() => {
    uniforms.uActive.value = Math.max(0, STATIONS.findIndex((s) => s.id === currentSection));
  }, [currentSection, uniforms]);

  useEffect(() => {
    uniforms.uMotion.value = ambientMotion ? 1 : 0;
  }, [ambientMotion, uniforms]);

  useEffect(() => {
    uniforms.uColor.value.set(isDark ? '#eb8647' : '#c2501a');
    uniforms.uStrength.value = isDark ? 1 : 0.8;
    uniforms.uPoolAlpha.value = isDark ? 0.5 : 0.22;
  }, [isDark, uniforms]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const place = (mesh: THREE.InstancedMesh | null, list: Light[]) => {
      if (!mesh) return;
      list.forEach((light, i) => {
        dummy.position.set(light.x, 0, light.z);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };
    place(capsRef.current, lamps);
    place(poolsRef.current, lamps);
    place(ledsRef.current, leds);
  }, [lamps, leds]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
    },
    [geo],
  );

  return (
    <group name="campus-lights">
      <instancedMesh ref={capsRef} args={[geo.cap, undefined, lamps.length]}>
        <shaderMaterial vertexShader={VERT} fragmentShader={CAP_FRAG} uniforms={uniforms} />
      </instancedMesh>
      <instancedMesh ref={ledsRef} args={[geo.led, undefined, leds.length]}>
        <shaderMaterial vertexShader={VERT} fragmentShader={CAP_FRAG} uniforms={uniforms} />
      </instancedMesh>
      <instancedMesh ref={poolsRef} args={[geo.pool, undefined, lamps.length]}>
        <shaderMaterial
          vertexShader={VERT}
          fragmentShader={POOL_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
        />
      </instancedMesh>
    </group>
  );
}
