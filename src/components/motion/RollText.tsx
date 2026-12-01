import type { CSSProperties } from 'react';

/**
 * Character rollover for call-to-action labels: on hover or focus of the
 * closest `.roll-host`, each letter rolls up to an identical copy, starting
 * from the centre of the word. Pure CSS (see `.roll-text` in index.css); the
 * readable label is a single sr-only string and reduced motion disables it.
 */
export function RollText({ text }: { text: string }) {
  const chars = Array.from(text);
  const centre = (chars.length - 1) / 2;
  return (
    <span className="roll-text">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="roll-text__line">
        {chars.map((char, i) => (
          <span
            key={i}
            className="roll-text__char"
            style={{ '--roll-delay': `${Math.round(Math.abs(i - centre) * 18)}ms` } as CSSProperties}
            data-char={char === ' ' ? ' ' : char}
          >
            {char === ' ' ? ' ' : char}
          </span>
        ))}
      </span>
    </span>
  );
}
