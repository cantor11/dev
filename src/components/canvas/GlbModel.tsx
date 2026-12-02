import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { DRACO_DECODER_PATH } from '@/components/canvas/modelPreload';
import { INTERACTIVE_LAYER } from '@/hooks/useInteractiveLayer';
import { useStudioSurface } from '@/hooks/useStudioSurface';
import { studioClock } from '@/shaders/studioSurface';
import { withBase } from '@/utils/assetUrl';

useGLTF.setDecoderPath(DRACO_DECODER_PATH);

/**
 * Textures the asset pipeline embeds, byte for byte identical, in several
 * GLBs (checked by src/test/assets.test.ts). Each GLB still parses its own
 * copy, but only the first one is ever uploaded: the rest of the models point
 * to it, so the GPU keeps one texture per name instead of one per model.
 * `baked-ao` is NOT here: every model has its own map under that same name.
 */
export const SHARED_TEXTURE_NAMES = ['metal-albedo', 'metal-roughness', 'metal-normal', 'uplanner-screen'] as const;
const SHARED_NAMES = new Set<string>(SHARED_TEXTURE_NAMES);
const TEXTURE_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'] as const;
const sharedTextures = new Map<string, THREE.Texture>();

function shareTextures(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      const slots = material as Partial<Record<(typeof TEXTURE_SLOTS)[number], THREE.Texture | null>>;
      for (const slot of TEXTURE_SLOTS) {
        const texture = slots[slot];
        if (!texture || !SHARED_NAMES.has(texture.name)) continue;
        const canonical = sharedTextures.get(texture.name);
        if (!canonical) {
          sharedTextures.set(texture.name, texture);
        } else if (canonical !== texture) {
          slots[slot] = canonical;
          texture.dispose();
        }
      }
    }
  });
}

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
  const objectRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    shareTextures(gltf.scene);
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
    return { clone };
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
