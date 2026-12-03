import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { createLcg } from '@/utils/prng';

const random = createLcg(33);
const TREES_PER_TYPE = 6;
const TREE_COUNT = TREES_PER_TYPE * 3;
const TREES = Array.from({ length: TREE_COUNT }, (_, i) => {
  const angle = (i + (random() - 0.5) * 0.3) * 2 * Math.PI / TREE_COUNT;
  const radius = 64 + random() * 3;
  return { angle, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius - 5, height: 1.9 + random() * 0.55 };
});
const LAMPS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i + 0.42) * 2 * Math.PI / 14;
  return { x: Math.cos(angle) * 61, z: Math.sin(angle) * 61 - 5 };
});
const CROWN_SHAPES = [
  { center: 0.69, width: 0.4, height: 0.3 },
  { center: 0.64, width: 0.32, height: 0.42 },
  { center: 0.69, width: 0.23, height: 0.36 },
];

export function SkylineBoulevard({ isDark }: { isDark: boolean }) {
  const roundTrees = useRef<THREE.InstancedMesh>(null);
  const conifers = useRef<THREE.InstancedMesh>(null);
  const columnarTrees = useRef<THREE.InstancedMesh>(null);
  const poles = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<THREE.InstancedMesh>(null);
  const leafColor = isDark ? '#24291f' : '#515e52';
  const leafReflection = isDark ? 0.65 : 1;

  useLayoutEffect(() => {
    const crowns = [roundTrees.current!, conifers.current!, columnarTrees.current!];
    const stems = poles.current!;
    const lanterns = lights.current!;
    const dummy = new THREE.Object3D();
    function place(mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    TREES.forEach(({ angle, x, z, height }, i) => {
      place(stems, i, x, height * 0.26, z, 0.13, height * 0.52, 0.13);
      const type = i % crowns.length;
      const shape = CROWN_SHAPES[type];
      dummy.rotation.y = angle;
      place(crowns[type], Math.floor(i / crowns.length), x, height * shape.center, z,
        height * shape.width, height * shape.height, height * shape.width);
      dummy.rotation.y = 0;
    });
    LAMPS.forEach(({ x, z }, i) => {
      place(stems, TREES.length + i, x, 1.22, z, 0.11, 2.44, 0.11);
      place(lanterns, i, x, 2.44, z, 0.35, 0.16, 0.35);
    });
    for (const mesh of [...crowns, stems, lanterns]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, []);

  // Tree trunks and lamp posts share one mesh but have separate night colors.
  useLayoutEffect(() => {
    const stems = poles.current!;
    const lampPostColor = new THREE.Color(isDark ? '#535047' : '#635e51');
    const trunkColor = isDark ? new THREE.Color('#352c21') : lampPostColor;
    for (let i = 0; i < stems.count; i++) {
      stems.setColorAt(i, i < TREES.length ? trunkColor : lampPostColor);
    }
    if (stems.instanceColor) stems.instanceColor.needsUpdate = true;
  }, [isDark]);

  return (
    <group name="skyline-boulevard">
      <instancedMesh ref={roundTrees} args={[undefined, undefined, TREES_PER_TYPE]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={leafColor} roughness={1} envMapIntensity={leafReflection} />
      </instancedMesh>
      <instancedMesh ref={conifers} args={[undefined, undefined, TREES_PER_TYPE]}>
        <coneGeometry args={[1, 2, 6]} />
        <meshStandardMaterial color={leafColor} roughness={1} envMapIntensity={leafReflection} flatShading />
      </instancedMesh>
      <instancedMesh ref={columnarTrees} args={[undefined, undefined, TREES_PER_TYPE]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={leafColor} roughness={1} envMapIntensity={leafReflection} />
      </instancedMesh>
      <instancedMesh ref={poles} args={[undefined, undefined, TREES.length + LAMPS.length]}>
        <boxGeometry />
        <meshBasicMaterial />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, LAMPS.length]}>
        <boxGeometry />
        <meshBasicMaterial color={isDark ? '#dc9b61' : '#deb277'} />
      </instancedMesh>
    </group>
  );
}
