import { type CSSProperties, type RefObject, useEffect, useRef } from 'react';
import { ArrowDown, Sparkles } from 'lucide-react';
import type { Locale } from '@/data/portfolioData';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { scrollWithin } from '@/utils/documentScroll';

const COPY = {
  es: {
    intro: 'Del problema al producto',
    hint: 'Sigue bajando',
    nodes: [
      { title: 'Idea', note: 'el problema real' },
      { title: 'Datos', note: 'ETL y modelos' },
      { title: 'Software', note: 'APIs y web' },
      { title: 'Producto', note: 'impacto medible' },
    ],
    title: 'Trabajemos juntos',
    lead: 'Si tu equipo necesita datos confiables, software sólido o una experiencia web que se recuerde, conversemos.',
    cta: 'Escríbeme',
    animate: 'Activar animación de scroll',
  },
  en: {
    intro: 'From problem to product',
    hint: 'Keep scrolling',
    nodes: [
      { title: 'Idea', note: 'the real problem' },
      { title: 'Data', note: 'ETL and models' },
      { title: 'Software', note: 'APIs and web' },
      { title: 'Product', note: 'measurable impact' },
    ],
    title: "Let's work together",
    lead: 'If your team needs reliable data, solid software or a web experience people remember, let us talk.',
    cta: 'Write to me',
    animate: 'Enable scroll animation',
  },
} as const;

/** Code fragments drifting in the foreground, each at its own parallax speed. */
const FLOATERS = [
  { text: 'airflow.DAG(...)', x: '6%', y: '18%', speed: 220 },
  { text: 'SELECT * FROM ventas', x: '74%', y: '14%', speed: 140 },
  { text: "@app.get('/')", x: '12%', y: '78%', speed: 300 },
  { text: 'new THREE.Scene()', x: '70%', y: '80%', speed: 260 },
  { text: 'pl.scan_parquet()', x: '84%', y: '46%', speed: 180 },
  { text: 'git push origin', x: '2%', y: '50%', speed: 120 },
];

const NODE_X = [90, 310, 530, 750];

interface WorkTogetherProps {
  locale: Locale;
  scrollerRef: RefObject<HTMLDivElement | null>;
  headingId: string;
}

/**
 * Scrollytelling before the contact form: a tall section whose stage stays
 * pinned while the reader scrolls. Scroll progress (0 to 1) is written to
 * `--p` once per frame and the CSS turns it into the story: a blueprint of
 * the work (idea, data, software, product) draws itself while grid and code
 * fragments move at different speeds (parallax), then "Let's work together"
 * takes the stage and the form follows. Only transform, opacity and the
 * stroke offset change. With reduced motion the section is a plain block
 * with everything already drawn.
 */
export function WorkTogether({ locale, scrollerRef, headingId }: WorkTogetherProps) {
  const t = COPY[locale];
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const setAmbientMotion = usePortfolioStore((s) => s.setAmbientMotion);

  useEffect(() => {
    const root = rootRef.current;
    const scroller = scrollerRef.current;
    if (!root || !scroller) return;
    if (reduced) {
      root.style.setProperty('--p', '1');
      return;
    }
    let frame = 0;
    let start = 0;
    let travel = 0;
    let previous = '';
    const update = () => {
      frame = 0;
      const progress = travel > 0 ? (scroller.scrollTop - start) / travel : 1;
      const value = Math.min(1, Math.max(0, progress)).toFixed(4);
      if (value !== previous) {
        previous = value;
        root.style.setProperty('--p', value);
      }
    };
    const measure = () => {
      const rect = root.getBoundingClientRect();
      const viewport = scroller.getBoundingClientRect();
      start = rect.top - viewport.top + scroller.scrollTop;
      travel = rect.height - viewport.height;
      cancelAnimationFrame(frame);
      update();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    measure();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(root);
    observer?.observe(scroller);
    const main = root.closest('main');
    if (main) observer?.observe(main);
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced, scrollerRef]);

  const enableScrollStory = () => {
    setAmbientMotion(true);
    requestAnimationFrame(() => {
      const scroller = scrollerRef.current;
      const root = rootRef.current;
      if (!scroller || !root) return;
      scrollWithin(scroller, root, false);
    });
  };

  return (
    <div ref={rootRef} className="worktogether" data-scrolly={reduced ? 'off' : 'on'}>
      <div className="worktogether__stage">
        <div aria-hidden="true" className="worktogether__grid" />
        <div aria-hidden="true" translate="no" className="worktogether__floaters">
          {FLOATERS.map((f) => (
            <span key={f.text} style={{ left: f.x, top: f.y, '--speed': f.speed } as CSSProperties}>
              {f.text}
            </span>
          ))}
        </div>

        <p aria-hidden="true" className="worktogether__intro">
          {t.intro}
          <span>
            {t.hint}
            <ArrowDown className="h-3.5 w-3.5" />
          </span>
        </p>

        <svg className="worktogether__plan" viewBox="0 0 840 220" aria-hidden="true">
          <path
            className="worktogether__path"
            pathLength={1000}
            d="M90 110 C 170 40, 230 40, 310 110 S 450 180, 530 110 S 670 40, 750 110"
          />
          {t.nodes.map((node, i) => (
            <g
              key={node.title}
              className="worktogether__node"
              style={{ '--t': 0.1 + i * 0.14, transformOrigin: `${NODE_X[i]}px 110px` } as CSSProperties}
            >
              <circle cx={NODE_X[i]} cy={110} r={30} />
              <text x={NODE_X[i]} y={115} textAnchor="middle" className="worktogether__index">
                0{i + 1}
              </text>
              <text x={NODE_X[i]} y={172} textAnchor="middle" className="worktogether__label">
                {node.title}
              </text>
              <text x={NODE_X[i]} y={192} textAnchor="middle" className="worktogether__note">
                {node.note}
              </text>
            </g>
          ))}
        </svg>

        <div className="worktogether__copy">
          <h2 id={headingId} className="font-display text-[clamp(2.6rem,7vw,5.5rem)] leading-[0.95] font-medium tracking-[-0.02em]">
            {t.title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-[var(--text-secondary)]">{t.lead}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="#contacto-formulario"
              className="studio-cta studio-press inline-flex items-center justify-center gap-2 rounded-[6px] px-5 py-2.5 text-sm font-semibold"
            >
              {t.cta}
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
            {reduced && (
              <button
                type="button"
                onClick={enableScrollStory}
                className="studio-control studio-press inline-flex items-center justify-center gap-2 rounded-[6px] px-4 py-2.5 text-sm font-medium"
              >
                <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                {t.animate}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
