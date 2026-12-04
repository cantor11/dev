import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { ArcadeToolbar, type GameProps } from './ArcadeToolbar';
import { DIRECTION_KEYS } from './games';
import { createMines, MINE_COLS, MINE_COUNT, moveMineCursor, playMine, SAFE_TILES } from './mines';

export function MinesGame(props: GameProps) {
  const es = props.locale === 'es';
  const [state, setState] = useState(() => createMines(Date.now() >>> 0));
  const [flag, setFlag] = useState(false);
  const tiles = useRef<Array<HTMLButtonElement | null>>([]);
  const cleared = state.tiles.filter((tile) => tile.mark === 'open' && !tile.mine).length;
  const flags = state.tiles.filter((tile) => tile.mark === 'flag').length;
  const finished = state.phase === 'over' || state.phase === 'win';

  useEffect(() => { tiles.current[0]?.focus({ preventScroll: true }); }, []);

  const play = (index: number, flagging = flag) => {
    const next = playMine(state, index, flagging);
    if (next.phase !== state.phase && next.phase === 'over') playSfx('crash');
    else if (next.phase !== state.phase && next.phase === 'win') playSfx('score');
    setState(next);
  };
  const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const direction = DIRECTION_KEYS[event.key.toLowerCase()];
    if (direction) {
      event.preventDefault();
      const next = moveMineCursor(state, direction);
      tiles.current[next.selected]?.focus({ preventScroll: true });
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      if (!event.repeat) play(state.selected, true);
    }
  };
  const status = state.phase === 'over' ? (es ? 'Relé averiado' : 'Relay tripped')
    : state.phase === 'win' ? (es ? 'Tablero limpio' : 'Board cleared') : null;
  const hint = es ? 'Toca para abrir. Clic derecho o F para marcar.' : 'Tap to reveal. Right-click or press F to flag.';
  return (
    <>
      <ArcadeToolbar {...props} game="mines" />
      <div className="arcade-playfield arcade-mines">
        <div className="arcade-board" role="group" aria-label={es ? 'Tablero 8 por 8' : '8 by 8 board'}>
          {state.tiles.map((tile, index) => {
            const mine = state.phase === 'over' && tile.mine;
            const mark = mine ? 'mine' : tile.mark;
            const row = Math.floor(index / MINE_COLS) + 1;
            const col = index % MINE_COLS + 1;
            const position = es ? `Fila ${row}, columna ${col}` : `Row ${row}, column ${col}`;
            const clue = mark === 'mine' ? (es ? 'mina' : 'mine')
              : mark === 'open' ? (es ? `${tile.neighbors} minas cerca` : `${tile.neighbors} nearby mines`)
                : mark === 'flag' ? (es ? 'marcada' : 'flagged') : (es ? 'oculta' : 'hidden');
            return (
              <button key={index} ref={(element) => { tiles.current[index] = element; }} type="button"
                data-mark={mark} data-clue={tile.mark === 'open' ? tile.neighbors : undefined}
                tabIndex={index === state.selected ? 0 : -1}
                aria-label={`${position}: ${clue}`} aria-disabled={finished || undefined}
                onFocus={() => setState((previous) => previous.selected === index ? previous : { ...previous, selected: index })}
                onClick={() => play(index)}
                onKeyDown={handleKey}
                onContextMenu={(event) => { event.preventDefault(); play(index, true); }}>
                <span aria-hidden="true">{mine ? '×' : mark === 'flag' ? <Flag size={14} /> : mark === 'open' ? tile.neighbors || '' : ''}</span>
              </button>
            );
          })}
        </div>
        <div className="arcade-mine-controls">
          <p><span>{es ? 'Despejadas' : 'Cleared'}</span><strong>{cleared}/{SAFE_TILES}</strong></p>
          <p><span>{es ? 'Banderas' : 'Flags'}</span><strong>{flags}/{MINE_COUNT}</strong></p>
          <button type="button" aria-pressed={flag} disabled={finished} onClick={() => setFlag(!flag)}>
            <Flag size={14} aria-hidden="true" />{es ? 'Modo bandera' : 'Flag mode'}
          </button>
          <p aria-live="polite" className="arcade-mines-hint">{status ?? hint}</p>
        </div>
      </div>
    </>
  );
}
