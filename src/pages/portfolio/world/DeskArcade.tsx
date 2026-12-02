import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { playSfx } from '@/audio/sfx';
import { createRunner, step, type RunnerState } from '@/games/packetRunner/engine';
import { takeFlap } from '@/games/packetRunner/input';
import {
  RUNNER_COPY,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  drawRunner,
  type Trail,
} from '@/games/packetRunner/render';
import { type ArcadePhase, usePortfolioStore } from '@/stores/usePortfolioStore';

/** Parts are merged per material in the GLB, so the screen is found by its material. */
const SCREEN_MATERIAL = 'workstation-screen';
const TRAIL_LENGTH = 9;

interface GameRef {
  state: RunnerState;
  trail: Trail;
  paused: boolean;
  /** The paused frame is drawn once, then nothing is uploaded until play resumes. */
  pausedDrawn?: boolean;
}

/**
 * Runs Packet Runner on the workstation monitor. While the arcade is active
 * the screen material swaps its code texture (map and emissive map) for a
 * CanvasTexture that is redrawn every frame; leaving restores the original.
 */
export function DeskArcade() {
  const active = usePortfolioStore((s) => s.arcadeActive);
  const locale = usePortfolioStore((s) => s.locale);
  const setArcadeHud = usePortfolioStore((s) => s.setArcadeHud);
  const scene = useThree((s) => s.scene);

  const surface = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = SCREEN_WIDTH;
    canvas.height = SCREEN_HEIGHT;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    // Same convention as the glTF screen textures (the mesh UVs expect it)
    texture.flipY = false;
    // Redrawn every frame and seen head-on: mipmaps would be rebuilt 60 times
    // a second for nothing
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return { canvas, ctx: canvas.getContext('2d'), texture };
  }, []);

  const game = useRef<GameRef>({ state: createRunner(1), trail: [], paused: false });
  const copyRef = useRef(RUNNER_COPY[locale]);
  useEffect(() => {
    copyRef.current = RUNNER_COPY[locale];
  }, [locale]);

  const draw = () => {
    if (!surface.ctx) return;
    const { state, trail, paused } = game.current;
    drawRunner(surface.ctx, state, {
      best: usePortfolioStore.getState().arcadeHud.best,
      copy: copyRef.current,
      paused,
      trail,
    });
    surface.texture.needsUpdate = true;
  };

  useEffect(() => {
    if (!active) return;
    let material: THREE.MeshStandardMaterial | null = null;
    scene.traverse((object) => {
      if (material || !(object instanceof THREE.Mesh)) return;
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      for (const candidate of mats) {
        if (candidate?.name === SCREEN_MATERIAL && candidate instanceof THREE.MeshStandardMaterial) {
          material = candidate;
          break;
        }
      }
    });
    if (!material) return;
    const screen: THREE.MeshStandardMaterial = material;

    game.current = { state: createRunner((Date.now() & 0xffff) + 1), trail: [], paused: false };
    takeFlap();
    draw();
    const saved = { map: screen.map, emissiveMap: screen.emissiveMap };
    screen.map = surface.texture;
    screen.emissiveMap = surface.texture;
    screen.needsUpdate = true;
    setArcadeHud({ phase: 'ready', score: 0 });

    const onVisibility = () => {
      if (document.hidden && game.current.state.phase === 'running') {
        game.current.paused = true;
        setArcadeHud({ phase: 'paused' });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      screen.map = saved.map;
      screen.emissiveMap = saved.emissiveMap;
      screen.needsUpdate = true;
    };
    // draw reads refs only; the swap must run once per activation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, scene, surface, setArcadeHud]);

  useEffect(() => () => surface.texture.dispose(), [surface]);

  useFrame((_, delta) => {
    if (!active) return;
    const g = game.current;
    const flap = takeFlap();

    if (g.paused) {
      // The first input after a pause only resumes, it never flaps
      if (flap) {
        g.paused = false;
        g.pausedDrawn = false;
        setArcadeHud({ phase: g.state.phase });
        draw();
      } else if (!g.pausedDrawn) {
        g.pausedDrawn = true;
        draw();
      }
      return;
    }

    const previousPhase = g.state.phase;
    const { state, events } = step(g.state, delta, { flap });
    g.state = state;
    for (const event of events) playSfx(event);

    if (state.phase === 'running') {
      if (previousPhase !== 'running') g.trail = [];
      g.trail.push(state.y);
      if (g.trail.length > TRAIL_LENGTH) g.trail.shift();
    }

    if (state.phase !== previousPhase || events.includes('score')) {
      setArcadeHud({ phase: state.phase as ArcadePhase, score: state.score });
    }
    draw();
  });

  return null;
}
