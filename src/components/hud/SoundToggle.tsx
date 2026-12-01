import { Volume2, VolumeX } from 'lucide-react';
import { toggleAllSound } from '@/audio/useLofiController';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

interface SoundToggleProps {
  /** Hide the text label below the `sm` breakpoint (compact HUD). */
  compact?: boolean;
}

/**
 * Master mute (music and interface effects). The three bars animate only while
 * the lofi is actually playing, so the visitor can tell "on but waiting for a
 * first interaction" apart from "playing". Fine control lives in Settings.
 */
export function SoundToggle({ compact = false }: SoundToggleProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const sfxEnabled = usePortfolioStore((s) => s.sfxEnabled);
  const audioStatus = usePortfolioStore((s) => s.audioStatus);
  const audible = soundEnabled || sfxEnabled;
  const playing = soundEnabled && audioStatus === 'playing';

  // A toggle keeps one name and reports its state with aria-pressed; the
  // tooltip says what a click will do
  const name = locale === 'es' ? 'Sonido' : 'Sound';
  const hint = audible
    ? locale === 'es'
      ? 'Silenciar sonido'
      : 'Mute sound'
    : locale === 'es'
      ? 'Activar sonido'
      : 'Turn sound on';

  return (
    <button
      type="button"
      onClick={toggleAllSound}
      aria-pressed={audible}
      aria-label={name}
      title={hint}
      data-playing={playing ? 'true' : 'false'}
      className="studio-control studio-press sound-toggle inline-flex items-center justify-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium"
    >
      {audible ? (
        <Volume2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
      ) : (
        <VolumeX className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
      )}
      <span aria-hidden="true" className="sound-toggle__bars">
        <span />
        <span />
        <span />
      </span>
      <span className={compact ? 'hidden sm:inline' : 'inline'}>{locale === 'es' ? 'Sonido' : 'Sound'}</span>
    </button>
  );
}
