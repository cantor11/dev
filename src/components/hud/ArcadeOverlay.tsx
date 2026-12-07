import '@/styles/arcade.css';
import { type CSSProperties, type RefObject, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MinesGame } from '@/games/deskArcade/MinesGame';
import { RelayGame } from '@/games/deskArcade/RelayGame';
import { GAME_COPY, GAME_IDS, type ArcadeGameId } from '@/games/deskArcade/games';
import { sprite } from '@/games/deskArcade/pixels';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const RunnerGame = lazy(() => import('@/games/deskArcade/RunnerGame').then(({ RunnerGame }) => ({ default: RunnerGame })));

function ArcadeSprite({ game }: { game: ArcadeGameId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) sprite(ctx, game, 20, 14, 2, game === 'runner');
  }, [game]);
  return <canvas ref={canvas} width={40} height={28} aria-hidden="true" />;
}

export function ArcadeOverlay({ stage }: { stage: RefObject<HTMLElement | null> }) {
  const bounds = usePortfolioStore((s) => s.arcadeBounds);
  const locale = usePortfolioStore((s) => s.locale);
  const exit = usePortfolioStore((s) => s.exitArcade);
  const [game, setGame] = useState<ArcadeGameId | null>(null);
  const [attempt, setAttempt] = useState(0);
  const first = useRef<HTMLButtonElement>(null);
  const es = locale === 'es';
  const ready = bounds !== null;
  const zoom = game ? bounds?.gameScale ?? 1 : 1;

  useLayoutEffect(() => {
    const canvasStage = stage.current;
    if (!canvasStage || !bounds) return;
    canvasStage.style.transformOrigin = `${bounds.left + bounds.width / 2}px ${bounds.top + bounds.height / 2}px`;
    canvasStage.style.setProperty('--arcade-zoom', String(zoom));
    return () => { canvasStage.style.removeProperty('--arcade-zoom'); };
  }, [bounds, stage, zoom]);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      requestAnimationFrame(() => {
        const state = usePortfolioStore.getState();
        if (state.arcadeActive || state.isTransitioning || state.selectedNodeId || state.appPhase !== 'world') return;
        (document.getElementById('arcade-launch') ?? opener)?.focus({ preventScroll: true });
      });
    };
  }, []);

  useLayoutEffect(() => {
    if (ready && !game) first.current?.focus({ preventScroll: true });
  }, [ready, game]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== 'Escape' ||
        document.querySelector('dialog[open], .settings-panel[data-open="true"], #portfolio-station-nav[data-open="true"]')) return;
      event.preventDefault();
      if (game) setGame(null);
      else exit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exit, game]);

  if (!bounds) return null;

  const monitorStyle = {
    '--screen-left': `${bounds.left}px`, '--screen-top': `${bounds.top}px`,
    '--screen-width': `${bounds.width}px`, '--screen-height': `${bounds.height}px`,
  } as CSSProperties;
  const props = { locale, onMenu: () => setGame(null), onRestart: () => setAttempt((value) => value + 1) };

  return (
    <section aria-label={es ? 'Arcade del PC' : 'Desk Arcade'} className="arcade-display" data-game={game ?? 'menu'}
      data-expanded={bounds.expanded || undefined} style={monitorStyle}>
      {game === 'runner' ? (
        <Suspense fallback={<p role="status" className="arcade-menu">{es ? 'Cargando Packet Runner…' : 'Loading Packet Runner…'}</p>}>
          <RunnerGame key={attempt} {...props} />
        </Suspense>
      )
        : game === 'mines' ? <MinesGame key={attempt} {...props} />
          : game === 'relay' ? <RelayGame key={attempt} {...props} /> : null}
      <div className="arcade-menu" hidden={game !== null}>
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
      </div>
    </section>
  );
}
