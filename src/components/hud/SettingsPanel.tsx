import { forwardRef, useLayoutEffect, useRef } from 'react';
import { ArrowLeft, FileText } from 'lucide-react';
import { ensureAudioBus, resumeAudioBus } from '@/audio/audioBus';
import { playSfx } from '@/audio/sfx';
import { toggleLofi } from '@/audio/useLofiController';
import type { Locale } from '@/data/portfolioData';
import { type QualityPreset, usePortfolioStore } from '@/stores/usePortfolioStore';
import { inertWhen } from '@/utils/inert';

const QUALITY_OPTIONS: {
  id: QualityPreset;
  label: { es: string; en: string };
  spec: { es: string; en: string };
}[] = [
  {
    id: 'performance',
    label: { es: 'Rendimiento', en: 'Performance' },
    spec: {
      es: 'DPR 1.0x · Sin sombras ni postprocesado · GPU integrada',
      en: 'DPR 1.0x · No shadows or postprocessing · Integrated GPU',
    },
  },
  {
    id: 'balanced',
    label: { es: 'Equilibrado', en: 'Balanced' },
    spec: {
      es: 'DPR 1.5x · Sombras 1024px · SMAA + Outline',
      en: 'DPR 1.5x · 1024px shadows · SMAA + Outline',
    },
  },
  {
    id: 'ultra',
    label: { es: 'Máximo', en: 'Maximum' },
    spec: {
      es: 'DPR 2.0x · Sombras 2048px · Bloom + PBR completo',
      en: 'DPR 2.0x · 2048px shadows · Bloom + full PBR',
    },
  },
];

interface SwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  hint?: string;
}

function StudioSwitch({ checked, onChange, label, hint }: SwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <div className="min-w-0">
        <p className="text-sm text-[var(--text-primary)]">{label}</p>
        {hint && <p className="text-xs text-[var(--text-secondary)]">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className="studio-switch studio-press shrink-0"
        data-checked={checked ? 'true' : 'false'}
      >
        <span className="studio-switch__thumb" />
      </button>
    </div>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onSelect: (id: T) => void;
}

function Segmented<T extends string>({ label, value, options, onSelect }: SegmentedProps<T>) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <p className="text-sm text-[var(--text-primary)]">{label}</p>
      <div role="group" aria-label={label} className="studio-segmented">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onSelect(option.id)}
            className="studio-segmented__option studio-press"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function LiveTelemetryStats({ locale }: { locale: Locale }) {
  const renderStats = usePortfolioStore((s) => s.renderStats);
  const es = locale === 'es';
  const stats = [
    {
      label: 'FPS',
      value: renderStats.fps,
      tone: renderStats.fps >= 55 ? 'ok' : renderStats.fps >= 30 ? 'warn' : 'bad',
    },
    { label: 'Draw calls', value: renderStats.calls },
    { label: es ? 'Triáng.' : 'Tris', value: renderStats.triangles.toLocaleString(locale) },
    { label: es ? 'Texturas' : 'Textures', value: renderStats.textures },
  ];

  return (
    <dl className="mt-2 grid grid-cols-4 gap-2 border-t border-[var(--border-subtle)] pt-2.5 font-mono text-[11px] tabular-nums">
      {stats.map((stat) => (
        <div key={stat.label} className="min-w-0">
          <dt className="truncate text-[var(--text-secondary)]">{stat.label}</dt>
          <dd
            className={`font-semibold ${
              'tone' in stat
                ? stat.tone === 'ok'
                  ? 'text-[var(--status-ok)]'
                  : stat.tone === 'warn'
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--status-error)]'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface SettingsPanelProps {
  id: string;
  open: boolean;
}

/**
 * Settings popover behind the HUD gear: sound, appearance and 3D graphics.
 * Stays mounted for its enter/exit transition and becomes inert when closed.
 */
export const SettingsPanel = forwardRef<HTMLElement, SettingsPanelProps>(function SettingsPanel(
  { id, open },
  ref,
) {
  const locale = usePortfolioStore((s) => s.locale);
  const theme = usePortfolioStore((s) => s.theme);
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const sfxEnabled = usePortfolioStore((s) => s.sfxEnabled);
  const setSfxEnabled = usePortfolioStore((s) => s.setSfxEnabled);
  const audioStatus = usePortfolioStore((s) => s.audioStatus);
  const qualityPreset = usePortfolioStore((s) => s.qualityPreset);
  const autoQuality = usePortfolioStore((s) => s.autoQuality);
  const ambientMotion = usePortfolioStore((s) => s.ambientMotion);
  const setLocale = usePortfolioStore((s) => s.setLocale);
  const setTheme = usePortfolioStore((s) => s.setTheme);
  const setQualityPreset = usePortfolioStore((s) => s.setQualityPreset);
  const setAutoQuality = usePortfolioStore((s) => s.setAutoQuality);
  const setAmbientMotion = usePortfolioStore((s) => s.setAmbientMotion);
  const openClassic = usePortfolioStore((s) => s.openClassic);
  const keyboardShortcuts = usePortfolioStore((s) => s.keyboardShortcuts);
  const setKeyboardShortcuts = usePortfolioStore((s) => s.setKeyboardShortcuts);
  const returnToLanding = usePortfolioStore((s) => s.returnToLanding);
  const localRef = useRef<HTMLElement | null>(null);

  const es = locale === 'es';

  const setPanelRef = (node: HTMLElement | null) => {
    localRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  // The header wraps to two rows on narrow or landscape screens, so the panel
  // measures where it really starts and never runs past the viewport
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const panel = localRef.current;
      if (!panel) return;
      const top = panel.getBoundingClientRect().top;
      panel.style.maxHeight = `${Math.max(160, Math.floor(window.innerHeight - top - 12))}px`;
    };
    fit();
    window.addEventListener('resize', fit, { passive: true });
    return () => window.removeEventListener('resize', fit);
  }, [open]);

  // Runs inside the click, so enabling effects can unlock the audio context
  const toggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    if (next) {
      ensureAudioBus();
      resumeAudioBus();
      playSfx('select');
    }
  };
  const quality = QUALITY_OPTIONS.find((q) => q.id === qualityPreset) ?? QUALITY_OPTIONS[1];
  const playing = soundEnabled && audioStatus === 'playing';

  return (
    <section
      ref={setPanelRef}
      id={id}
      aria-label={es ? 'Ajustes' : 'Settings'}
      data-open={open ? 'true' : 'false'}
      className="settings-panel studio-surface absolute top-full right-0 z-40 mt-2 w-[min(400px,calc(100vw-1.5rem))] rounded-[8px] shadow-[var(--shadow-dialog)]"
      {...inertWhen(!open)}
    >
      <div className="divide-y divide-[var(--border-subtle)]">
        <div className="px-4 pt-3.5 pb-2.5">
          <h2 className="font-mono text-[11px] tracking-wide text-[var(--accent-primary)]">
            {es ? 'Sonido' : 'Sound'}
          </h2>
          <StudioSwitch
            checked={soundEnabled}
            onChange={toggleLofi}
            label={es ? 'Música lofi' : 'Lofi music'}
            hint={
              playing
                ? es
                  ? 'Sonando: generada en el navegador'
                  : 'Playing: generated in the browser'
                : soundEnabled
                  ? es
                    ? 'Activa: suena con tu primera interacción'
                    : 'On: starts with your first interaction'
                  : es
                    ? 'En silencio'
                    : 'Muted'
            }
          />
          <StudioSwitch
            checked={sfxEnabled}
            onChange={toggleSfx}
            label={es ? 'Efectos de sonido' : 'Sound effects'}
            hint={es ? 'Clics, vuelos de cámara, juego y asistente' : 'Clicks, camera flights, game and assistant'}
          />
        </div>

        <div className="px-4 py-2.5">
          <h2 className="font-mono text-[11px] tracking-wide text-[var(--accent-primary)]">
            {es ? 'Apariencia' : 'Appearance'}
          </h2>
          <Segmented
            label={es ? 'Tema' : 'Theme'}
            value={theme}
            onSelect={setTheme}
            options={[
              { id: 'dark', label: es ? 'Oscuro' : 'Dark' },
              { id: 'light', label: es ? 'Claro' : 'Light' },
            ]}
          />
          <StudioSwitch
            checked={keyboardShortcuts}
            onChange={() => setKeyboardShortcuts(!keyboardShortcuts)}
            label={es ? 'Atajos de teclado' : 'Keyboard shortcuts'}
            hint={es ? 'Teclas 1 a 5 y flechas para cambiar de estación' : 'Keys 1 to 5 and arrows to change station'}
          />
          <Segmented
            label={es ? 'Idioma' : 'Language'}
            value={locale}
            onSelect={setLocale}
            options={[
              { id: 'es', label: 'ES' },
              { id: 'en', label: 'EN' },
            ]}
          />
        </div>

        <div className="px-4 pt-2.5 pb-3.5">
          <h2 className="font-mono text-[11px] tracking-wide text-[var(--accent-primary)]">
            {es ? 'Gráficos WebGL2' : 'WebGL2 graphics'}
          </h2>
          <div
            role="group"
            aria-label={es ? 'Perfil gráfico' : 'Graphics profile'}
            className="studio-segmented mt-2 w-full"
          >
            {QUALITY_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={qualityPreset === option.id}
                onClick={() => setQualityPreset(option.id)}
                className="studio-segmented__option studio-press flex-1"
              >
                {option.label[locale]}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{quality.spec[locale]}</p>
          <StudioSwitch
            checked={autoQuality}
            onChange={() => setAutoQuality(!autoQuality)}
            label={es ? 'Ajuste automático' : 'Automatic tuning'}
            hint={es ? 'Baja el perfil si caen los FPS' : 'Steps down when FPS drop'}
          />
          <StudioSwitch
            checked={ambientMotion}
            onChange={() => setAmbientMotion(!ambientMotion)}
            label={es ? 'Movimiento ambiental' : 'Ambient motion'}
            hint={
              es
                ? 'Portada y escena animadas; se recuerda aunque el sistema pida menos movimiento'
                : 'Animated cover and scene; remembered even if your system asks for less motion'
            }
          />
          {open && <LiveTelemetryStats locale={locale} />}
        </div>

        <div className="px-4 pt-2.5 pb-3.5">
          <h2 className="font-mono text-[11px] tracking-wide text-[var(--accent-primary)]">
            {es ? 'Otras vistas' : 'Other views'}
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openClassic('none', { animate: true })}
              className="studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium"
            >
              <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              {es ? 'Versión sin 3D' : 'Version without 3D'}
            </button>
            <button
              type="button"
              onClick={returnToLanding}
              className="studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {es ? 'Volver a la portada' : 'Back to the cover'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
});
