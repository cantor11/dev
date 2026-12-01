import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DetailDialog25D } from '@/components/modals/DetailDialog25D';
import { NODE_DETAILS } from '@/data/portfolioData';
import { createBlueprintGridNode, createEtlPulseNodes } from '@/pages/portfolio/lab/tslShaders';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

vi.mock('@/pages/portfolio/lab/TslLab', () => ({
  default: () => <div data-testid="tsl-lab-viewport">TSL viewport</div>,
}));

describe('Week 14: TSL ports of the studio shaders', () => {
  it('builds node graphs whose time uniform can be driven every frame', () => {
    const pulse = createEtlPulseNodes('#4a2d1b', '#eb8647', 0.85, 2.5);
    expect(pulse.colorNode).toBeDefined();
    pulse.uTime.value = 1.25;
    expect(pulse.uTime.value).toBe(1.25);

    const grid = createBlueprintGridNode('#11100e', '#23201b', '#423c33', 9);
    expect(grid.colorNode).toBeDefined();
    expect(grid.uBackground.value.getHexString()).toBe('11100e');
  });

  it('exposes the lab from the Web 3D project card only', () => {
    const labLinks = Object.values(NODE_DETAILS).filter((detail) =>
      detail.links?.some((link) => link.action === 'open-tsl-lab'),
    );
    expect(labLinks.map((detail) => detail.id)).toEqual(['projects-web3d']);
  });
});

describe('Detail dialog lab view', () => {
  beforeEach(() => {
    usePortfolioStore.setState({
      locale: 'es',
      selectedNodeId: null,
      focusedNodeId: null,
      initialModalView: 'overview',
    });
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });
  });

  it('switches to the lazy WebGPU lab and back to the project card', async () => {
    render(<DetailDialog25D />);
    act(() => usePortfolioStore.getState().selectNode('projects-web3d'));

    fireEvent.click(screen.getByRole('button', { name: /Abrir laboratorio WebGPU y TSL/ }));
    expect(screen.getByRole('heading', { name: 'Shaders del estudio portados a TSL' })).toBeInTheDocument();
    expect(await screen.findByTestId('tsl-lab-viewport')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Volver a la ficha del proyecto/ }));
    expect(screen.getByRole('heading', { name: NODE_DETAILS['projects-web3d'].title.es })).toBeInTheDocument();
  });
});
