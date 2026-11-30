import { Volume2, VolumeX } from 'lucide-react';
import { toggleLofi } from '@/audio/useLofiController';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

interface SoundToggleProps {
  /** Hide the text label below the `sm` breakpoint (compact HUD). */
  compact?: boolean;
}

/**
 * Mute control for the procedural lofi loop. The three bars animate only while
 * audio is actually playing, so the visitor can tell "on but waiting for a
 * first interaction" apart from "playing".
 */
export function SoundToggle({ compact = false }: SoundToggleProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const soundEnabled = usePortfolioStore((s) => s.soundEnabled);
  const audioStatus = usePortfolioStore((s) => s.audioStatus);
  const playing = soundEnabled && audioStatus === 'playing';

  const label = soundEnabled
    ? locale === 'es'
      ? 'Silenciar música lofi'
      : 'Mute lofi music'
    : locale === 'es'
      ? 'Activar música lofi'
      : 'Play lofi music';

  return (
    <button
      type="button"
      onClick={toggleLofi}
      aria-pressed={soundEnabled}
      aria-label={label}
      title={label}
      data-playing={playing ? 'true' : 'false'}
      className="studio-control studio-press sound-toggle inline-flex items-center justify-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium"
    >
      {soundEnabled ? (
        <Volume2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
      ) : (
        <VolumeX className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
      )}
      <span aria-hidden="true" className="sound-toggle__bars">
        <span />
        <span />
        <span />
      </span>
      <span className={compact ? 'hidden sm:inline' : 'inline'}>Lofi</span>
    </button>
  );
}
