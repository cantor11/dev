import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { LofiEngine, midiToFrequency } from '@/audio/lofiEngine';
import { SoundToggle } from '@/components/hud/SoundToggle';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('Procedural lofi engine', () => {
  it('converts MIDI notes to equal-tempered frequencies', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440);
    expect(midiToFrequency(81)).toBeCloseTo(880);
    expect(midiToFrequency(60)).toBeCloseTo(261.63, 1);
  });

  it('degrades to a silent no-op where Web Audio is unavailable', () => {
    const engine = new LofiEngine();
    expect(engine.isSupported).toBe(false);
    engine.start();
    engine.pause();
    expect(engine.getStatus()).toBe('idle');
    expect(engine.getLevel()).toBe(0);
  });
});

describe('Lofi mute control', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePortfolioStore.setState({ locale: 'es', soundEnabled: true, sfxEnabled: true, audioStatus: 'idle' });
  });

  it('mutes music and effects together and persists both preferences', () => {
    render(<SoundToggle />);
    // One stable name; the state is aria-pressed and the tooltip says what a click does
    const mute = screen.getByRole('button', { name: 'Sonido' });
    expect(mute).toHaveAttribute('aria-pressed', 'true');
    expect(mute).toHaveAttribute('title', 'Silenciar sonido');
    expect(mute).toHaveAttribute('data-playing', 'false');

    fireEvent.click(mute);
    expect(usePortfolioStore.getState().soundEnabled).toBe(false);
    expect(usePortfolioStore.getState().sfxEnabled).toBe(false);
    expect(window.localStorage.getItem('jc-portfolio-sound')).toBe('off');
    expect(window.localStorage.getItem('jc-portfolio-sfx')).toBe('off');

    const unmute = screen.getByRole('button', { name: 'Sonido' });
    expect(unmute).toHaveAttribute('aria-pressed', 'false');
    expect(unmute).toHaveAttribute('title', 'Activar sonido');
    fireEvent.click(unmute);
    expect(window.localStorage.getItem('jc-portfolio-sound')).toBe('on');
    expect(window.localStorage.getItem('jc-portfolio-sfx')).toBe('on');
  });

  it('still counts as audible when only the effects are on', () => {
    usePortfolioStore.setState({ soundEnabled: false, sfxEnabled: true });
    render(<SoundToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Sonido' }));
    expect(usePortfolioStore.getState().sfxEnabled).toBe(false);
  });

  it('only animates the level bars while audio is really playing', () => {
    usePortfolioStore.setState({ audioStatus: 'playing' });
    render(<SoundToggle />);
    expect(screen.getByRole('button', { name: 'Sonido' })).toHaveAttribute('data-playing', 'true');
  });
});
