import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { DRACO_DECODER_PATH } from '@/components/canvas/modelPreload';
import { INTERACTIVE_LAYER } from '@/hooks/useInteractiveLayer';
import { useStudioSurface } from '@/hooks/useStudioSurface';
import { studioClock } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { withBase } from '@/utils/assetUrl';

useGLTF.setDecoderPath(DRACO_DECODER_PATH);

export type ModelNodes = Record<string, THREE.Object3D>;

/**
 * Per-frame hook for animated parts exported as named glTF nodes.
 * `dt` is the ambient clock delta (0 while ambient motion is paused) and
 * `hover` the damped hover level of the interactive node (0..1).
 */
export type ModelFrameHandler = (nodes: ModelNodes, dt: number, hover: number) => void;

interface GlbModelProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  interactive?: boolean;
  nodes?: readonly string[];
  onFrame?: ModelFrameHandler;
}

export function GlbModel({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  castShadow = true,
  receiveShadow = true,
  interactive = true,
  nodes,
  onFrame,
}: GlbModelProps) {
  const resolvedUrl = withBase(url);
  const gltf = useGLTF(resolvedUrl, DRACO_DECODER_PATH);
  const setDracoInitMs = usePortfolioStore((s) => s.setDracoInitMs);
  const objectRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const decodeStart = performance.now();
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (interactive) {
        child.layers.enable(INTERACTIVE_LAYER);
      }
      if (child instanceof THREE.Mesh) {
        child.castShadow = castShadow;
        child.receiveShadow = receiveShadow;
      }
    });
    const decodeMs = Math.max(1, Math.round(performance.now() - decodeStart));
    return { clone, decodeMs };
  }, [gltf.scene, castShadow, receiveShadow, interactive]);

  const nodeMap = useMemo<ModelNodes>(() => {
    const map: ModelNodes = {};
    for (const name of nodes ?? []) {
      const found = clonedScene.clone.getObjectByName(name);
      if (found) map[name] = found;
    }
    return map;
  }, [clonedScene.clone, nodes]);

  const hoverRef = useStudioSurface(objectRef, url, clonedScene.clone);

  useEffect(() => {
    if (usePortfolioStore.getState().dracoInitMs === null) {
      setDracoInitMs(clonedScene.decodeMs);
    }
  }, [clonedScene.decodeMs, setDracoInitMs]);

  useFrame(() => {
    if (onFrame) onFrame(nodeMap, studioClock.delta, hoverRef.current ?? 0);
  });

  return (
    <primitive
      ref={objectRef}
      object={clonedScene.clone}
      position={position}
      rotation={rotation}
      scale={scale}
      dispose={null}
    />
  );
}
