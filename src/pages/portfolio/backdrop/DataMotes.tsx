import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { studioUniforms } from '@/shaders/studioSurface';

const COUNT = 160;
const HEIGHT = 14;

const VERT = /* glsl */ `
uniform float uStudioTime;
uniform float uPixelRatio;
attribute float aSpeed;
attribute float aSeed;
varying float vFade;
void main() {
  vec3 p = position;
  // Rise slowly and wrap; a faint sway keeps the column from reading as rain
  p.y = mod(position.y + uStudioTime * aSpeed, ${HEIGHT.toFixed(1)});
  p.x += sin(uStudioTime * 0.27 + aSeed * 6.2831) * 0.45;
  p.z += cos(uStudioTime * 0.21 + aSeed * 4.1) * 0.35;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = (1.4 + aSeed * 1.6) * uPixelRatio * (16.0 / -mv.z);
  gl_PointSize = clamp(size, 1.0, 5.0 * uPixelRatio);
  vFade = smoothstep(0.0, 1.5, p.y) * (1.0 - smoothstep(${(HEIGHT - 3).toFixed(1)}, ${HEIGHT.toFixed(1)}, p.y));
}
`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vFade;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float alpha = (1.0 - smoothstep(0.25, 0.5, d)) * vFade * uOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(uColor, alpha);
  #include <colorspace_fragment>
}
`;

/**
 * Sparse data motes drifting up over the campus (one draw call, positions are
 * computed on the GPU from the ambient clock). Only on balanced and ultra.
 */
export function DataMotes({ isDark }: { isDark: boolean }) {
  const dpr = useThree((s) => s.viewport.dpr);

  const geometry = useMemo(() => {
    let seed = 97;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const positions = new Float32Array(COUNT * 3);
    const speeds = new Float32Array(COUNT);
    const seeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = -32 + random() * 64;
      positions[i * 3 + 1] = random() * HEIGHT;
      positions[i * 3 + 2] = -42 + random() * 50;
      speeds[i] = 0.18 + random() * 0.32;
      seeds[i] = random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, HEIGHT / 2, -17), 50);
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uStudioTime: studioUniforms.uStudioTime,
      uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color('#eb8647') },
      uOpacity: { value: 0.5 },
    }),
    [],
  );

  useEffect(() => {
    uniforms.uPixelRatio.value = dpr;
  }, [dpr, uniforms]);

  useEffect(() => {
    uniforms.uColor.value.set(isDark ? '#eb8647' : '#8c867b');
    uniforms.uOpacity.value = isDark ? 0.5 : 0.55;
  }, [isDark, uniforms]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry} name="backdrop-motes">
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
