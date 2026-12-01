import { type ReactNode, useContext, useEffect, useRef } from 'react';
import type * as THREE from 'three';
import { selectionContext } from '@react-three/postprocessing';

interface OutlineSelectProps {
  enabled: boolean;
  children: ReactNode;
}

/**
 * Same contract as `Select` from @react-three/postprocessing 2.19, without its
 * feedback loop. The library checks every traversed object (groups included)
 * against the list of selected meshes, so a hovered or open node always looked
 * "changed": it re-selected itself on every commit and re-rendered the effect
 * composer thousands of times per second. Here only meshes are compared and
 * the effect depends on the stable `select` setter, not on the context object.
 */
export function OutlineSelect({ enabled, children }: OutlineSelectProps) {
  const group = useRef<THREE.Group>(null);
  const select = useContext(selectionContext)?.select;

  useEffect(() => {
    const root = group.current;
    if (!select || !enabled || !root) return;
    const meshes: THREE.Object3D[] = [];
    root.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) meshes.push(object);
    });
    if (meshes.length === 0) return;
    select((current) => [...current, ...meshes.filter((mesh) => !current.includes(mesh))]);
    return () => {
      select((current) => current.filter((mesh) => !meshes.includes(mesh)));
    };
  }, [enabled, select]);

  return <group ref={group}>{children}</group>;
}
