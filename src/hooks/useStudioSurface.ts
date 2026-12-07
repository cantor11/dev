import { type RefObject, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useInteractiveNodeId } from '@/components/canvas/interactiveNodeContext';
import { applyStudioSurface, getScanUniform } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/**
 * Applies the studio GLSL extension to every mesh under `ref` and drives the
 * hover scan uniform for the interactive node that contains it. Returns a ref
 * with the damped hover level (0..1) so callers can couple extra motion to it.
 */
export function useStudioSurface(
  ref: RefObject<THREE.Object3D | null>,
  scanKey: string,
  target?: unknown,
): RefObject<number> {
  const nodeId = useInteractiveNodeId();
  const hoverRef = useRef(0);

  useLayoutEffect(() => {
    if (ref.current) applyStudioSurface(ref.current, scanKey);
  }, [ref, scanKey, target]);

  useFrame((_, delta) => {
    const state = usePortfolioStore.getState();
    const hovered = nodeId !== null && state.hoveredNodeId === nodeId;
    hoverRef.current = state.arcadeActive ? 0 : THREE.MathUtils.damp(hoverRef.current, hovered ? 1 : 0, 7, delta);
    getScanUniform(scanKey).value = state.ambientMotion ? hoverRef.current : 0;
  });

  return hoverRef;
}
