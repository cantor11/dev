import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NODE_DETAILS, STATIONS } from '@/data/portfolioData';
import { ClassicPage } from '@/pages/classic/ClassicPage';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

vi.mock('@/utils/webglSupport', () => ({ detectWebGLSupport: () => 'software' }));

describe('Classic HTML view', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#clasica');
    usePortfolioStore.setState({ appPhase: 'classic', classicNotice: 'none', locale: 'es' });
  });

  it('renders every station as a section with one h1 and the projects as case studies', () => {
    render(<ClassicPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(h2).toEqual(STATIONS.map((s) => s.label.es));

    const cases = NODE_DETAILS['projects-data'].cases ?? [];
    for (const study of cases) {
      expect(screen.getByRole('heading', { level: 4, name: study.title.es })).toBeInTheDocument();
    }
    // Every case links to its public repository
    expect(screen.getAllByRole('link', { name: /Repositorio/ })).toHaveLength(cases.length);
    expect(document.body.textContent).not.toContain(String.fromCharCode(0x2014));
  });

  it('keeps contact one step away and leads back to the cover', () => {
    render(<ClassicPage />);
    const contact = screen.getByRole('region', { name: 'Contacto directo' });
    expect(within(contact).getByRole('link', { name: 'junior.cantor11@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:junior.cantor11@gmail.com',
    );
    expect(within(contact).getByRole('link', { name: /Descargar hoja de vida/ })).toHaveAttribute('download');

    fireEvent.click(screen.getByRole('button', { name: /Volver a la portada/ }));
    expect(usePortfolioStore.getState().appPhase).toBe('landing');
    expect(window.location.hash).toBe('');
  });

  it('explains why it opened and offers the 3D view on software rendering', () => {
    usePortfolioStore.setState({ classicNotice: 'software' });
    render(<ClassicPage />);
    expect(screen.getByText(/sin aceleración gráfica/).closest('[role="status"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir el 3D de todos modos' }));
    expect(usePortfolioStore.getState().appPhase).toBe('world');
  });
});
