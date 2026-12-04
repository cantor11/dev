import '@/styles/arcade.css';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { MinesGame } from '@/games/deskArcade/MinesGame';
import { RelayGame } from '@/games/deskArcade/RelayGame';
import { RunnerGame } from '@/games/deskArcade/RunnerGame';
import { GAME_COPY, GAME_IDS, type ArcadeGameId } from '@/games/deskArcade/games';
import { sprite } from '@/games/deskArcade/pixels';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

function ArcadeSprite({ game }: { game: ArcadeGameId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) sprite(ctx, game, 20, 14, 2, game === 'runner');
  }, [game]);
  return <canvas ref={canvas} width={40} height={28} aria-hidden="true" />;
}

export function ArcadeOverlay() {
  const bounds = usePortfolioStore((s) => s.arcadeBounds);
  const locale = usePortfolioStore((s) => s.locale);
  const exit = usePortfolioStore((s) => s.exitArcade);
  const [game, setGame] = useState<ArcadeGameId | null>(null);
  const [attempt, setAttempt] = useState(0);
  const first = useRef<HTMLButtonElement>(null);
  const es = locale === 'es';
  const ready = bounds !== null;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      requestAnimationFrame(() => {
        if (usePortfolioStore.getState().arcadeActive) return;
        (document.getElementById('arcade-launch') ?? opener)?.focus({ preventScroll: true });
      });
    };
  }, []);

  useEffect(() => {
    if (ready && !game) first.current?.focus({ preventScroll: true });
  }, [ready, game]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== 'Escape' ||
        (event.target instanceof Element && event.target.closest('dialog'))) return;
      event.preventDefault();
      if (game) setGame(null);
      else exit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exit, game]);

  const monitorStyle = bounds ? {
    '--screen-left': `${bounds.left}px`, '--screen-top': `${bounds.top}px`,
    '--screen-width': `${bounds.width}px`, '--screen-height': `${bounds.height}px`,
  } as CSSProperties : undefined;
  const props = { locale, onMenu: () => setGame(null), onRestart: () => setAttempt((value) => value + 1) };

  return (
    <>
      {ready && (
        <section aria-label={es ? 'Arcade del PC' : 'Desk Arcade'} className="arcade-display" data-game={game ?? 'menu'}
          data-expanded={bounds.height < 275 ? 'true' : undefined} style={monitorStyle}>
          {game === 'runner' ? <RunnerGame key={attempt} {...props} />
            : game === 'mines' ? <MinesGame key={attempt} {...props} />
              : game === 'relay' ? <RelayGame key={attempt} {...props} />
                : <div className="arcade-menu">
                  <h2>{es ? 'Elige un juego' : 'Choose a game'}</h2>
                  <div className="arcade-menu-games">
                    {GAME_IDS.map((id, index) => (
                      <button key={id} type="button" data-cartridge={id} ref={index === 0 ? first : undefined}
                        onClick={() => setGame(id)}>
                        <ArcadeSprite game={id} />
                        <strong>{GAME_COPY[locale][id].name}</strong>
                        <small>{GAME_COPY[locale][id].detail}</small>
                      </button>
                    ))}
                  </div>
                </div>}
        </section>
      )}
      <div className="arcade-exit hud-safe-bottom">
        <button type="button" className="studio-control" onClick={exit}>
          <X size={16} aria-hidden="true" /> {es ? 'Salir del juego' : 'Exit the game'}
        </button>
      </div>
    </>
  );
}
