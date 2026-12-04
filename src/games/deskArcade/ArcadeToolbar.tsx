import { ArrowLeft, RotateCcw } from 'lucide-react';
import { type Locale } from '@/data/portfolioData';
import { GAME_COPY, type ArcadeGameId } from './games';

export interface GameProps {
  locale: Locale;
  onMenu: () => void;
  onRestart: () => void;
}

export function ArcadeToolbar({ locale, game, readout, onMenu, onRestart, onPause, paused }: GameProps & {
  game: ArcadeGameId;
  readout?: string;
  onPause?: () => void;
  paused?: boolean;
}) {
  const es = locale === 'es';
  return (
    <header className="arcade-toolbar">
      <div>
        <h2>{GAME_COPY[locale][game].name}</h2>
        {readout && <p className="arcade-readout">{readout}</p>}
      </div>
      <div className="arcade-buttons">
        {onPause && <button type="button" onClick={onPause}>
          {paused ? (es ? 'Continuar' : 'Resume') : (es ? 'Pausar' : 'Pause')}
        </button>}
        <button type="button" onClick={onRestart} aria-label={es ? 'Reiniciar partida' : 'Restart game'}
          title={es ? 'Reiniciar partida' : 'Restart game'}>
          <RotateCcw size={15} aria-hidden="true" />
        </button>
        <button type="button" onClick={onMenu}>
          <ArrowLeft size={15} aria-hidden="true" />{es ? 'Juegos' : 'Games'}
        </button>
      </div>
    </header>
  );
}
