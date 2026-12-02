import { useCallback, useEffect, useRef, useState } from 'react';
import '@/pages/classic/classicBoot.css';
import { playSfx } from '@/audio/sfx';
import {
  ASCII_EXIT_MS,
  ASCII_FINALE_MS,
  ASCII_FPS,
  type AsciiDualFrame,
  BOOT_LOAD_MS,
  CLI_BOOT_STEPS,
  type GridProfile,
  bootPercentAt,
  formatAsciiBar,
  renderAsciiBootLive,
  renderAsciiFinale,
  spinnerAt,
} from '@/pages/classic/asciiBootEngine';

type BootPhase = 'boot' | 'finale' | 'leaving';

interface ClassicBootOverlayProps {
  /** True once the lazy ClassicPage chunk has resolved in parallel. */
  chunkReady: boolean;
  /** Called after exit transition finishes (or immediately on user skip). */
  onComplete: () => void;
}

function detectGridProfile(): GridProfile {
  return typeof window !== 'undefined' && window.innerWidth < 640 ? 'mobile' : 'desktop';
}

/**
 * Panoramic CLI boot + dual-layer pure 7-bit ASCII 3-Act transition into ClassicPage:
 * - Act I (`boot`): parallel English module stream + live 3D gyroscope & dual copper orbital rings
 * - Act II (`finale`): overdrive spin -> radial copper shockwave -> monumental JC // JUNIOR CANTOR stage
 * - Act III (`leaving`): architectural shutter wipe revealing ClassicPage underneath
 */
export function ClassicBootOverlay({ chunkReady, onComplete }: ClassicBootOverlayProps) {
  const [phase, setPhase] = useState<BootPhase>('boot');
  const [percent, setPercent] = useState(0);
  const [spinner, setSpinner] = useState('|');
  const [settledAscii, setSettledAscii] = useState(false);
  const [profile, setProfile] = useState<GridProfile>(detectGridProfile);

  const baseRef = useRef<HTMLPreElement>(null);
  const accentRef = useRef<HTMLPreElement>(null);
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const chunkReadyRef = useRef(chunkReady);
  const profileRef = useRef<GridProfile>(profile);
  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const lastStepSfxRef = useRef(-1);
  const shockwaveSfxRef = useRef(false);

  useEffect(() => {
    chunkReadyRef.current = chunkReady;
  }, [chunkReady]);

  useEffect(() => {
    const onResize = () => {
      const next = detectGridProfile();
      profileRef.current = next;
      setProfile(next);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const paintDual = useCallback((frame: AsciiDualFrame) => {
    if (baseRef.current) baseRef.current.textContent = frame.base;
    if (accentRef.current) accentRef.current.textContent = frame.accent;
  }, []);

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

  // 30fps loop driving both Act I (live iris + 3D gyro) and Act II (shockwave -> JC banner)
  useEffect(() => {
    let frameId = 0;
    let bootStart = 0;
    let finaleStart: number | null = null;
    let lastAsciiDraw = 0;
    let lastPercent = -1;
    let lastSpinner = '';
    const frameInterval = 1000 / ASCII_FPS;

    paintDual(renderAsciiBootLive(0, 0, profileRef.current));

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

        if (now - lastAsciiDraw >= frameInterval) {
          lastAsciiDraw = now;
          paintDual(renderAsciiBootLive(elapsed, pct, profileRef.current));
        }

        if (pct >= 100 && elapsed >= BOOT_LOAD_MS && chunkReadyRef.current) {
          finaleStart = now;
          lastAsciiDraw = 0;
          setPhase('finale');
          playSfx('select');
          paintDual(renderAsciiFinale(0, profileRef.current, elapsed));
        }

        frameId = window.requestAnimationFrame(tick);
        return;
      }

      const finaleElapsed = now - finaleStart;
      const bootTotal = finaleStart - bootStart;

      if (finaleElapsed >= ASCII_FINALE_MS) {
        paintDual(renderAsciiFinale(ASCII_FINALE_MS, profileRef.current, bootTotal));
        setSettledAscii(true);
        finishSoon();
        return;
      }

      if (now - lastAsciiDraw >= frameInterval) {
        lastAsciiDraw = now;
        paintDual(renderAsciiFinale(finaleElapsed, profileRef.current, bootTotal));
        const unit = finaleElapsed / ASCII_FINALE_MS;
        if (unit >= 0.34 && !shockwaveSfxRef.current) {
          shockwaveSfxRef.current = true;
          playSfx('open');
        }
        if (unit >= 0.72) {
          setSettledAscii(true);
        }
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [finishSoon, paintDual]);

  const bar = formatAsciiBar(percent, profile === 'mobile' ? 22 : 36);
  const progressUnit = percent / 100;

  return (
    <div
      data-boot-overlay=""
      data-phase={phase}
      data-percent={percent}
      data-profile={profile}
      className="theme-graphite classic-boot fixed inset-0 z-50 flex items-center justify-center px-3 py-4 sm:px-6 sm:py-6 text-[var(--text-primary)]"
    >
      <p role="status" className="sr-only">
        {phase === 'leaving'
          ? '2D workspace ready'
          : phase === 'finale'
            ? 'Boot complete, entering 2D workspace'
            : 'Booting 2D classic workspace'}
      </p>

      <div className="classic-boot__frame">
        <span aria-hidden="true" className="classic-boot__crop classic-boot__crop--tl" />
        <span aria-hidden="true" className="classic-boot__crop classic-boot__crop--tr" />
        <span aria-hidden="true" className="classic-boot__crop classic-boot__crop--bl" />
        <span aria-hidden="true" className="classic-boot__crop classic-boot__crop--br" />

        <div className="classic-boot__window">
          <div className="classic-boot__bar">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="classic-boot__dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <p className="classic-boot__title">jc-os@tty0: ~/portfolio-2d --stage=panoramic</p>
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
            <div className="classic-boot__logs text-[11px] leading-relaxed sm:text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[var(--accent-primary)]">junior@portfolio:~$ ./boot-classic --2d --ascii</p>
                <p className="hidden text-[11px] text-[var(--text-secondary)] sm:block">
                  JC-STUDIO/OS v2.6.0 (tty0) // DUAL-LAYER 7-BIT
                </p>
              </div>

              <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-2" aria-hidden="true">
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
                <span className="text-[var(--text-secondary)]">SYS.BOOT [</span>
                <span className="text-[var(--accent-primary)]">{bar.filled}</span>
                <span className="classic-boot__bar-empty">{bar.empty}</span>
                <span className="text-[var(--text-secondary)]">]</span>
              </span>
              <span className="shrink-0 tabular-nums text-[var(--text-primary)]">
                {String(percent).padStart(3, ' ')}%
              </span>
            </div>

            <div className="classic-boot__ascii-wrap">
              <div className="classic-boot__stage" data-settled={settledAscii ? 'true' : 'false'}>
                <pre
                  ref={baseRef}
                  aria-hidden="true"
                  data-ascii-base=""
                  className="classic-boot__ascii classic-boot__ascii--base"
                />
                <pre
                  ref={accentRef}
                  aria-hidden="true"
                  data-ascii-accent=""
                  className="classic-boot__ascii classic-boot__ascii--accent"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
