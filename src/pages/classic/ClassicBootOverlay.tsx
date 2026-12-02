import { useCallback, useEffect, useRef, useState } from 'react';
import '@/pages/classic/classicBoot.css';
import { playSfx } from '@/audio/sfx';
import {
  ASCII_EXIT_MS,
  ASCII_FINALE_MS,
  ASCII_FPS,
  BOOT_LOAD_MS,
  CLI_BOOT_STEPS,
  bootPercentAt,
  formatAsciiBar,
  renderAsciiFinale,
  renderStandbyFrame,
  spinnerAt,
} from '@/pages/classic/asciiBootEngine';

type BootPhase = 'boot' | 'finale' | 'leaving';

interface ClassicBootOverlayProps {
  /** True once the lazy ClassicPage chunk has resolved in parallel. */
  chunkReady: boolean;
  /** Called after exit transition finishes (or immediately on user skip). */
  onComplete: () => void;
}

const STANDBY_FRAME = renderStandbyFrame();

/**
 * Full-screen CLI boot transition into the 2D Classic portfolio.
 * Always rendered in static English to mirror a real system shell regardless of
 * active site locale. Finishes with a deterministic pure 7-bit ASCII 3D-to-JC
 * animation driven at 24fps directly on `<pre>.textContent` (zero per-frame React renders).
 */
export function ClassicBootOverlay({ chunkReady, onComplete }: ClassicBootOverlayProps) {
  const [phase, setPhase] = useState<BootPhase>('boot');
  const [percent, setPercent] = useState(0);
  const [spinner, setSpinner] = useState('|');
  const [settledAscii, setSettledAscii] = useState(false);

  const asciiRef = useRef<HTMLPreElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const chunkReadyRef = useRef(chunkReady);
  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const lastStepSfxRef = useRef(-1);

  useEffect(() => {
    chunkReadyRef.current = chunkReady;
  }, [chunkReady]);

  const finishSoon = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase('leaving');
    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, ASCII_EXIT_MS);
  }, [onComplete]);

  useEffect(
    () => () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    },
    [],
  );

  // Move focus into the overlay skip control so keyboard users can bypass at any moment
  useEffect(() => {
    skipBtnRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        finishSoon();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishSoon]);

  // Main timeline: Phase 1 (CLI boot 0..100%) -> Phase 2 (pure ASCII 3D cube -> JC lockup) -> exit
  useEffect(() => {
    let frameId = 0;
    let bootStart = 0;
    let finaleStart: number | null = null;
    let lastAsciiDraw = 0;
    let lastPercent = -1;
    let lastSpinner = '';
    const frameInterval = 1000 / ASCII_FPS;

    if (asciiRef.current) {
      asciiRef.current.textContent = STANDBY_FRAME;
    }

    const tick = (now: number) => {
      if (finishedRef.current) return;
      if (bootStart === 0) bootStart = now;

      if (finaleStart === null) {
        const elapsed = now - bootStart;
        const pct = bootPercentAt(elapsed, chunkReadyRef.current);
        const spin = spinnerAt(elapsed);

        if (pct !== lastPercent) {
          lastPercent = pct;
          setPercent(pct);

          const completedCount = CLI_BOOT_STEPS.filter((step) => pct >= Math.round(step.threshold * 100)).length;
          if (completedCount > lastStepSfxRef.current) {
            lastStepSfxRef.current = completedCount;
            playSfx('type');
          }
        }
        if (spin !== lastSpinner) {
          lastSpinner = spin;
          setSpinner(spin);
        }

        if (pct >= 100 && elapsed >= BOOT_LOAD_MS && chunkReadyRef.current) {
          finaleStart = now;
          lastAsciiDraw = 0;
          setPhase('finale');
          playSfx('select');
          if (asciiRef.current) {
            asciiRef.current.textContent = renderAsciiFinale(0);
          }
        }

        frameId = window.requestAnimationFrame(tick);
        return;
      }

      const finaleElapsed = now - finaleStart;
      if (finaleElapsed >= ASCII_FINALE_MS) {
        if (asciiRef.current) {
          asciiRef.current.textContent = renderAsciiFinale(ASCII_FINALE_MS);
        }
        setSettledAscii(true);
        finishSoon();
        return;
      }

      if (now - lastAsciiDraw >= frameInterval) {
        lastAsciiDraw = now;
        if (asciiRef.current) {
          asciiRef.current.textContent = renderAsciiFinale(finaleElapsed);
        }
        if (finaleElapsed / ASCII_FINALE_MS >= 0.82) {
          setSettledAscii(true);
        }
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [finishSoon]);

  const bar = formatAsciiBar(percent, 24);
  const progressUnit = percent / 100;

  return (
    <div
      data-boot-overlay=""
      data-phase={phase}
      data-percent={percent}
      className="theme-graphite classic-boot fixed inset-0 z-50 flex items-center justify-center px-4 py-6 text-[var(--text-primary)]"
    >
      <p role="status" className="sr-only">
        {phase === 'leaving'
          ? '2D workspace ready'
          : phase === 'finale'
            ? 'Boot complete, entering 2D workspace'
            : 'Booting 2D classic workspace'}
      </p>

      <div className="classic-boot__window">
        <div className="classic-boot__bar">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="classic-boot__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <p className="classic-boot__title">jc-os@tty0: ~/portfolio-2d</p>
          </div>
          <button
            ref={skipBtnRef}
            type="button"
            onClick={finishSoon}
            aria-label="Skip boot animation"
            className="classic-boot__skip studio-press shrink-0"
          >
            [ ESC / skip ]
          </button>
        </div>

        <div className="classic-boot__body">
          <div className="classic-boot__logs space-y-1 text-[11px] leading-relaxed sm:text-xs">
            <p className="text-[var(--text-secondary)]">JC-STUDIO/OS v2.6.0 (tty0) --profile=2d-classic</p>
            <p className="text-[var(--accent-primary)]">junior@portfolio:~$ ./boot-classic --2d --ascii</p>

            <ul className="mt-2 space-y-0.5" aria-hidden="true">
              {CLI_BOOT_STEPS.map((step, index) => {
                const prevThreshold = index === 0 ? 0 : CLI_BOOT_STEPS[index - 1].threshold;
                const isDone = progressUnit >= step.threshold || phase !== 'boot';
                const isActive = !isDone && progressUnit >= prevThreshold;
                if (!isDone && !isActive) return null;

                return (
                  <li key={step.id} className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 truncate">
                      {isDone ? (
                        <span className="whitespace-pre text-[var(--status-ok)]">[ OK ]</span>
                      ) : (
                        <span className="whitespace-pre text-[var(--accent-primary)]">[  {spinner} ]</span>
                      )}{' '}
                      <span className="text-[var(--text-primary)]">{step.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                      {isDone ? step.metric : '...'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Booting 2D classic workspace"
            className="classic-boot__progress"
          >
            <span aria-hidden="true" className="min-w-0 overflow-hidden text-ellipsis">
              <span className="text-[var(--text-secondary)]">BOOT [</span>
              <span className="text-[var(--accent-primary)]">{bar.filled}</span>
              <span className="classic-boot__bar-empty">{bar.empty}</span>
              <span className="text-[var(--text-secondary)]">]</span>
            </span>
            <span className="shrink-0 tabular-nums text-[var(--text-primary)]">
              {String(percent).padStart(3, ' ')}%
            </span>
          </div>

          <div className="classic-boot__ascii-wrap">
            <pre
              ref={asciiRef}
              aria-hidden="true"
              data-settled={settledAscii ? 'true' : 'false'}
              className="classic-boot__ascii"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
