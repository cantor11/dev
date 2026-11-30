import { type ReactNode, useRef } from 'react';
import * as THREE from 'three';
import { useStudioSurface } from '@/hooks/useStudioSurface';

interface StudioGroupProps {
  scanKey: string;
  position?: [number, number, number];
  children: ReactNode;
}

/** Group whose meshes receive the studio GLSL extension (reveal, hover scan, pulses). */
export function StudioGroup({ scanKey, position, children }: StudioGroupProps) {
  const groupRef = useRef<THREE.Group>(null);
  useStudioSurface(groupRef, scanKey);
  return (
    <group ref={groupRef} position={position}>
      {children}
    </group>
  );
}
