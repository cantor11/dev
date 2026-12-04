import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { playSfx } from '@/audio/sfx';
import { ARCADE_SCREEN, type Locale } from '@/data/portfolioData';
import { createRunner, RUNNER, step, type RunnerState } from '@/games/packetRunner/engine';
import { coilTickSeconds, createCoil, steerCoil, stepCoil, type CoilState } from '@/games/deskArcade/coil';
import { takeArcadeInputs, type ArcadeGameId, type ArcadeInput } from '@/games/deskArcade/games';
import { createMines, MINE_COLS, moveMineCursor, playMine, type MinesState } from '@/games/deskArcade/mines';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '@/games/deskArcade/pixels';
import { drawArcadeMenu, drawCoil, drawMines, drawPacketRunner, menuGameAt, positionToMine } from '@/games/deskArcade/render';
import { type ArcadeHud, usePortfolioStore } from '@/stores/usePortfolioStore';

type Game =
  | { id: 'runner'; state: RunnerState }
  | { id: 'mines'; state: MinesState }
  | { id: 'coil'; state: CoilState };

function newGame(id: ArcadeGameId): Game {
  const seed = Date.now() >>> 0;
  if (id === 'runner') return { id, state: createRunner(seed) };
  if (id === 'mines') return { id, state: createMines(seed) };
  return { id, state: createCoil(seed) };
}

function mineReadout(state: MinesState, locale: Locale): Pick<ArcadeHud, 'cell' | 'flags' | 'score'> {
  const es = locale === 'es';
  const index = state.selected;
  const tile = state.tiles[index];
  const row = Math.floor(index / MINE_COLS) + 1;
  const col = index % MINE_COLS + 1;
  const label = es ? `Fila ${row}, columna ${col}` : `Row ${row}, column ${col}`;
  const status = tile.mark === 'flag'
    ? (es ? 'marcada' : 'flagged')
    : tile.mark === 'hidden'
      ? (es ? 'oculta' : 'hidden')
      : tile.mine
        ? (es ? 'mina' : 'mine')
        : (es ? `${tile.neighbors} minas cerca` : `${tile.neighbors} nearby mines`);

  return {
    cell: `${label}: ${status}.`,
    flags: state.tiles.filter((entry) => entry.mark === 'flag').length,
    score: state.tiles.filter((entry) => entry.mark === 'open' && !entry.mine).length,
  };
}

function updateHud(game: Game, locale: Locale, paused: boolean): void {
  const store = usePortfolioStore.getState();
  if (game.id === 'mines') {
    store.setArcadeHud({ phase: game.state.phase, ...mineReadout(game.state, locale) });
  } else {
    store.setArcadeHud({ phase: paused ? 'paused' : game.state.phase, score: game.state.score });
  }
}

/** The installed texture uses the same front plane and UV orientation as the monitor. */
function screenPicker() {
  const [x, y, z] = ARCADE_SCREEN.center;
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -z);
  const ray = new THREE.Raycaster();
  const position = new THREE.Vector2();
  const hit = new THREE.Vector3();
  return (event: Extract<ArcadeInput, { kind: 'screen' }>, camera: THREE.Camera, canvas: HTMLCanvasElement) => {
    const bounds = canvas.getBoundingClientRect();
    position.set((event.x - bounds.left) / bounds.width * 2 - 1, 1 - (event.y - bounds.top) / bounds.height * 2);
    ray.setFromCamera(position, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    const u = (hit.x - x) / ARCADE_SCREEN.width + 0.5;
    const v = 0.5 - (hit.y - y) / ARCADE_SCREEN.height;
    return u >= 0 && u < 1 && v >= 0 && v < 1 ? { x: u * SCREEN_WIDTH, y: v * SCREEN_HEIGHT } : null;
  };
}

/** Swaps in the arcade's canvas while retaining the IDE texture for the exit. */
export function DeskArcade() {
  const active = usePortfolioStore((s) => s.arcadeActive);
  const scene = useThree((s) => s.scene);
  const pick = useMemo(screenPicker, []);
  const session = useRef<{ game: Game | null; paused: boolean; coilTime: number; drawTime: number; dirty: boolean; locale?: Locale }>({
    game: null, paused: false, coilTime: 0, drawTime: 0, dirty: true,
  });
  const surface = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = SCREEN_WIDTH;
    canvas.height = SCREEN_HEIGHT;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    texture.generateMipmaps = false;
    texture.minFilter = texture.magFilter = THREE.NearestFilter;
    return { ctx: canvas.getContext('2d'), texture };
  }, []);

  useEffect(() => {
    if (!active) return;
    let screen: THREE.MeshStandardMaterial | undefined;
    scene.traverse((object) => {
      if (screen || !(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      screen = materials.find((material): material is THREE.MeshStandardMaterial =>
        material instanceof THREE.MeshStandardMaterial && material.name === 'workstation-screen',
      );
    });
    if (!screen) return;
    const monitor = screen;

    takeArcadeInputs();
    session.current = { game: null, paused: false, coilTime: 0, drawTime: 0, dirty: true };
    if (surface.ctx) drawArcadeMenu(surface.ctx, usePortfolioStore.getState().locale);
    surface.texture.needsUpdate = true;
    const saved = { map: monitor.map, emissiveMap: monitor.emissiveMap };
    monitor.map = surface.texture;
    monitor.emissiveMap = surface.texture;
    monitor.needsUpdate = true;

    const onVisibility = () => {
      const current = session.current;
      const { game } = current;
      if (document.hidden && game && game.id !== 'mines' && game.state.phase === 'running') {
        current.paused = current.dirty = true;
        takeArcadeInputs();
        updateHud(game, usePortfolioStore.getState().locale, true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      takeArcadeInputs();
      monitor.map = saved.map;
      monitor.emissiveMap = saved.emissiveMap;
      monitor.needsUpdate = true;
    };
  }, [active, scene, surface]);

  useEffect(() => () => surface.texture.dispose(), [surface]);

  useFrame(({ camera, gl }, delta) => {
    const ctx = surface.ctx;
    if (!active || !ctx) return;
    const { arcadeGame, locale, ambientMotion, selectArcadeGame } = usePortfolioStore.getState();
    const current = session.current;
    const inputs = takeArcadeInputs();
    if ((current.game?.id ?? null) !== arcadeGame || (arcadeGame && inputs.some((input) => input.kind === 'restart'))) {
      current.game = arcadeGame ? newGame(arcadeGame) : null;
      current.paused = false;
      current.coilTime = 0;
      current.dirty = true;
      if (current.game) updateHud(current.game, locale, false);
    }
    if (current.locale !== locale) {
      current.locale = locale;
      current.dirty = true;
      if (current.game?.id === 'mines') updateHud(current.game, locale, false);
    }
    const game = current.game;
    if (!game) {
      for (const input of inputs) {
        if (input.kind !== 'screen') continue;
        const point = pick(input, camera, gl.domElement);
        const choice = point && menuGameAt(point.x, point.y);
        if (choice) {
          selectArcadeGame(choice);
          break;
        }
      }
      if (current.dirty) {
        drawArcadeMenu(ctx, locale);
        surface.texture.needsUpdate = true;
        current.dirty = false;
      }
      return;
    }

    const action = inputs.some(({ kind }) => kind === 'action' || (kind === 'screen' && game.id === 'runner'));
    const direction = inputs.find((input) => input.kind === 'direction');
    const pause = inputs.some(({ kind }) => kind === 'pause');
    if (game.id !== 'mines' && (pause || (current.paused && (action || direction))) && game.state.phase === 'running') {
      current.paused = !current.paused;
      current.dirty = true;
      updateHud(game, locale, current.paused);
    } else if (!current.paused && !document.hidden) {
      const previous = game.state;
      if (game.id === 'runner') {
        if (action || game.state.phase === 'running' || (game.state.phase === 'ready' && ambientMotion) ||
          (game.state.phase === 'over' && game.state.phaseTime < RUNNER.RETRY_DELAY)) {
          const result = step(game.state, delta, { flap: action });
          game.state = result.state;
          result.events.forEach((event) => playSfx(event));
        }
      } else if (game.id === 'coil') {
        if (direction?.kind === 'direction') game.state = steerCoil(game.state, direction.direction);
        else if (action && game.state.phase === 'ready') game.state = steerCoil(game.state, 'right');
        if (game.state.phase === 'running') {
          const interval = coilTickSeconds(game.state.score);
          current.coilTime += Math.min(delta, 0.1);
          if (current.coilTime >= interval) {
            current.coilTime -= interval;
            const score = game.state.score;
            game.state = stepCoil(game.state);
            if (game.state.phase === 'over') playSfx('crash');
            else if (game.state.score > score) playSfx('score');
          }
        }
      } else {
        for (const input of inputs) {
          if (input.kind === 'direction') game.state = moveMineCursor(game.state, input.direction);
          else if (input.kind === 'flag' || input.kind === 'action') game.state = playMine(game.state, game.state.selected, input.kind === 'flag');
          else if (input.kind === 'screen') {
            const point = pick(input, camera, gl.domElement);
            const index = point && positionToMine(point.x, point.y);
            if (index !== null) game.state = playMine(game.state, index, input.flag);
          }
        }
        if (game.state !== previous) {
          if (game.state.phase === 'over' && previous.phase !== 'over') playSfx('crash');
          else if (game.state.phase === 'win' && previous.phase !== 'win') playSfx('score');
          updateHud(game, locale, false);
        }
      }
      if (game.id === 'runner') {
        if (game.state.phase !== previous.phase || ('score' in previous && game.state.score !== previous.score)) {
          current.dirty = true;
          updateHud(game, locale, false);
        }
      } else if (game.state !== previous) {
        current.dirty = true;
        if (game.id === 'coil') updateHud(game, locale, false);
      }
    }

    current.drawTime += delta;
    const runnerAnimating = game.id === 'runner' && !current.paused &&
      (game.state.phase === 'running' || (game.state.phase === 'ready' && ambientMotion));
    if (!current.dirty && !(runnerAnimating && current.drawTime >= 1 / 30)) return;
    const { best } = usePortfolioStore.getState().arcadeHud;
    if (game.id === 'runner') drawPacketRunner(ctx, game.state, best, locale, current.paused);
    else if (game.id === 'coil') drawCoil(ctx, game.state, best, locale, current.paused);
    else drawMines(ctx, game.state, locale);
    surface.texture.needsUpdate = true;
    current.dirty = false;
    current.drawTime = 0;
  });

  return null;
}
