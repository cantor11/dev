import type { Locale } from '@/data/portfolioData';

interface MailDispatchAnimationProps {
  mode: 'sent' | 'draft';
  locale: Locale;
}

const BADGE = {
  es: { sent: 'DISPATCH · ENVIADO', draft: 'DISPATCH · LISTO' },
  en: { sent: 'DISPATCH · SENT', draft: 'DISPATCH · READY' },
} as const;

/**
 * Lightweight architectural blueprint paper-plane animation shown when a
 * contact message is sent (2D) or prepared/handed off (2D fallback & 3D).
 * Pure SVG + CSS (transform, opacity, stroke-dashoffset, offset-path) with a
 * static settled final state under reduced motion.
 */
export function MailDispatchAnimation({ mode, locale }: MailDispatchAnimationProps) {
  return (
    <div
      aria-hidden="true"
      className="mail-dispatch relative overflow-hidden rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]"
    >
      <div className="mail-dispatch__grid pointer-events-none absolute inset-0" />
      <span className="pointer-events-none absolute top-2 left-3 font-mono text-[10px] tracking-[0.08em] text-[var(--text-secondary)]">
        {BADGE[locale][mode]}
      </span>
      <svg
        viewBox="0 0 420 76"
        className="relative block h-[76px] w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Origin marker */}
        <circle cx="28" cy="52" r="5" className="mail-dispatch__origin-ring" />
        <circle cx="28" cy="52" r="2.2" className="mail-dispatch__origin-dot" />

        {/* Architectural blueprint guide arc + animated copper flight trail */}
        <path
          d="M 28 52 C 114 52, 162 12, 238 26 S 332 48, 384 24"
          className="mail-dispatch__guide"
        />
        <path
          d="M 28 52 C 114 52, 162 12, 238 26 S 332 48, 384 24"
          pathLength={100}
          className="mail-dispatch__trail"
        />

        {/* Destination arrival ripple + verified node */}
        <circle cx="384" cy="24" r="10" className="mail-dispatch__ripple" />
        <circle cx="384" cy="24" r="5.5" className="mail-dispatch__target" />
        <path d="M 381.4 24.2 L 383.3 26.1 L 387 22.1" className="mail-dispatch__check" />

        {/* Folded architectural paper plane following the flight curve */}
        <g className="mail-dispatch__plane">
          <path d="M -13 -7.5 L 15 0 L -13 7.5 L -7.5 0 Z" className="mail-dispatch__wing" />
          <path d="M -7.5 0 L 15 0" className="mail-dispatch__crease" />
          <path d="M -7.5 0 L -4.5 5.2" className="mail-dispatch__crease" />
        </g>
      </svg>
    </div>
  );
}
