import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { BottomTelemetryHUD } from '@/components/hud/BottomTelemetryHUD';
import { DetailDialog25D } from '@/components/modals/DetailDialog25D';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('Accessibility of the 3D view controls', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePortfolioStore.setState({
      locale: 'es',
      currentSection: 'experiencia',
      targetSection: 'experiencia',
      selectedNodeId: null,
      focusedNodeId: null,
      ordersPlaced: 0,
      parcelPushes: 0,
      physicsStatus: 'idle',
      arcadeActive: false,
      keyboardShortcuts: true,
    });
  });

  it('labels the station actions as a region with a focusable heading and announces the station', () => {
    render(<BottomTelemetryHUD />);
    expect(screen.getByRole('region', { name: /Experiencia/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Experiencia/ })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByText('Estación 2 de 5: Experiencia')).toBeInTheDocument();
  });

  it('offers a keyboard path to push the parcels once orders exist', () => {
    render(<BottomTelemetryHUD />);
    expect(screen.queryByRole('button', { name: 'Empujar paquetes' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Registrar pedido/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Empujar paquetes' }));
    expect(usePortfolioStore.getState().parcelPushes).toBe(1);
  });

  it('persists the keyboard shortcut preference', () => {
    act(() => usePortfolioStore.getState().setKeyboardShortcuts(false));
    expect(window.localStorage.getItem('jc-portfolio-shortcuts')).toBe('off');
    expect(usePortfolioStore.getState().keyboardShortcuts).toBe(false);
  });

  it('remembers language and theme between visits', () => {
    act(() => usePortfolioStore.getState().setLocale('en'));
    act(() => usePortfolioStore.getState().setTheme('light'));
    expect(window.localStorage.getItem('jc-portfolio-locale')).toBe('en');
    expect(window.localStorage.getItem('jc-portfolio-theme')).toBe('light');
    act(() => usePortfolioStore.getState().setLocale('es'));
    act(() => usePortfolioStore.getState().setTheme('dark'));
  });

  it('uses a real tabs pattern between the models of a station', () => {
    HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    render(<DetailDialog25D />);
    act(() => usePortfolioStore.getState().selectNode('uplanner-rack'));

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tabs[0].id);

    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(usePortfolioStore.getState().selectedNodeId).toBe('gss-mobile');
    fireEvent.keyDown(screen.getAllByRole('tab')[1], { key: 'Home' });
    expect(usePortfolioStore.getState().selectedNodeId).toBe('uplanner-rack');
  });
});
