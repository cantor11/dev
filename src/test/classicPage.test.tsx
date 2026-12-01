import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NODE_DETAILS, SKILL_GROUPS } from '@/data/portfolioData';
import { ClassicPage } from '@/pages/classic/ClassicPage';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

vi.mock('@/utils/webglSupport', () => ({ detectWebGLSupport: () => 'software' }));

describe('Classic portfolio page (no 3D)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#clasica');
    usePortfolioStore.setState({ appPhase: 'classic', classicNotice: 'none', locale: 'es' });
  });

  it('has one h1 and the six sections of a portfolio, in order, with a section nav', () => {
    render(<ClassicPage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(h2).toEqual(['Sobre mí', 'Experiencia', 'Proyectos', 'Habilidades', 'Formación', 'Contacto']);
    const nav = screen.getByRole('navigation', { name: 'Secciones' });
    expect(within(nav).getAllByRole('link')).toHaveLength(6);
    expect(document.body.textContent).not.toContain(String.fromCharCode(0x2014));
  });

  it('shows every project with its result and public code, plus the skills by domain', () => {
    render(<ClassicPage />);
    const cases = NODE_DETAILS['projects-data'].cases ?? [];
    for (const study of cases) {
      const card = screen.getByRole('article', { name: study.title.es });
      expect(within(card).getByText(study.outcome.es)).toBeInTheDocument();
      expect(within(card).getByRole('link', { name: /Código/ })).toHaveAttribute('href', study.repoUrl);
    }
    for (const group of SKILL_GROUPS) {
      expect(screen.getByRole('heading', { level: 3, name: group.title.es })).toBeInTheDocument();
    }
    // Both jobs in the experience timeline
    expect(screen.getByRole('article', { name: 'Practicante de Ingeniería de Software' })).toBeInTheDocument();
  });

  it('keeps contact one step away and leads back to the cover', () => {
    render(<ClassicPage />);
    const contact = screen.getByRole('region', { name: 'Contacto' });
    expect(within(contact).getByRole('link', { name: 'junior.cantor11@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:junior.cantor11@gmail.com',
    );
    expect(within(contact).getByRole('link', { name: /Hoja de vida/ })).toHaveAttribute('download');
    expect(within(contact).getByText('Anderson Alban Angulo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /volver a la portada/ }));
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
