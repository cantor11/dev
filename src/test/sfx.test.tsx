import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { peekAudioBus } from '@/audio/audioBus';
import { SFX_MIN_INTERVAL_MS, createSfxThrottle, playSfx } from '@/audio/sfx';
import { SettingsPanel } from '@/components/hud/SettingsPanel';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('Interface sound effects', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePortfolioStore.setState({ locale: 'es', sfxEnabled: true });
  });

  it('throttles rapid repeats of the same sound but not different sounds', () => {
    const allow = createSfxThrottle(SFX_MIN_INTERVAL_MS);
    expect(allow('tick', 0)).toBe(true);
    expect(allow('tick', 60)).toBe(false);
    expect(allow('select', 60)).toBe(true);
    expect(allow('tick', 130)).toBe(true);
    expect(allow('open', 131)).toBe(true);
    expect(allow('open', 132)).toBe(true);
  });

  it('stays silent and never creates an audio context without a user gesture', () => {
    expect(() => playSfx('select')).not.toThrow();
    expect(peekAudioBus()).toBeNull();
  });

  it('exposes an independent, persisted switch for sound effects', () => {
    render(<SettingsPanel id="test-settings" open />);
    const effects = screen.getByRole('switch', { name: 'Efectos de sonido' });
    expect(effects).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(effects);
    expect(usePortfolioStore.getState().sfxEnabled).toBe(false);
    expect(window.localStorage.getItem('jc-portfolio-sfx')).toBe('off');
    expect(screen.getByRole('switch', { name: 'Música lofi' })).toBeInTheDocument();
  });
});
