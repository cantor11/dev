import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { studioClock } from '@/shaders/studioSurface';

const LEG = 7;
const RADIUS = 4.2;
const TIP_Y = 0.15;
const SPIN = 0.55;
const DRAW_S = (Math.PI * 2) / SPIN;
const HOLD_S = 1.6;
const FADE_S = 1.1;

function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, d: number): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const geo = new THREE.BoxGeometry(w, dir.length(), d);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  const mid = a.clone().add(b).multiplyScalar(0.5);
  geo.translate(mid.x, mid.y, mid.z);
  return geo;
}

function nonIndexed(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
  list.forEach((g) => g.dispose());
  return merged ?? new THREE.BoxGeometry();
}

function buildCompass() {
  const hingeY = Math.sqrt(LEG * LEG - (RADIUS / 2) ** 2);
  const hinge = new THREE.Vector3(RADIUS / 2, hingeY, 0);
  const needleFoot = new THREE.Vector3(0, TIP_Y + 0.35, 0);
  const pencilFoot = new THREE.Vector3(RADIUS, TIP_Y + 0.45, 0);
  const head = new THREE.CylinderGeometry(0.34, 0.34, 0.5, 14);
  head.rotateX(Math.PI / 2);
  head.translate(hinge.x, hinge.y, hinge.z);
  const legs = nonIndexed([
    beam(needleFoot, hinge, 0.22, 0.16),
    beam(pencilFoot, hinge, 0.22, 0.16),
    head,
  ]);

  const knob = new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8);
  knob.translate(hinge.x, hinge.y + 0.75, 0);
  const needle = new THREE.ConeGeometry(0.06, 0.35, 6);
  needle.rotateX(Math.PI);
  needle.translate(0, TIP_Y + 0.175, 0);
  const lead = new THREE.ConeGeometry(0.1, 0.45, 8);
  lead.rotateX(Math.PI);
  lead.translate(RADIUS, TIP_Y + 0.225, 0);
  const metal = nonIndexed([knob, needle, lead]);
  return { legs, metal };
}

const ARC_VERT = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ARC_FRAG = /* glsl */ `
uniform float uStart;
uniform float uSweep;
uniform float uOpacity;
uniform vec3 uColor;
varying vec2 vPos;
void main() {
  float a = atan(vPos.y, vPos.x);
  float d = mod(a - uStart, 6.2831853);
  if (d > uSweep) discard;
  gl_FragColor = vec4(uColor, uOpacity);
  #include <colorspace_fragment>
}
`;

/**
 * Giant drafting compass: it spins on its needle and the pencil leg draws a
 * copper circle on the ground, which fades and is drawn again (technical
 * drawing, a nod to design). Three draw calls.
 */
export function DraftingCompass({
  isDark,
  position = [34, 0, 38] as [number, number, number],
}: {
  isDark: boolean;
  position?: [number, number, number];
}) {
  const spinRef = useRef<THREE.Group>(null);
  const state = useRef({ angle: 0, cycle: 0, start: 0 });
  const geo = useMemo(() => {
    const ring = new THREE.RingGeometry(RADIUS - 0.06, RADIUS + 0.06, 128, 1);
    return { ...buildCompass(), ring };
  }, []);

  const uniforms = useMemo(
    () => ({
      uStart: { value: 0 },
      uSweep: { value: 0 },
      uOpacity: { value: 0.9 },
      uColor: { value: new THREE.Color('#eb8647') },
    }),
    [],
  );

  useEffect(() => {
    uniforms.uColor.value.set(isDark ? '#eb8647' : '#b84a14');
  }, [isDark, uniforms]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
    },
    [geo],
  );

  useFrame(() => {
    const dt = studioClock.delta;
    if (dt === 0) return;
    const s = state.current;
    s.angle += dt * SPIN;
    s.cycle += dt;
    if (spinRef.current) spinRef.current.rotation.y = s.angle;

    if (s.cycle >= DRAW_S + HOLD_S + FADE_S) {
      s.cycle = 0;
      s.start = s.angle;
    }
    uniforms.uStart.value = s.start;
    uniforms.uSweep.value = Math.min(Math.PI * 2, (s.cycle / DRAW_S) * Math.PI * 2);
    const fade = s.cycle > DRAW_S + HOLD_S ? 1 - (s.cycle - DRAW_S - HOLD_S) / FADE_S : 1;
    uniforms.uOpacity.value = 0.9 * Math.max(0, fade);
  });

  return (
    <group position={position} name="backdrop-compass">
      <group ref={spinRef}>
        <mesh geometry={geo.legs}>
          <meshStandardMaterial color={isDark ? '#9d978c' : '#5a554d'} metalness={0.7} roughness={0.34} />
        </mesh>
        <mesh geometry={geo.metal}>
          <meshStandardMaterial color={isDark ? '#c47b49' : '#a65a2e'} metalness={0.75} roughness={0.32} />
        </mesh>
      </group>
      <mesh geometry={geo.ring} rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
        <shaderMaterial
          vertexShader={ARC_VERT}
          fragmentShader={ARC_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
