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

function SceneReadyAndTelemetry({ setOpeningScale }: { setOpeningScale: (scale: number) => void }) {
  const { scene, camera } = useThree();
  const qualityPreset = usePortfolioStore((s) => s.qualityPreset);
  const setAssetReady = usePortfolioStore((s) => s.setAssetReady);
  const setRenderStats = usePortfolioStore((s) => s.setRenderStats);
  const frameCountRef = useRef(0);
  const elapsedRef = useRef(0);
  const initialSampledRef = useRef(false);
  const sceneRenderMetricsRef = useRef({ calls: 0, triangles: 0 });

  // Compile in the first real scene pass, where the composer has already bound
  // its render target. The default framebuffer uses different shader variants.
  useLayoutEffect(() => {
    const previous = scene.onBeforeRender;
    const previousAfter = scene.onAfterRender;
    let started = false;
    let cancelled = false;
    let measuring = false;
    let holdTimer = 0;
    let earliest = 0;
    let lastFrame: number | undefined;
    const frameTimes: number[] = [];
    const openWhenReady = (delay = 0) => {
      if (cancelled) return;
      holdTimer = window.setTimeout(() => setAssetReady(true), Math.max(delay, earliest - performance.now()));
    };
    scene.onBeforeRender = (...args) => {
      previous.apply(scene, args);
      const [renderer, renderedScene, renderedCamera] = args;
      if (started || renderedCamera !== camera || renderedScene.overrideMaterial) return;
      started = true;
      const reduced = readPrefersReducedMotion();
      earliest = performance.now() + (reduced ? 0 : LOADER_MIN_HOLD_MS);
      const finish = () => {
        if (cancelled) return;
        if (reduced) openWhenReady();
        else measuring = true;
      };
      void renderer.compileAsync(scene, camera).then(finish, finish);
    };
    scene.onAfterRender = (...args) => {
      previousAfter.apply(scene, args);
      const [renderer, , renderedCamera] = args;
      if (renderedCamera !== camera || renderer.info.render.calls <= 2) return;
      sceneRenderMetricsRef.current.calls = renderer.info.render.calls;
      sceneRenderMetricsRef.current.triangles = renderer.info.render.triangles;
      if (!measuring) return;
      const now = performance.now();
      if (lastFrame !== undefined) frameTimes.push(now - lastFrame);
      lastFrame = now;
      if (frameTimes.length < 3) return;

      measuring = false;
      frameTimes.sort((a, b) => a - b);
      const median = frameTimes[1];
      // Sample painted frames after shader warm-up. Constrained renderers get
      // a smaller buffer for the moving shot, then recover the preset's DPR.
      if (median > 39) {
        setOpeningScale(Math.max(0.6, Math.sqrt(27 / median)));
        openWhenReady(100);
      } else {
        openWhenReady();
      }
    };
    return () => {
      cancelled = true;
      window.clearTimeout(holdTimer);
      scene.onBeforeRender = previous;
      scene.onAfterRender = previousAfter;
    };
  }, [scene, camera, setAssetReady, setOpeningScale]);

  useEffect(() => {
    initialSampledRef.current = false;
    frameCountRef.current = 0;
    elapsedRef.current = 0;
  }, [qualityPreset]);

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
  const arcadeOnDemand = usePortfolioStore((s) => (s.arcadeActive && s.arcadeBounds !== null) || s.arcadeReturning);
  const still = usePortfolioStore((s) => s.isAssetReady && !s.ambientMotion && s.ordersPlaced === 0);

  useEffect(() => usePortfolioStore.subscribe((state, previous) => {
    if (get().frameloop !== 'demand') return;
    if (
      state.hoveredNodeId !== previous.hoveredNodeId ||
      state.selectedNodeId !== previous.selectedNodeId ||
      state.arcadeActive !== previous.arcadeActive ||
      state.sceneEntrance !== previous.sceneEntrance
    ) {
      invalidate();
    }
  }), [get, invalidate]);

  useEffect(() => {
    if (arcadeOnDemand || (still && !covered)) {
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
  }, [covered, arcadeOnDemand, still, invalidate, setFrameloop]);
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
  const blockSceneInput = usePortfolioStore((s) => s.arcadeActive || s.arcadeReturning || s.sceneEntrance === 'flying');
  const [rootState, setRootState] = useState<RootState | null>(null);
  const qualityPreset = usePortfolioStore((s) => s.qualityPreset);
  const stepDownQuality = usePortfolioStore((s) => s.stepDownQuality);
  const sceneEpoch = usePortfolioStore((s) => s.sceneEpoch);
  const entranceSettled = usePortfolioStore((s) => s.sceneEntrance === 'settled');
  // First answer to a frame-rate drop: render fewer pixels (cheap, no shader
  // recompiles). Only when that is spent does the profile itself step down.
  const [dprFactor, setDprFactor] = useState(1);
  const dprFactorRef = useRef(1);
  const [openingScale, setOpeningScale] = useState(1);
  const renderScale = entranceSettled ? 1 : openingScale;
  const renderScaleRef = useRef(1);
  useEffect(() => {
    dprFactorRef.current = dprFactor;
    renderScaleRef.current = renderScale;
  }, [dprFactor, renderScale]);

  useWindowResize(rootState, 12, dprFactorRef, renderScaleRef);

  const maxCap = maxDprForPreset(qualityPreset);
  const targetDpr = computeTargetDpr(qualityPreset, dprFactor) * renderScale;
  const enableShadows = qualityPreset !== 'performance';

  // Resolution scaling only updates DPR (no material/shader recompilation)
  useEffect(() => {
    if (!rootState) return;
    rootState.setDpr(targetDpr);
    rootState.invalidate();
  }, [rootState, targetDpr]);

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
  useEffect(() => setOpeningScale(1), [sceneEpoch]);

  useEffect(() => {
    if (!rootState) return;
    const syncSceneEvents = () => {
      const { arcadeActive, arcadeReturning, sceneEntrance } = usePortfolioStore.getState();
      rootState.setEvents({ enabled: !arcadeActive && !arcadeReturning && sceneEntrance !== 'flying' });
    };
    syncSceneEvents();
    return usePortfolioStore.subscribe((state, previous) => {
      if (state.arcadeActive !== previous.arcadeActive || state.arcadeReturning !== previous.arcadeReturning ||
        state.sceneEntrance !== previous.sceneEntrance) {
        syncSceneEvents();
      }
    });
  }, [rootState]);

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
        style={{ pointerEvents: blockSceneInput ? 'none' : 'auto' }}
        resize={{ offsetSize: true }}
        shadows={enableShadows}
        dpr={targetDpr}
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
          state.raycaster.layers.set(INTERACTIVE_LAYER);
          setRootState(state);
        }}
      >
        {entranceSettled && <PerformanceMonitor
          ms={500}
          iterations={6}
          onDecline={() => {
            const { autoQuality, arcadeActive, arcadeReturning, ambientMotion, selectedNodeId } = usePortfolioStore.getState();
            if (!autoQuality || arcadeActive || arcadeReturning || !ambientMotion || selectedNodeId || document.hidden) return;
            const deviceDpr = Math.min(window.devicePixelRatio || 1, maxCap);
            if (dprFactorRef.current > 0.7 && deviceDpr * dprFactorRef.current > 1.05) {
              setDprFactor((factor) => Math.max(0.7, factor - 0.15));
              return;
            }
            stepDownQuality();
          }}
        />}
        <PauseBackgroundRender />
        <Suspense fallback={null}>
          <Selection>{children}</Selection>
          <SceneReadyAndTelemetry setOpeningScale={setOpeningScale} />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
