import { type RefObject, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { studioClock } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import {
  FLOW_HEIGHT,
  FLOW_WIDTH,
  IDE_HEIGHT,
  IDE_WIDTH,
  drawFlowScreen,
  drawIdeScreen,
} from '@/pages/portfolio/world/workstationScreenRender';

const IDE_MATERIAL = 'workstation-screen';
const FLOW_MATERIAL = 'uplanner-screen';

interface ScreenSurface {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  texture: THREE.CanvasTexture;
}

interface AttachedMaterial {
  material: THREE.MeshStandardMaterial;
  savedMap: THREE.Texture | null;
  savedEmissiveMap: THREE.Texture | null;
}

function createScreenSurface(width: number, height: number): ScreenSurface {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Matches the glTF screen UVs (authored with flipUvY: true in stationModels.mjs)
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return { canvas, ctx: canvas.getContext('2d'), texture };
}

interface WorkstationScreensProps {
  stationRef: RefObject<THREE.Group | null>;
}

/**
 * Animates both monitors on the main workstation in a continuous loop:
 * - Main monitor (`workstation-screen`): looping IDE code editor typing real
 *   Python/Polars and R3F snippets with syntax highlighting and terminal checks.
 * - Side monitor (`uplanner-screen` scoped to `stationRef`): live 4-stage ETL
 *   dataflow DAG with traveling packets and throughput sparkline.
 *
 * Cooperates cleanly with `DeskArcade`: while the Packet Runner arcade owns the
 * main monitor (`arcadeActive === true`), the IDE texture pauses and yields
 * `workstation-screen`, restoring seamlessly when the game closes.
 */
export function WorkstationScreens({ stationRef }: WorkstationScreensProps) {
  const arcadeActive = usePortfolioStore((s) => s.arcadeActive);

  const surfaces = useMemo(
    () => ({
      ide: createScreenSurface(IDE_WIDTH, IDE_HEIGHT),
      flow: createScreenSurface(FLOW_WIDTH, FLOW_HEIGHT),
    }),
    [],
  );

  const attachedRef = useRef<{ ide: AttachedMaterial | null; flow: AttachedMaterial | null }>({
    ide: null,
    flow: null,
  });
  const elapsedRef = useRef(0);
  const accumRef = useRef(0);
  const staticDrawnRef = useRef(false);

  const attachMaterials = () => {
    const root = stationRef.current;
    if (!root) return;
    const attached = attachedRef.current;
    if (attached.ide && attached.flow) return;

    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      for (const candidate of mats) {
        if (!(candidate instanceof THREE.MeshStandardMaterial)) continue;
        if (!attached.ide && candidate.name === IDE_MATERIAL) {
          attached.ide = {
            material: candidate,
            savedMap: candidate.map,
            savedEmissiveMap: candidate.emissiveMap,
          };
        } else if (!attached.flow && candidate.name === FLOW_MATERIAL) {
          attached.flow = {
            material: candidate,
            savedMap: candidate.map,
            savedEmissiveMap: candidate.emissiveMap,
          };
        }
      }
    });

    if (attached.flow && attached.flow.material.map !== surfaces.flow.texture) {
      if (surfaces.flow.ctx) drawFlowScreen(surfaces.flow.ctx, elapsedRef.current, !usePortfolioStore.getState().ambientMotion);
      surfaces.flow.texture.needsUpdate = true;
      attached.flow.material.map = surfaces.flow.texture;
      attached.flow.material.emissiveMap = surfaces.flow.texture;
      attached.flow.material.needsUpdate = true;
    }
    if (attached.ide && !usePortfolioStore.getState().arcadeActive && attached.ide.material.map !== surfaces.ide.texture) {
      if (surfaces.ide.ctx) drawIdeScreen(surfaces.ide.ctx, elapsedRef.current, !usePortfolioStore.getState().ambientMotion);
      surfaces.ide.texture.needsUpdate = true;
      attached.ide.material.map = surfaces.ide.texture;
      attached.ide.material.emissiveMap = surfaces.ide.texture;
      attached.ide.material.needsUpdate = true;
    }
  };

  useEffect(() => {
    attachMaterials();
    const attached = attachedRef.current;
    if (!arcadeActive && attached.ide) {
      const reduced = !usePortfolioStore.getState().ambientMotion;
      if (surfaces.ide.ctx) {
        drawIdeScreen(surfaces.ide.ctx, elapsedRef.current, reduced);
        surfaces.ide.texture.needsUpdate = true;
      }
      attached.ide.material.map = surfaces.ide.texture;
      attached.ide.material.emissiveMap = surfaces.ide.texture;
      attached.ide.material.needsUpdate = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arcadeActive, surfaces]);

  useEffect(() => {
    const attached = attachedRef.current;
    return () => {
      if (attached.ide) {
        attached.ide.material.map = attached.ide.savedMap;
        attached.ide.material.emissiveMap = attached.ide.savedEmissiveMap;
        attached.ide.material.needsUpdate = true;
        attached.ide = null;
      }
      if (attached.flow) {
        attached.flow.material.map = attached.flow.savedMap;
        attached.flow.material.emissiveMap = attached.flow.savedEmissiveMap;
        attached.flow.material.needsUpdate = true;
        attached.flow = null;
      }
      surfaces.ide.texture.dispose();
      surfaces.flow.texture.dispose();
    };
  }, [surfaces]);

  useFrame(() => {
    if (!attachedRef.current.ide || !attachedRef.current.flow) {
      attachMaterials();
    }
    const state = usePortfolioStore.getState();
    const dt = studioClock.delta;

    // When ambient motion is paused, render a single crisp static frame and stop uploading
    if (!state.ambientMotion || dt === 0) {
      if (!staticDrawnRef.current) {
        staticDrawnRef.current = true;
        if (!state.arcadeActive && surfaces.ide.ctx && attachedRef.current.ide) {
          drawIdeScreen(surfaces.ide.ctx, 0, true);
          surfaces.ide.texture.needsUpdate = true;
        }
        if (surfaces.flow.ctx && attachedRef.current.flow) {
          drawFlowScreen(surfaces.flow.ctx, 0, true);
          surfaces.flow.texture.needsUpdate = true;
        }
      }
      return;
    }

    staticDrawnRef.current = false;
    elapsedRef.current += dt;
    accumRef.current += dt;

    // Throttle GPU canvas uploads: 20 Hz on the hero station (12 Hz in performance),
    // 3 Hz when viewing distant stations
    const onHero = state.currentSection === 'sobre-mi';
    const interval = onHero ? (state.qualityPreset === 'performance' ? 1 / 12 : 1 / 20) : 1 / 3;
    if (accumRef.current < interval) return;
    accumRef.current = 0;

    if (!state.arcadeActive && surfaces.ide.ctx && attachedRef.current.ide) {
      drawIdeScreen(surfaces.ide.ctx, elapsedRef.current, false);
      surfaces.ide.texture.needsUpdate = true;
    }
    if (surfaces.flow.ctx && attachedRef.current.flow) {
      drawFlowScreen(surfaces.flow.ctx, elapsedRef.current, false);
      surfaces.flow.texture.needsUpdate = true;
    }
  });

  return null;
}
