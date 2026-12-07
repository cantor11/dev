import { type ReactNode, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

export interface InstanceTransform {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

interface StaticInstancesProps {
  instances: readonly InstanceTransform[];
  receiveShadow?: boolean;
  children: ReactNode;
}

export function StaticInstances({ instances, receiveShadow, children }: StaticInstancesProps) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    instances.forEach(({ position, rotation, scale }, index) => {
      transform.position.set(...position);
      transform.rotation.set(rotation?.[0] ?? 0, rotation?.[1] ?? 0, rotation?.[2] ?? 0);
      transform.scale.set(scale?.[0] ?? 1, scale?.[1] ?? 1, scale?.[2] ?? 1);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.matrixAutoUpdate = false;
  }, [instances]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, instances.length]} receiveShadow={receiveShadow}>
      {children}
    </instancedMesh>
  );
}
