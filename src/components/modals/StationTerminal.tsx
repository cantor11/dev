import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import type { InteractiveNodeId, Locale } from '@/data/portfolioData';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import type { createAsciiScene } from './stationAscii';

const COMMANDS: Record<InteractiveNodeId, string> = {
  'workstation-hero': 'whoami --workspace',
  'uplanner-rack': './airflow-dag',
  'gss-mobile': './order-flow',
  'skills-core': './engineering-stack',
  'certifications-totem': './learning-path',
  'projects-web3d': './webgl-scene',
  'projects-data': './data-pipeline',
  'contact-terminal': './contact-channels',
};

let renderer: Promise<typeof createAsciiScene> | undefined;

function loadRenderer() {
  renderer ??= import('./stationAscii').then((module) => module.createAsciiScene).catch((error: unknown) => {
    renderer = undefined;
    throw error;
  });
  return renderer;
}

export function StationTerminal({ nodeId, locale, active }: {
  nodeId: InteractiveNodeId;
  locale: Locale;
  active: boolean;
}) {
  const outputRef = useRef<HTMLPreElement>(null);
  const playhead = useRef<number>();
  const [createScene, setCreateScene] = useState<typeof createAsciiScene>();
  const [unavailable, setUnavailable] = useState(false);
  const [playOverride, setPlayOverride] = useState<boolean>();
  const reducedMotion = usePrefersReducedMotion();
  const compact = useMediaQuery('(max-width: 767px), (max-height: 539px)');
  const quality = usePortfolioStore((state) => state.qualityPreset);
  const playing = playOverride ?? !reducedMotion;
  const fps = compact || quality === 'performance' ? 15 : 24;
  const es = locale === 'es';

  useEffect(() => {
    let mounted = true;
    loadRenderer().then((create) => {
      if (mounted) setCreateScene(() => create);
    }).catch(() => {
      if (mounted) setUnavailable(true);
    });
    return () => { mounted = false; };
  }, []);

  useLayoutEffect(() => {
    const output = outputRef.current;
    if (!active || !output || !createScene) return;

    const scene = createScene(nodeId, es);
    let elapsed = playhead.current ?? scene.posterMs;
    let previous = '';
    const paint = (elapsed: number) => {
      const frame = scene.frame(elapsed);
      if (frame !== previous) {
        output.textContent = frame;
        previous = frame;
      }
    };
    paint(elapsed);
    if (!playing) return;

    const frameBudget = 1000 / fps;
    let frameId = 0;
    let lastTick: number | undefined;
    let nextPaint = elapsed + frameBudget;

    const tick = (now: number) => {
      if (lastTick !== undefined) elapsed += now - lastTick;
      lastTick = now;
      if (elapsed >= nextPaint) {
        paint(elapsed);
        playhead.current = elapsed;
        nextPaint += frameBudget * (1 + Math.floor((elapsed - nextPaint) / frameBudget));
      }
      frameId = requestAnimationFrame(tick);
    };
    const syncVisibility = () => {
      cancelAnimationFrame(frameId);
      lastTick = undefined;
      if (!document.hidden) frameId = requestAnimationFrame(tick);
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [active, createScene, es, fps, nodeId, playing]);

  const buttonLabel = playing
    ? (es ? 'Pausar animación ASCII' : 'Pause ASCII animation')
    : (es ? 'Reproducir animación ASCII' : 'Play ASCII animation');
  const Icon = playing ? Pause : Play;

  return (
    <div className="station-terminal">
      <div className="station-terminal__prompt">
        <span aria-hidden="true" className="station-terminal__command font-mono">
          <span className="text-[var(--accent-primary)]">$</span> {COMMANDS[nodeId]}
        </span>
        {!unavailable && (
          <button
            type="button"
            aria-label={buttonLabel}
            title={buttonLabel}
            className="station-terminal__play rounded-[4px]"
            onClick={() => {
              playSfx('tick');
              setPlayOverride(!playing);
            }}
          >
            <Icon size={14} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="station-terminal__screen">
        <pre ref={outputRef} className="station-terminal__output font-mono" aria-hidden="true" />
        {unavailable && (
          <p className="station-terminal__unavailable text-xs">
            {es ? 'La animación no pudo cargarse.' : 'The animation could not load.'}
          </p>
        )}
      </div>
    </div>
  );
}
