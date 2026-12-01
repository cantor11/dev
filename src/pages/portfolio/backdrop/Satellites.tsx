import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { studioClock, studioUniforms } from '@/shaders/studioSurface';

/** Ground stations the downlinks point at (Uplanner rack mast, contact beacon). */
const UPLANNER_MAST = new THREE.Vector3(12.55, 2.62, -2.14);
const CONTACT_BEACON = new THREE.Vector3(-9.94, 2.4, -14.58);

interface Orbit {
  radius: number;
  height: number;
  speed: number;
  phase: number;
  wobble: number;
  /** Ground target for the downlink, or the index of another satellite (crosslink). */
  link: THREE.Vector3 | number;
}

const ORBITS: Orbit[] = [
  { radius: 38, height: 22, speed: 0.05, phase: 0.6, wobble: 1.6, link: UPLANNER_MAST },
  { radius: 44, height: 26, speed: -0.04, phase: 2.7, wobble: 2.2, link: CONTACT_BEACON },
  { radius: 34, height: 20, speed: 0.065, phase: 4.4, wobble: 1.2, link: 0 },
];

const CENTER = new THREE.Vector3(0, 0, -5);

function buildHullGeometry(): THREE.BufferGeometry {
  const body = new THREE.BoxGeometry(1.2, 1.0, 1.0);
  const dish = new THREE.ConeGeometry(0.42, 0.28, 10, 1, true);
  dish.rotateX(-Math.PI / 2);
  dish.translate(0, 0, 0.64);
  const feed = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5);
  feed.rotateX(Math.PI / 2);
  feed.translate(0, 0, 0.78);
  const strut = new THREE.CylinderGeometry(0.035, 0.035, 4.6, 5);
  strut.rotateZ(Math.PI / 2);
  const merged = mergeGeometries([body, dish, feed, strut]);
  [body, dish, feed, strut].forEach((g) => g.dispose());
  return merged ?? new THREE.BoxGeometry(1, 1, 1);
}

function buildPanelGeometry(): THREE.BufferGeometry {
  const left = new THREE.BoxGeometry(1.7, 0.04, 0.9);
  left.translate(-1.55, 0, 0);
  const right = new THREE.BoxGeometry(1.7, 0.04, 0.9);
  right.translate(1.55, 0, 0);
  const merged = mergeGeometries([left, right]);
  left.dispose();
  right.dispose();
  return merged ?? new THREE.BoxGeometry(1, 1, 1);
}

const BEAM_VERT = /* glsl */ `
attribute float aPhase;
varying float vT;
varying float vPhase;
void main() {
  vT = uv.y;
  vPhase = aPhase;
  vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const BEAM_FRAG = /* glsl */ `
uniform float uStudioTime;
uniform vec3 uColor;
uniform float uOpacity;
varying float vT;
varying float vPhase;
void main() {
  // Each link transmits in bursts, packets travel from the satellite down
  float duty = smoothstep(-0.1, 0.5, sin(uStudioTime * 0.42 + vPhase * 6.2831));
  float flow = fract(vT * 5.0 - uStudioTime * 0.8 + vPhase);
  float packet = smoothstep(0.0, 0.06, flow) * (1.0 - smoothstep(0.06, 0.26, flow));
  float ends = smoothstep(0.0, 0.05, vT) * (1.0 - smoothstep(0.95, 1.0, vT));
  float alpha = (0.07 + packet * 0.93) * duty * ends * uOpacity;
  gl_FragColor = vec4(uColor, alpha);
  #include <colorspace_fragment>
}
`;

interface SatellitesProps {
  isDark: boolean;
  /** Data beams (off on the performance preset). */
  beams: boolean;
}

/**
 * Three low-poly relay satellites on slow orbits. Their dishes track the
 * ground station they serve and a pulsing link shows the traffic. Two draw
 * calls for the satellites, one for every beam.
 */
export function Satellites({ isDark, beams }: SatellitesProps) {
  const hullRef = useRef<THREE.InstancedMesh>(null);
  const panelRef = useRef<THREE.InstancedMesh>(null);
  const beamRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(() => {
    const beam = new THREE.CylinderGeometry(0.02, 0.02, 1, 5, 1, true);
    beam.translate(0, 0.5, 0);
    beam.setAttribute(
      'aPhase',
      new THREE.InstancedBufferAttribute(new Float32Array(ORBITS.map((_, i) => i / ORBITS.length)), 1),
    );
    return { hull: buildHullGeometry(), panel: buildPanelGeometry(), beam };
  }, []);

  const beamUniforms = useMemo(
    () => ({
      uStudioTime: studioUniforms.uStudioTime,
      uColor: { value: new THREE.Color('#eb8647') },
      uOpacity: { value: 0.9 },
    }),
    [],
  );

  useEffect(() => {
    beamUniforms.uColor.value.set(isDark ? '#eb8647' : '#b84a14');
    beamUniforms.uOpacity.value = isDark ? 0.9 : 0.7;
  }, [isDark, beamUniforms]);

  const state = useRef({
    angles: ORBITS.map((orbit) => orbit.phase),
    positions: ORBITS.map(() => new THREE.Vector3()),
  });
  const scratch = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      dir: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
      quat: new THREE.Quaternion(),
      scale: new THREE.Vector3(),
      matrix: new THREE.Matrix4(),
    }),
    [],
  );

  useEffect(
    () => () => {
      geometries.hull.dispose();
      geometries.panel.dispose();
      geometries.beam.dispose();
    },
    [geometries],
  );

  useFrame(() => {
    // Matrices are rewritten every frame (3 instances) so a beam mesh mounted
    // while ambient motion is paused still lands on its link immediately.
    const s = state.current;
    const dt = studioClock.delta;

    const hull = hullRef.current;
    const panel = panelRef.current;
    if (!hull || !panel) return;
    const { dummy, dir, up, quat, scale, matrix } = scratch;

    ORBITS.forEach((orbit, i) => {
      s.angles[i] += dt * orbit.speed;
      const a = s.angles[i];
      s.positions[i].set(
        CENTER.x + Math.cos(a) * orbit.radius,
        orbit.height + Math.sin(a * 2 + orbit.phase) * orbit.wobble,
        CENTER.z + Math.sin(a) * orbit.radius,
      );
    });

    ORBITS.forEach((orbit, i) => {
      const target = typeof orbit.link === 'number' ? s.positions[orbit.link] : orbit.link;
      dummy.position.copy(s.positions[i]);
      dummy.scale.setScalar(1.35);
      dummy.lookAt(target);
      dummy.updateMatrix();
      hull.setMatrixAt(i, dummy.matrix);
      panel.setMatrixAt(i, dummy.matrix);

      const beam = beamRef.current;
      if (beam) {
        dir.subVectors(target, s.positions[i]);
        const length = dir.length();
        quat.setFromUnitVectors(up, dir.normalize());
        scale.set(1, length, 1);
        matrix.compose(s.positions[i], quat, scale);
        beam.setMatrixAt(i, matrix);
      }
    });

    hull.instanceMatrix.needsUpdate = true;
    panel.instanceMatrix.needsUpdate = true;
    if (beamRef.current) beamRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="backdrop-satellites">
      <instancedMesh ref={hullRef} args={[geometries.hull, undefined, ORBITS.length]} frustumCulled={false}>
        <meshStandardMaterial color={isDark ? '#a8693f' : '#9a5a33'} metalness={0.7} roughness={0.38} />
      </instancedMesh>
      <instancedMesh ref={panelRef} args={[geometries.panel, undefined, ORBITS.length]} frustumCulled={false}>
        <meshStandardMaterial color={isDark ? '#2b2e33' : '#4f535a'} metalness={0.55} roughness={0.3} />
      </instancedMesh>
      {beams && (
        <instancedMesh ref={beamRef} args={[geometries.beam, undefined, ORBITS.length]} frustumCulled={false}>
          <shaderMaterial
            vertexShader={BEAM_VERT}
            fragmentShader={BEAM_FRAG}
            uniforms={beamUniforms}
            transparent
            depthWrite={false}
            blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
          />
        </instancedMesh>
      )}
    </group>
  );
}
