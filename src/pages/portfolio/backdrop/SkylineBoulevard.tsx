import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { createLcg } from '@/utils/prng';

const random = createLcg(33);
const TREES = Array.from({ length: 40 }, (_, i) => {
  const angle = (i + (random() - 0.5) * 0.7) * Math.PI / 20;
  const radius = 64 + random() * 4;
  return { angle, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius - 5, height: 1.65 + random() };
});
const LAMPS = TREES.filter((_, i) => i % 3 === 0);

export function SkylineBoulevard({ isDark }: { isDark: boolean }) {
  const trees = useRef<THREE.InstancedMesh>(null);
  const poles = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const crowns = trees.current!;
    const stems = poles.current!;
    const lanterns = lights.current!;
    const dummy = new THREE.Object3D();
    function place(mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    TREES.forEach(({ x, z, height }, i) => {
      place(stems, i, x, height * 0.26, z, 0.13, height * 0.52, 0.13);
      place(crowns, i, x, height * 0.69, z, height * 0.34, height * 0.41, height * 0.34);
    });
    LAMPS.forEach(({ angle, x, z }, i) => {
      const lampX = x - Math.cos(angle + 0.45) * 2.8;
      const lampZ = z - Math.sin(angle + 0.45) * 2.8;
      place(stems, TREES.length + i, lampX, 1.22, lampZ, 0.11, 2.44, 0.11);
      place(lanterns, i, lampX, 2.44, lampZ, 0.35, 0.16, 0.35);
    });
    for (const mesh of [crowns, stems, lanterns]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, []);

  return (
    <group name="skyline-boulevard">
      <instancedMesh ref={trees} args={[undefined, undefined, TREES.length]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={isDark ? '#323e35' : '#515e52'} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={poles} args={[undefined, undefined, TREES.length + LAMPS.length]}>
        <boxGeometry />
        <meshBasicMaterial color={isDark ? '#535047' : '#635e51'} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, LAMPS.length]}>
        <boxGeometry />
        <meshBasicMaterial color={isDark ? '#dc9b61' : '#deb277'} />
      </instancedMesh>
    </group>
  );
}
