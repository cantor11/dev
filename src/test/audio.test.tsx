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
    usePortfolioStore.setState({ locale: 'es', soundEnabled: true, audioStatus: 'idle' });
  });

  it('toggles the persisted preference with an accessible pressed state', () => {
    render(<SoundToggle />);
    const mute = screen.getByRole('button', { name: 'Silenciar música lofi' });
    expect(mute).toHaveAttribute('aria-pressed', 'true');
    expect(mute).toHaveAttribute('data-playing', 'false');

    fireEvent.click(mute);
    expect(usePortfolioStore.getState().soundEnabled).toBe(false);
    expect(window.localStorage.getItem('jc-portfolio-sound')).toBe('off');

    const unmute = screen.getByRole('button', { name: 'Activar música lofi' });
    expect(unmute).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(unmute);
    expect(window.localStorage.getItem('jc-portfolio-sound')).toBe('on');
  });

  it('only animates the level bars while audio is really playing', () => {
    usePortfolioStore.setState({ audioStatus: 'playing' });
    render(<SoundToggle />);
    expect(screen.getByRole('button', { name: 'Silenciar música lofi' })).toHaveAttribute('data-playing', 'true');
  });
});
