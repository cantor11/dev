import {
  Component,
  type ErrorInfo,
  type ReactNode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { Canvas, type RootState, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Selection } from '@react-three/postprocessing';
import { RecoveryCard } from '@/components/errors/RecoveryCard';
import { INTERACTIVE_LAYER } from '@/hooks/useInteractiveLayer';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useWindowResize } from '@/hooks/useWindowResize';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { computeTargetDpr, maxDprForPreset } from '@/utils/qualityDpr';
import { reloadInto3d } from '@/utils/recovery';

/** Minimum loader hold after first rendered WebGL frame in full-motion mode. */
const LOADER_MIN_HOLD_MS = 580;

function SceneReadyAndTelemetry() {
  const { gl, scene, camera } = useThree();
  const qualityPreset = usePortfolioStore((s) => s.qualityPreset);
  const setAssetReady = usePortfolioStore((s) => s.setAssetReady);
  const setRenderStats = usePortfolioStore((s) => s.setRenderStats);
  const frameCountRef = useRef(0);
  const elapsedRef = useRef(0);
  const initialSampledRef = useRef(false);
  const sceneRenderMetricsRef = useRef({ calls: 0, triangles: 0 });

  // Warm all scene materials, including those outside the first view.
  // The first normal frame uploads its textures behind the loading overlay.
  useLayoutEffect(() => {
    gl.compile(scene, camera);
  }, [gl, scene, camera]);

  useEffect(() => {
    initialSampledRef.current = false;
    frameCountRef.current = 0;
    elapsedRef.current = 0;
  }, [qualityPreset]);

  useEffect(() => {
    let innerId = 0;
    let holdTimer = 0;
    const minHoldMs = readPrefersReducedMotion() ? 0 : LOADER_MIN_HOLD_MS;
    const outerId = window.requestAnimationFrame(() => {
      innerId = window.requestAnimationFrame(() => {
        if (minHoldMs <= 0) {
          setAssetReady(true);
        } else {
          holdTimer = window.setTimeout(() => setAssetReady(true), minHoldMs);
        }
      });
    });
    return () => {
      window.cancelAnimationFrame(outerId);
      if (innerId) window.cancelAnimationFrame(innerId);
      if (holdTimer) window.clearTimeout(holdTimer);
    };
  }, [setAssetReady]);

  useEffect(() => {
    const prevOnAfterRender = scene.onAfterRender;
    scene.onAfterRender = (renderer, scn, cam, geometry, material, group) => {
      if (cam === camera && renderer.info.render.calls > 2) {
        sceneRenderMetricsRef.current.calls = renderer.info.render.calls;
        sceneRenderMetricsRef.current.triangles = renderer.info.render.triangles;
      }
      if (typeof prevOnAfterRender === 'function') {
        prevOnAfterRender(renderer, scn, cam, geometry, material, group);
      }
    };

    return () => {
      scene.onAfterRender = prevOnAfterRender;
    };
  }, [scene, camera]);

  useFrame((state, delta) => {
    frameCountRef.current += 1;
    elapsedRef.current += delta;

    const calls =
      sceneRenderMetricsRef.current.calls || state.gl.info.render.calls;
    const triangles =
      sceneRenderMetricsRef.current.triangles || state.gl.info.render.triangles;

    if (!initialSampledRef.current && frameCountRef.current >= 4 && calls > 2) {
      initialSampledRef.current = true;
      setRenderStats({
        fps: 60,
        calls,
        triangles,
        geometries: state.gl.info.memory.geometries,
        textures: state.gl.info.memory.textures,
      });
    }

    if (elapsedRef.current >= 1.0) {
      const fps = Math.min(
        144,
        Math.max(1, Math.round(frameCountRef.current / elapsedRef.current)),
      );
      setRenderStats({
        fps,
        calls,
        triangles,
        geometries: state.gl.info.memory.geometries,
        textures: state.gl.info.memory.textures,
      });
      frameCountRef.current = 0;
      elapsedRef.current = 0;
    }
  });

  return null;
}

/**
 * A card covers the stage: once the camera has settled on its focus pose,
 * stop drawing a scene nobody sees (the backdrop keeps the last frame). Any
 * invalidate (controls, resize) still renders on demand.
 */
function PauseBackgroundRender() {
  const get = useThree((s) => s.get);
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  const covered = usePortfolioStore((s) => s.selectedNodeId !== null);
  const playing = usePortfolioStore((s) => s.arcadeActive && s.arcadeBounds !== null);
  const still = usePortfolioStore((s) => s.isAssetReady && !s.ambientMotion && s.ordersPlaced === 0);

  useEffect(() => usePortfolioStore.subscribe((state, previous) => {
    if (get().frameloop !== 'demand') return;
    if (state.hoveredNodeId !== previous.hoveredNodeId || state.selectedNodeId !== previous.selectedNodeId) {
      invalidate();
    }
  }), [get, invalidate]);

  useEffect(() => {
    if (playing || (still && !covered)) {
      setFrameloop('demand');
      invalidate();
      return;
    }
    if (!covered) {
      setFrameloop('always');
      return;
    }
    const id = window.setTimeout(() => setFrameloop('demand'), 1400);
    return () => window.clearTimeout(id);
  }, [covered, playing, still, invalidate, setFrameloop]);
  return null;
}

interface SceneCanvasProps {
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

function SceneFallback() {
  const openClassic = usePortfolioStore((s) => s.openClassic);
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--bg-stage)] p-6">
      <RecoveryCard
        title={{ es: 'La escena 3D no pudo cargar', en: 'The 3D scene could not load' }}
        body={{
          es: 'Falló un modelo, una textura o la aceleración gráfica. Puedes reintentar o leer todo el contenido en la versión sin 3D.',
          en: 'A model, a texture or graphics acceleration failed. You can try again or read everything in the version without 3D.',
        }}
        onRetry={reloadInto3d}
        onClassic={() => openClassic('scene-error')}
      />
    </div>
  );
}

/**
 * Any asset, shader or lazy chunk failing inside the scene lands here. The
 * store flag lets the loader step aside (otherwise it would cover this card
 * forever) and the technical error goes to the console only.
 */
class CanvasErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('WebGL scene error:', error, info.componentStack);
    usePortfolioStore.getState().reportSceneError();
  }

  render() {
    if (this.state.hasError) return <SceneFallback />;
    return this.props.children;
  }
}

export function SceneCanvas({ children }: SceneCanvasProps) {
  const [rootState, setRootState] = useState<RootState | null>(null);
  const qualityPreset = usePortfolioStore((s) => s.qualityPreset);
  const stepDownQuality = usePortfolioStore((s) => s.stepDownQuality);
  const sceneEpoch = usePortfolioStore((s) => s.sceneEpoch);
  // First answer to a frame-rate drop: render fewer pixels (cheap, no shader
  // recompiles). Only when that is spent does the profile itself step down.
  const [dprFactor, setDprFactor] = useState(1);
  const dprFactorRef = useRef(1);
  useEffect(() => {
    dprFactorRef.current = dprFactor;
  }, [dprFactor]);

  useWindowResize(rootState, 12, dprFactorRef);

  const maxCap = maxDprForPreset(qualityPreset);
  const dprRange: [number, number] = [1, maxCap];
  const enableShadows = qualityPreset !== 'performance';

  // Resolution scaling only updates DPR (no material/shader recompilation)
  useEffect(() => {
    if (!rootState) return;
    rootState.setDpr(computeTargetDpr(qualityPreset, dprFactor));
    rootState.invalidate();
  }, [rootState, qualityPreset, dprFactor]);

  // Only toggling shadow support requires recompiling scene materials
  useEffect(() => {
    if (!rootState) return;
    rootState.gl.shadowMap.enabled = enableShadows;
    rootState.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    rootState.gl.shadowMap.autoUpdate = true;
    rootState.gl.shadowMap.needsUpdate = true;

    rootState.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat) mat.needsUpdate = true;
        }
      }
    });
    rootState.invalidate();
  }, [rootState, enableShadows]);

  // A new profile starts again from full resolution
  useEffect(() => setDprFactor(1), [qualityPreset]);

  // Listen for unexpected GPU context loss while the canvas is mounted, and detach
  // on cleanup so R3F's unmount forceContextLoss() (e.g. after CanvasErrorBoundary
  // catches a missing asset) never stacks ContextLostNotice on top of RecoveryCard.
  useEffect(() => {
    if (!rootState) return;
    const canvas = rootState.gl.domElement;
    const epoch = usePortfolioStore.getState().sceneEpoch;
    const isCurrent = () =>
      usePortfolioStore.getState().sceneEpoch === epoch && !usePortfolioStore.getState().sceneError;

    const onContextLost = (event: Event) => {
      if (!isCurrent()) return;
      event.preventDefault();
      usePortfolioStore.getState().setContextLost(true);
    };
    const onContextRestored = () => {
      if (isCurrent()) usePortfolioStore.getState().remountScene();
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
    };
  }, [rootState]);

  return (
    // A new epoch (context restored, manual restart) remounts the canvas with a fresh context
    <CanvasErrorBoundary key={sceneEpoch}>
      <Canvas
        shadows={enableShadows}
        dpr={dprRange}
        camera={{ fov: 45, near: 0.1, far: 140, position: [0, 3.3, 7.2] }}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={(state) => {
          state.gl.outputColorSpace = THREE.SRGBColorSpace;
          state.gl.toneMapping = THREE.ACESFilmicToneMapping;
          state.gl.shadowMap.enabled = enableShadows;
          state.gl.shadowMap.type = THREE.PCFSoftShadowMap;
          // Filter Raycaster strictly to INTERACTIVE_LAYER (layer 1)
          state.raycaster.layers.set(INTERACTIVE_LAYER);
          setRootState(state);
        }}
      >
        <PerformanceMonitor
          ms={500}
          iterations={6}
          onDecline={() => {
            const { autoQuality, arcadeActive, ambientMotion, selectedNodeId } = usePortfolioStore.getState();
            if (!autoQuality || arcadeActive || !ambientMotion || selectedNodeId || document.hidden) return;
            const deviceDpr = Math.min(window.devicePixelRatio || 1, maxCap);
            if (dprFactorRef.current > 0.7 && deviceDpr * dprFactorRef.current > 1.05) {
              setDprFactor((factor) => Math.max(0.7, factor - 0.15));
              return;
            }
            stepDownQuality();
          }}
        />
        <PauseBackgroundRender />
        <Suspense fallback={null}>
          <Selection>{children}</Selection>
          <SceneReadyAndTelemetry />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
