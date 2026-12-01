import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { queueFlap } from '@/games/packetRunner/input';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const COPY = {
  es: {
    region: 'Packet Runner en el monitor del escritorio',
    title: 'Packet Runner',
    hint: 'Espacio, clic o toque para saltar · Esc para salir',
    exit: 'Salir del juego',
    records: 'registros',
    best: 'mejor',
    announce: {
      ready: 'Juego listo. Pulsa Espacio para enviar el paquete.',
      running: 'Paquete en camino.',
      over: (score: number) => `Pipeline detenido con ${score} registros.`,
      paused: 'Juego en pausa.',
    },
  },
  en: {
    region: 'Packet Runner on the desk monitor',
    title: 'Packet Runner',
    hint: 'Space, click or tap to jump · Esc to exit',
    exit: 'Exit game',
    records: 'records',
    best: 'best',
    announce: {
      ready: 'Game ready. Press Space to send the packet.',
      running: 'Packet on its way.',
      over: (score: number) => `Pipeline halted with ${score} records.`,
      paused: 'Game paused.',
    },
  },
} as const;

/** Elements that keep their own Space behaviour while the game is open. */
function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('button, a, input, textarea, select, [role="switch"], [role="radio"], dialog'));
}

/**
 * DOM layer for Packet Runner: captures taps over the stage, owns the
 * keyboard (Space or Up to jump, Escape to leave) and shows score and exit.
 */
export function ArcadeOverlay() {
  const active = usePortfolioStore((s) => s.arcadeActive);
  const hud = usePortfolioStore((s) => s.arcadeHud);
  const locale = usePortfolioStore((s) => s.locale);
  const exitArcade = usePortfolioStore((s) => s.exitArcade);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const t = COPY[locale];

  useEffect(() => {
    if (!active) return;
    const returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    surfaceRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        exitArcade();
        return;
      }
      const isJump = event.code === 'Space' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W';
      if (!isJump || isInteractiveTarget(event.target)) return;
      event.preventDefault();
      if (!event.repeat) queueFlap();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      // Back to the control that opened the game (if it is still on screen)
      const launcher = document.getElementById('arcade-launch');
      (launcher ?? returnFocusTo)?.focus({ preventScroll: true });
    };
  }, [active, exitArcade]);

  if (!active) return null;

  const announcement =
    hud.phase === 'over' ? t.announce.over(hud.score) : t.announce[hud.phase];

  return (
    <>
      <div
        ref={surfaceRef}
        tabIndex={-1}
        role="application"
        aria-label={t.region}
        className="fixed inset-0 z-20 cursor-pointer touch-none outline-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          queueFlap();
        }}
      />

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-5 sm:pb-4">
        <div className="studio-surface pointer-events-auto mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 rounded-[6px] px-3.5 py-2.5 sm:px-5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              <span className="mr-2 font-mono text-xs text-[var(--accent-primary)]">
                {String(hud.score).padStart(3, '0')} {t.records}
              </span>
              <span>{t.title}</span>
              <span className="ml-2 font-mono text-xs text-[var(--text-secondary)]">
                {t.best} {String(hud.best).padStart(3, '0')}
              </span>
            </p>
            <p className="truncate text-xs text-[var(--text-secondary)]">{t.hint}</p>
          </div>
          <button
            type="button"
            onClick={exitArcade}
            className="studio-control inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.exit}</span>
          </button>
        </div>
      </div>
    </>
  );
}
