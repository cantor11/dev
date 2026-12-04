import '@/styles/arcade.css';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flag, RotateCcw, X } from 'lucide-react';
import { DIRECTION_KEYS, GAME_COPY, GAME_IDS, queueArcadeInput, type ArcadeGameId } from '@/games/deskArcade/games';
import { MINE_COUNT, SAFE_TILES } from '@/games/deskArcade/mines';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const COPY = {
  es: {
    title: 'Arcade del PC',
    choose: 'Elegir juego',
    exit: 'Salir del PC',
    retry: 'Reiniciar',
    resume: 'Continuar',
    pause: 'Pausar partida',
    best: 'Mejor',
    flags: 'Banderas',
    flagMode: 'Modo bandera',
    hints: {
      runner: 'Espacio o toque para volar.',
      mines: 'Toca una casilla. Con teclado, usa flechas, Espacio para abrir y F para marcar.',
      coil: 'Recoge las cargas sin tocar los bordes ni el cable. Usa las flechas.',
    },
    status: { ready: 'Listo', running: 'En juego', paused: 'En pausa', over: 'Fin de partida', win: 'Partida ganada' },
    directions: { left: 'Izquierda', up: 'Arriba', down: 'Abajo', right: 'Derecha' },
    steer: 'Dirección',
  },
  en: {
    title: 'Desk Arcade',
    choose: 'Choose a game',
    exit: 'Exit the PC',
    retry: 'Restart',
    resume: 'Resume',
    pause: 'Pause game',
    best: 'Best',
    flags: 'Flags',
    flagMode: 'Flag mode',
    hints: {
      runner: 'Press Space or tap to fly.',
      mines: 'Tap a tile. On a keyboard, use the arrows, Space to reveal and F to flag.',
      coil: 'Collect charges and avoid the edges and your cable. Use the arrow keys.',
    },
    status: { ready: 'Ready', running: 'In play', paused: 'Paused', over: 'Game over', win: 'You won' },
    directions: { left: 'Left', up: 'Up', down: 'Down', right: 'Right' },
    steer: 'Direction',
  },
} as const;

const DIRECTION_BUTTONS = [
  ['left', ArrowLeft], ['up', ArrowUp], ['down', ArrowDown], ['right', ArrowRight],
] as const;

export function ArcadeOverlay() {
  const active = usePortfolioStore((s) => s.arcadeActive);
  const game = usePortfolioStore((s) => s.arcadeGame);
  const hud = usePortfolioStore((s) => s.arcadeHud);
  const locale = usePortfolioStore((s) => s.locale);
  const exitArcade = usePortfolioStore((s) => s.exitArcade);
  const select = usePortfolioStore((s) => s.selectArcadeGame);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const firstGameRef = useRef<HTMLButtonElement>(null);
  const [flagMode, setFlagMode] = useState(false);
  const t = COPY[locale];

  const choose = (id: ArcadeGameId | null) => {
    setFlagMode(false);
    select(id);
  };

  useEffect(() => {
    if (!active) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      requestAnimationFrame(() => {
        if (usePortfolioStore.getState().arcadeActive) return;
        (document.getElementById('arcade-launch') ?? opener)?.focus({ preventScroll: true });
      });
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    if (!game) setFlagMode(false);
    (game ? surfaceRef.current : firstGameRef.current)?.focus({ preventScroll: true });
  }, [active, game]);

  useEffect(() => {
    if (!active) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key === 'escape' && !(event.target instanceof HTMLElement && event.target.closest('dialog'))) {
        event.preventDefault();
        if (game) {
          setFlagMode(false);
          select(null);
        } else exitArcade();
        return;
      }
      if (!game) {
        const id = GAME_IDS[Number(key) - 1];
        const target = event.target;
        const inArcade = target === surfaceRef.current || (target instanceof HTMLElement && target.closest('.desk-arcade'));
        if (id && inArcade && !event.repeat && usePortfolioStore.getState().keyboardShortcuts) {
          event.preventDefault();
          select(id);
        }
        return;
      }
      if (event.target !== surfaceRef.current) return;

      const direction = DIRECTION_KEYS[key];
      if (direction && game !== 'runner') {
        event.preventDefault();
        if (!event.repeat || game === 'mines') queueArcadeInput({ kind: 'direction', direction });
      } else if (key === ' ' || key === 'enter' || (game === 'runner' && direction === 'up')) {
        event.preventDefault();
        if (!event.repeat) {
          const phase = usePortfolioStore.getState().arcadeHud.phase;
          queueArcadeInput({ kind: game !== 'runner' && (phase === 'over' || phase === 'win') ? 'restart' : 'action' });
        }
      } else if (key === 'f' && game === 'mines') {
        event.preventDefault();
        if (!event.repeat) queueArcadeInput({ kind: 'flag' });
      } else if (key === 'p' && game !== 'mines') {
        event.preventDefault();
        if (!event.repeat) queueArcadeInput({ kind: 'pause' });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [active, game, exitArcade, select]);

  if (!active) return null;

  const restart = () => {
    setFlagMode(false);
    queueArcadeInput({ kind: 'restart' });
    surfaceRef.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <div
        ref={surfaceRef}
        tabIndex={-1}
        role="application"
        aria-label={game ? GAME_COPY[locale][game].name : t.title}
        aria-describedby={game ? 'arcade-controls-hint' : undefined}
        className="arcade-surface fixed inset-0 z-20 touch-none"
        onPointerDown={(event) => {
          if (event.button !== 0 && !(event.button === 2 && game === 'mines')) return;
          event.preventDefault();
          surfaceRef.current?.focus({ preventScroll: true });
          queueArcadeInput({ kind: 'screen', x: event.clientX, y: event.clientY, flag: flagMode || event.button === 2 });
        }}
        onContextMenu={(event) => { if (game === 'mines') event.preventDefault(); }}
      />

      <div className="hud-safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40">
        <section aria-label={t.title} className="desk-arcade studio-surface pointer-events-auto mx-auto max-w-5xl">
          <div className="desk-arcade__top">
            <div>
              <h2>{game ? GAME_COPY[locale][game].name : t.choose}</h2>
              {game && (
                <p className="desk-arcade__readout">
                  {game === 'mines' ? `${hud.score}/${SAFE_TILES} · ${t.flags} ${hud.flags ?? 0}/${MINE_COUNT}`
                    : `${String(hud.score).padStart(3, '0')} · ${t.best} ${String(hud.best).padStart(3, '0')}`}
                  <span aria-live="polite"> · {t.status[hud.phase]}</span>
                </p>
              )}
            </div>
            <div className="desk-arcade__buttons">
              {game && <button type="button" className="studio-control" onClick={() => choose(null)}>{t.choose}</button>}
              <button type="button" className="studio-control" onClick={exitArcade}>
                <X size={14} aria-hidden="true" /> {t.exit}
              </button>
            </div>
          </div>

          {game ? (
            <div className="desk-arcade__controls">
              <div className="desk-arcade__hint">
                <p id="arcade-controls-hint">{t.hints[game]}</p>
                {game === 'mines' && <p aria-live="polite">{hud.cell}</p>}
              </div>
              <div className="desk-arcade__buttons">
                {game === 'coil' && (
                  <div className="desk-arcade__buttons" role="group" aria-label={t.steer}>
                    {DIRECTION_BUTTONS.map(([direction, Icon]) => (
                      <button key={direction} type="button" className="studio-control desk-arcade__icon"
                        aria-label={t.directions[direction]} onClick={() => {
                          queueArcadeInput({ kind: 'direction', direction });
                          surfaceRef.current?.focus({ preventScroll: true });
                        }}>
                        <Icon size={17} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
                {game === 'mines' && (
                  <button type="button" className="studio-control" aria-pressed={flagMode} onClick={() => setFlagMode(!flagMode)}>
                    <Flag size={14} aria-hidden="true" /> {t.flagMode}
                  </button>
                )}
                {game !== 'mines' && (hud.phase === 'running' || hud.phase === 'paused') && (
                  <button type="button" className="studio-control" onClick={() => {
                    queueArcadeInput({ kind: 'pause' });
                    surfaceRef.current?.focus({ preventScroll: true });
                  }}>
                    {hud.phase === 'paused' ? t.resume : t.pause}
                  </button>
                )}
                <button type="button" className="studio-control desk-arcade__icon"
                  aria-label={t.retry} title={t.retry} onClick={restart}>
                  <RotateCcw size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="desk-arcade__menu">
              {GAME_IDS.map((id, index) => (
                <button ref={index === 0 ? firstGameRef : undefined} key={id} type="button"
                  data-game={id} className="studio-control" onClick={() => choose(id)}>
                  <span aria-hidden="true" className="desk-arcade__slot">{index + 1}</span>
                  <span>
                    <strong>{GAME_COPY[locale][id].name}</strong>
                    <small>{GAME_COPY[locale][id].detail}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
