import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LandingPage } from '@/pages/landing/LandingPage';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { detectWebGLSupport } from '@/utils/webglSupport';

vi.mock('@/utils/webglSupport', () => ({ detectWebGLSupport: vi.fn(() => 'hardware') }));

const originalMatchMedia = window.matchMedia;

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? reduce : query.includes('pointer: fine'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

describe('2D landing cover', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    usePortfolioStore.setState({
      appPhase: 'landing',
      locale: 'es',
      theme: 'dark',
      currentSection: 'sobre-mi',
      targetSection: 'sobre-mi',
    });
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('renders the editorial cover with a real CTA, resume link and five station entries', () => {
    mockReducedMotion(false);
    render(<LandingPage onPrefetch={vi.fn()} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Junior Cantor');
    expect(screen.getByRole('button', { name: 'Ver portafolio' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Descargar hoja de vida/ }));
    expect(usePortfolioStore.getState().resumeModalOpen).toBe(true);
    usePortfolioStore.setState({ resumeModalOpen: false });
    expect(screen.getAllByRole('button', { name: /^0[1-5] / })).toHaveLength(5);
    expect(document.body.textContent).not.toContain(String.fromCharCode(0x2014));

    fireEvent.click(screen.getByRole('link', { name: /Cambiar idioma a inglés/ }));
    expect(screen.getByRole('button', { name: 'View portfolio' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/en/');
  });

  it('prefetches 3D for a deliberate mouse hover, without loading it for touch or a passing pointer', () => {
    vi.useFakeTimers();
    mockReducedMotion(false);
    const onPrefetch = vi.fn();
    try {
      render(<LandingPage onPrefetch={onPrefetch} />);
      const entry = screen.getByRole('button', { name: 'Ver portafolio' });
      const hover = (pointerType: 'mouse' | 'touch') => {
        const event = new Event('pointerover', { bubbles: true });
        Object.defineProperty(event, 'pointerType', { value: pointerType });
        fireEvent(entry, event);
      };
      hover('touch');
      vi.advanceTimersByTime(250);
      expect(onPrefetch).not.toHaveBeenCalled();
      hover('mouse');
      fireEvent.pointerLeave(entry);
      vi.advanceTimersByTime(250);
      expect(onPrefetch).not.toHaveBeenCalled();
      hover('mouse');
      vi.advanceTimersByTime(250);
      expect(onPrefetch).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('enters the 3D portfolio at the chosen station without animation under reduced motion', () => {
    mockReducedMotion(true);
    const onEnterIntent = vi.fn();
    render(<LandingPage onPrefetch={vi.fn()} onEnterIntent={onEnterIntent} />);

    fireEvent.click(screen.getByRole('button', { name: '04 Proyectos' }));

    const state = usePortfolioStore.getState();
    expect(onEnterIntent).toHaveBeenCalledTimes(1);
    expect(state.appPhase).toBe('world');
    expect(state.targetSection).toBe('proyectos');
    expect(window.location.hash).toBe('#proyectos');
  });

  it('opens the classic HTML view instead of the 3D scene when WebGL2 is missing', () => {
    mockReducedMotion(true);
    vi.mocked(detectWebGLSupport).mockReturnValueOnce('none');
    const onPrefetch = vi.fn();
    render(<LandingPage onPrefetch={onPrefetch} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ver portafolio' }));

    const state = usePortfolioStore.getState();
    expect(state.appPhase).toBe('classic');
    expect(state.classicNotice).toBe('no-webgl');
    expect(onPrefetch).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('#clasica');
  });

  it('offers direct contact and the version without 3D from the cover', () => {
    mockReducedMotion(true);
    render(<LandingPage onPrefetch={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'jcantor.dev@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:jcantor.dev@gmail.com',
    );
    expect(screen.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('target', '_blank');
    fireEvent.click(screen.getByRole('button', { name: 'Ver sin 3D' }));
    expect(usePortfolioStore.getState().appPhase).toBe('classic');
    expect(usePortfolioStore.getState().classicNotice).toBe('none');
  });
});
