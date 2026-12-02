import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppErrorBoundary } from '@/components/errors/AppErrorBoundary';
import { ContextLostNotice } from '@/components/hud/ContextLostNotice';
import { LoadingOverlay } from '@/components/hud/LoadingOverlay';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

function Boom(): never {
  throw new Error('chunk failed');
}

describe('Resilience: no failure leaves the visitor stuck', () => {
  beforeEach(() => {
    usePortfolioStore.setState({
      appPhase: 'world',
      locale: 'es',
      isAssetReady: false,
      sceneError: false,
      classicNotice: 'none',
      sceneEpoch: 0,
      contextLost: false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lets the loader step aside when the scene fails, so the recovery card is reachable', () => {
    vi.useFakeTimers();
    render(<LoadingOverlay />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();

    act(() => usePortfolioStore.getState().reportSceneError());
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('turns a failed view into a card with ways forward instead of a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <AppErrorBoundary>
        <Boom />
      </AppErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Esta vista no pudo abrirse');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Hoja de vida/ }));
    expect(usePortfolioStore.getState().resumeModalOpen).toBe(true);
    usePortfolioStore.setState({ resumeModalOpen: false });

    fireEvent.click(screen.getByRole('button', { name: 'Ver versión sin 3D' }));
    const state = usePortfolioStore.getState();
    expect(state.appPhase).toBe('classic');
    expect(state.classicNotice).toBe('scene-error');
  });

  it('remounts the scene with a fresh context when asked and clears the lost flag', () => {
    act(() => usePortfolioStore.getState().setContextLost(true));
    expect(usePortfolioStore.getState().contextLost).toBe(true);
    act(() => usePortfolioStore.getState().remountScene());
    expect(usePortfolioStore.getState().sceneEpoch).toBe(1);
    expect(usePortfolioStore.getState().contextLost).toBe(false);
  });

  it('never overlaps ContextLostNotice or LoadingOverlay when a 3D asset fails', () => {
    render(
      <>
        <LoadingOverlay />
        <ContextLostNotice />
      </>,
    );
    act(() => usePortfolioStore.getState().setContextLost(true));
    expect(screen.getByText(/Recuperando los gráficos/)).toBeInTheDocument();

    act(() => usePortfolioStore.getState().reportSceneError());
    // Subsequent webglcontextlost fired while R3F unmounts must be ignored
    act(() => usePortfolioStore.getState().setContextLost(true));
    expect(usePortfolioStore.getState().contextLost).toBe(false);
    expect(screen.queryByText(/Recuperando los gráficos/)).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('classifies WebGL support from a probe context', async () => {
    const lose = vi.fn();
    const fakeContext = { getExtension: () => ({ loseContext: lose }) };
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      // Strict probe (failIfMajorPerformanceCaveat) fails, the plain one works: software
      .mockImplementationOnce(() => null)
      .mockImplementationOnce((() => fakeContext) as never);
    vi.resetModules();
    const { detectWebGLSupport } = await import('@/utils/webglSupport');
    expect(detectWebGLSupport()).toBe('software');
    // Cached: no new probe contexts are created
    expect(detectWebGLSupport()).toBe('software');
    expect(getContext).toHaveBeenCalledTimes(2);
    expect(lose).toHaveBeenCalledTimes(1);
  });

  it('resets 3D readiness when alternating 3D -> 2D -> 3D so loader and reveal replay from 0', () => {
    const store = usePortfolioStore.getState();
    act(() => {
      store.enterPortfolio('sobre-mi');
      store.setAssetReady(true);
    });
    expect(usePortfolioStore.getState().isAssetReady).toBe(true);

    act(() => store.openClassic('none', { animate: true }));
    expect(usePortfolioStore.getState().appPhase).toBe('classic');
    expect(usePortfolioStore.getState().isAssetReady).toBe(false);

    act(() => store.enterPortfolio('proyectos'));
    expect(usePortfolioStore.getState().appPhase).toBe('world');
    expect(usePortfolioStore.getState().isAssetReady).toBe(false);

    render(<LoadingOverlay />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});
