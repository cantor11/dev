import { useEffect, useRef, useState } from 'react';
import { playSfx } from '@/audio/sfx';
import { createRunner, step, type RunnerPhase, type RunnerState } from '@/games/packetRunner/engine';
import { readSavedPreference } from '@/utils/preferences';
import { ArcadeToolbar, type GameProps } from './ArcadeToolbar';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './pixels';
import { createRunnerPainter } from './render';

const RECORD_KEY = 'jc-portfolio-packet-best';
const FRAME_SECONDS = 1 / 30;

function readBest(): number {
  const best = Number(readSavedPreference(RECORD_KEY));
  return Number.isFinite(best) && best > 0 ? Math.floor(best) : 0;
}

export function RunnerGame(props: GameProps) {
  const es = props.locale === 'es';
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const sim = useRef<RunnerState | null>(null);
  const painter = useRef<ReturnType<typeof createRunnerPainter> | null>(null);
  const flap = useRef(false);
  const [phase, setPhase] = useState<RunnerPhase>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const bestRef = useRef(best);
  const [paused, setPaused] = useState(false);
  const running = phase === 'running' && !paused;

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d', { alpha: false });
    if (ctx) painter.current = createRunnerPainter(ctx);
    sim.current = createRunner(Date.now() >>> 0);
    painter.current?.(sim.current);
    play.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!running) return;
    const onVisibility = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    let previous = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const dt = (now - previous) / 1000;
      if (dt >= FRAME_SECONDS && sim.current) {
        const prior = sim.current;
        // Keep the 30 Hz deadline aligned with the driver even on a 60 Hz display.
        previous = now - (dt % FRAME_SECONDS) * 1000;
        const result = step(prior, dt - dt % FRAME_SECONDS, { flap: flap.current });
        flap.current = false;
        sim.current = result.state;
        painter.current?.(result.state);
        result.events.forEach((event) => playSfx(event));
        if (result.state.score !== prior.score) {
          setScore(result.state.score);
          if (result.state.score > bestRef.current) {
            bestRef.current = result.state.score;
            setBest(result.state.score);
            try {
              localStorage.setItem(RECORD_KEY, String(result.state.score));
            } catch {
              // The record remains available for this visit.
            }
          }
        }
        if (result.state.phase === 'over') {
          setPhase('over');
          return;
        }
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      flap.current = false;
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [running]);

  const takeFlight = () => {
    if (paused) {
      setPaused(false);
      return;
    }
    if (phase === 'running') {
      flap.current = true;
      return;
    }
    const initial = phase === 'over' ? createRunner(Date.now() >>> 0) : sim.current;
    if (!initial) return;
    sim.current = step(initial, 0, { flap: true }).state;
    setScore(0);
    setPhase('running');
    playSfx('flap');
  };
  const action = paused ? (es ? 'Continuar' : 'Resume') : phase === 'ready'
    ? (es ? 'Jugar' : 'Play') : phase === 'over' ? (es ? 'Volver a jugar' : 'Play again') : (es ? 'Volar' : 'Flap');
  const label = paused ? (es ? 'En pausa' : 'Paused') : phase === 'over' ? (es ? 'Fin de partida' : 'Game over') : null;

  return (
    <>
      <ArcadeToolbar {...props} game="runner" paused={paused}
        onPause={phase === 'running' ? () => setPaused(!paused) : undefined}
        readout={`${String(score).padStart(3, '0')}  /  ${es ? 'Mejor' : 'Best'} ${String(best).padStart(3, '0')}`} />
      <div className="arcade-playfield arcade-runner">
        <button ref={play} type="button" className="arcade-flight" aria-label={action} onClick={takeFlight}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp') return;
            event.preventDefault();
            if (!event.repeat) takeFlight();
          }}>
          <canvas ref={canvas} width={SCREEN_WIDTH} height={SCREEN_HEIGHT} aria-hidden="true" />
          {!running && <span className="arcade-flight-message" aria-hidden="true">
            {label && <strong>{label}</strong>}
            <span>{action}</span>
          </span>}
        </button>
      </div>
    </>
  );
}
