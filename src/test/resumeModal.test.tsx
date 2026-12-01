import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResumeModal } from '@/components/modals/ResumeModal';
import { PROFILE } from '@/data/portfolioData';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('ResumeModal (bilingual Google Drive CV picker)', () => {
  beforeEach(() => {
    usePortfolioStore.setState({ locale: 'es', resumeModalOpen: false });
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });
  });

  it('shows Spanish CV as primary and English Resume as secondary when locale is es', () => {
    render(<ResumeModal />);
    act(() => usePortfolioStore.getState().openResumeModal());

    const dialog = screen.getByRole('dialog');
    const links = within(dialog).getAllByRole('link');
    expect(links).toHaveLength(2);

    expect(links[0]).toHaveAttribute('href', PROFILE.cvUrls.es);
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0].className).toContain('studio-cta');

    expect(links[1]).toHaveAttribute('href', PROFILE.cvUrls.en);
    expect(links[1]).toHaveAttribute('target', '_blank');
    expect(links[1].className).toContain('studio-control');
  });

  it('promotes English Resume to primary and Spanish CV to secondary when locale is en', () => {
    usePortfolioStore.setState({ locale: 'en' });
    render(<ResumeModal />);
    act(() => usePortfolioStore.getState().openResumeModal());

    const dialog = screen.getByRole('dialog');
    const links = within(dialog).getAllByRole('link');
    expect(links).toHaveLength(2);

    expect(links[0]).toHaveAttribute('href', PROFILE.cvUrls.en);
    expect(links[0].className).toContain('studio-cta');
    expect(links[1]).toHaveAttribute('href', PROFILE.cvUrls.es);
    expect(links[1].className).toContain('studio-control');

    fireEvent.click(links[0]);
    expect(usePortfolioStore.getState().resumeModalOpen).toBe(false);
  });
});
