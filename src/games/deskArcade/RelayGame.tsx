import { useEffect, useRef, useState } from 'react';
import { playSfx } from '@/audio/sfx';
import { ArcadeToolbar, type GameProps } from './ArcadeToolbar';
import { DIRECTION_KEYS } from './games';
import { advanceRelay, createRelay, RELAY_COLS, RELAY_COUNT, RELAY_LIVES, relayDuration, type RelayState } from './relay';

export function RelayGame(props: GameProps) {
  const es = props.locale === 'es';
  const [state, setState] = useState<RelayState | null>(null);
  const [paused, setPaused] = useState(false);
  const grid = useRef<HTMLButtonElement[]>([]);
  const start = useRef<HTMLButtonElement>(null);
  const timer = useRef({ round: -1, remaining: 0 });
  const round = state?.round ?? -1;
  const duration = relayDuration(state?.score ?? 0);
  const running = Boolean(state?.lives);

  useEffect(() => { start.current?.focus({ preventScroll: true }); }, []);

  useEffect(() => {
    if (!running) return;
    const pauseWhenHidden = () => { if (document.hidden) setPaused(true); };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    if (timer.current.round !== round) timer.current = { round, remaining: duration };
    if (paused) return;
    const timing = timer.current;
    const startedAt = performance.now();
    const id = window.setTimeout(() => {
      setState((current) => current?.round === round ? advanceRelay(current, null) : current);
      playSfx('crash');
    }, timing.remaining);
    return () => {
      window.clearTimeout(id);
      timing.remaining = Math.max(0, timing.remaining - (performance.now() - startedAt));
    };
  }, [duration, paused, round, running]);

  const fire = (index: number) => {
    if (!state || !running || paused) return;
    setState((current) => current?.round === round ? advanceRelay(current, index) : current);
    playSfx(index === state.signal ? 'score' : 'crash');
  };
  const begin = () => {
    setState(createRelay(Date.now() >>> 0));
    setPaused(false);
    requestAnimationFrame(() => grid.current[0]?.focus({ preventScroll: true }));
  };
  const status = state ? paused ? (es ? 'En pausa' : 'Paused') : (es ? 'Sin fusibles' : 'No fuses left') : null;
  const action = paused ? (es ? 'Continuar' : 'Resume') : state ? (es ? 'Volver a jugar' : 'Play again') : (es ? 'Iniciar' : 'Start');
  const hint = es ? 'Toca el pulso verde. Evita los relés en fallo.' : 'Tap the green pulse. Avoid the faulty relays.';
  return (
    <>
      <ArcadeToolbar {...props} game="relay" paused={paused} onPause={running ? () => setPaused(!paused) : undefined}
        readout={`${es ? 'Puntos' : 'Score'} ${String(state?.score ?? 0).padStart(3, '0')}  /  ${es ? 'Fusibles' : 'Fuses'} ${state?.lives ?? RELAY_LIVES}`} />
      <div className="arcade-playfield arcade-relay">
        <div className="arcade-relay-clock" aria-hidden="true">
          {running && <div key={round} style={{ animationDuration: `${duration}ms`, animationPlayState: paused ? 'paused' : 'running' }} />}
        </div>
        <div className="arcade-relay-grid" role="group" aria-label={es ? 'Banco de relés' : 'Relay bank'}>
          {Array.from({ length: RELAY_COUNT }, (_, index) => {
            const signal = running && state?.signal === index;
            const fault = running && state?.fault === index;
            const kind = signal ? 'signal' : fault ? 'fault' : 'waiting';
            const position = es ? `Relé ${index + 1}` : `Relay ${index + 1}`;
            const type = signal ? (es ? 'pulso' : 'pulse') : fault ? (es ? 'fallo' : 'fault') : (es ? 'en espera' : 'waiting');
            return (
              <button type="button" key={index} ref={(element) => { if (element) grid.current[index] = element; }}
                data-target={kind} disabled={!running || paused} aria-label={`${position}, ${type}`}
                onClick={() => fire(index)}
                onKeyDown={(event) => {
                  const direction = DIRECTION_KEYS[event.key.toLowerCase()];
                  if (!direction) return;
                  event.preventDefault();
                  const dx = Number(direction === 'right') - Number(direction === 'left');
                  const dy = Number(direction === 'down') - Number(direction === 'up');
                  const col = Math.min(RELAY_COLS - 1, Math.max(0, index % RELAY_COLS + dx));
                  const row = Math.min(RELAY_COUNT / RELAY_COLS - 1, Math.max(0, Math.floor(index / RELAY_COLS) + dy));
                  grid.current[row * RELAY_COLS + col]?.focus({ preventScroll: true });
                }}>
                <span aria-hidden="true">{fault ? '×' : ''}</span>
              </button>
            );
          })}
        </div>
        {(!running || paused) && (
          <div className="arcade-relay-message">
            {status && <strong role="status">{status}</strong>}
            <p>{hint}</p>
            <button ref={start} type="button" onClick={paused ? () => setPaused(false) : begin}>{action}</button>
          </div>
        )}
        <p className="arcade-relay-hint">{hint}</p>
      </div>
    </>
  );
}
