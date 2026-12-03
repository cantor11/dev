import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ResumeModal } from '@/components/modals/ResumeModal';
import { PROFILE } from '@/data/portfolioData';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('ResumeModal (bilingual Google Drive CV picker)', () => {
  beforeEach(() => {
    usePortfolioStore.setState({ locale: 'es', resumeModalOpen: false });
  });

  it('shows Spanish CV as primary and English Resume as secondary when locale is es', () => {
    render(<ResumeModal />);
    act(() => usePortfolioStore.getState().openResumeModal());

    const dialog = screen.getByRole('dialog');
    const links = within(dialog).getAllByRole('link');
    expect(links).toHaveLength(3);

    expect(links[0]).toHaveAttribute('href', PROFILE.cvUrls.es);
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0].className).toContain('studio-cta');

    expect(links[1]).toHaveAttribute('href', PROFILE.cvUrls.en);
    expect(links[1]).toHaveAttribute('target', '_blank');
    expect(links[1].className).toContain('studio-control');

    expect(links[2]).toHaveAttribute('href', PROFILE.atsResumeUrl);
    expect(links[2]).toHaveAttribute('target', '_blank');
    expect(links[2].className).toContain('landing-text-link');
  });

  it('promotes English Resume to primary and Spanish CV to secondary when locale is en', () => {
    usePortfolioStore.setState({ locale: 'en' });
    render(<ResumeModal />);
    act(() => usePortfolioStore.getState().openResumeModal());

    const dialog = screen.getByRole('dialog');
    const links = within(dialog).getAllByRole('link');
    expect(links).toHaveLength(3);

    expect(links[0]).toHaveAttribute('href', PROFILE.cvUrls.en);
    expect(links[0].className).toContain('studio-cta');
    expect(links[1]).toHaveAttribute('href', PROFILE.cvUrls.es);
    expect(links[1].className).toContain('studio-control');
    expect(links[2]).toHaveAttribute('href', PROFILE.atsResumeUrl);
    expect(links[2].className).toContain('landing-text-link');

    fireEvent.click(links[2]);
    expect(usePortfolioStore.getState().resumeModalOpen).toBe(false);
  });
});
