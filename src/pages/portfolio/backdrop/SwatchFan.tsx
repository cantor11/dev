import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { studioClock } from '@/shaders/studioSurface';
import { createChamferBoxGeometry } from '@/utils/chamferGeometry';

const BLADE_W = 1.05;
const BLADE_H = 7.2;
const PIVOT_FROM_BOTTOM = 0.45;
/** The site palette, from graphite to paper, then the accents. */
const SWATCHES = {
  dark: ['#11100e', '#2a2825', '#4a4640', '#8f887c', '#d8d1c3', '#f3efe6', '#5c9c7e', '#b8683a', '#eb8647'],
  light: ['#161513', '#3a3631', '#6a645a', '#a39b8d', '#ddd5c6', '#f6f3ec', '#1f6b4b', '#8c3e12', '#b84a14'],
};

/**
 * Colour swatch fan (design) standing on the front-right of the campus: nine
 * blades with the palette of this portfolio fan open and closed around their
 * bolt. Two draw calls (instanced blades and the bolt).
 */
export function SwatchFan({
  isDark,
  position = [32, 0, -36] as [number, number, number],
  rotationY = -0.8,
  scale = 1.15,
}: {
  isDark: boolean;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const time = useRef(0);
  const colors = isDark ? SWATCHES.dark : SWATCHES.light;
  const count = colors.length;

  const geo = useMemo(() => {
    const blade = createChamferBoxGeometry(BLADE_W, BLADE_H, 0.05, 0.03);
    blade.translate(0, BLADE_H / 2 - PIVOT_FROM_BOTTOM, 0);
    const bolt = new THREE.CylinderGeometry(0.22, 0.22, count * 0.06 + 0.3, 16);
    bolt.rotateX(Math.PI / 2);
    bolt.translate(0, 0, (count * 0.06) / 2);
    const base = createChamferBoxGeometry(2.2, 0.5, 1.4, 0.06);
    return { blade, bolt, base };
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pose = (t: number) => {
    const mesh = bladesRef.current;
    if (!mesh) return;
    // Opens to about 100 degrees and closes again, slowly
    const spread = THREE.MathUtils.lerp(0.12, 1.75, 0.5 - 0.5 * Math.cos(t * 0.32));
    for (let i = 0; i < count; i++) {
      dummy.position.set(0, 0, i * 0.06);
      dummy.rotation.set(0, 0, (i / (count - 1) - 0.5) * spread);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    const mesh = bladesRef.current;
    if (!mesh) return;
    // Enclose every blade position across its full rotation about the bolt.
    mesh.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(),
      Math.hypot(BLADE_W / 2, BLADE_H - PIVOT_FROM_BOTTOM, (count - 1) * 0.06 + 0.025),
    );
    const color = new THREE.Color();
    colors.forEach((hex, i) => mesh.setColorAt(i, color.set(hex)));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    pose(time.current);
    // pose only touches refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colors, count]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
    },
    [geo],
  );

  useFrame(() => {
    const dt = studioClock.delta;
    if (dt === 0) return;
    time.current += dt;
    pose(time.current);
  });

  return (
    <group position={position} rotation-y={rotationY} scale={scale} name="backdrop-swatch-fan">
      <mesh geometry={geo.base} position={[0, 0.25, 0.25]}>
        <meshStandardMaterial color={isDark ? '#2a2825' : '#4a4640'} metalness={0.4} roughness={0.55} />
      </mesh>
      <group position={[0, 0.5 + PIVOT_FROM_BOTTOM, 0]}>
        <instancedMesh ref={bladesRef} args={[geo.blade, undefined, count]}>
          <meshStandardMaterial roughness={0.55} metalness={0.05} />
        </instancedMesh>
        <mesh geometry={geo.bolt}>
          <meshStandardMaterial color={isDark ? '#c47b49' : '#a65a2e'} metalness={0.75} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}
