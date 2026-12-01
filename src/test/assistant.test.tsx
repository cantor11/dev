import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { AssistantPanel } from '@/components/assistant/AssistantPanel';
import { ASSISTANT_ENTRIES, ASSISTANT_INTRO } from '@/data/assistantKnowledge';
import { STATIONS } from '@/data/portfolioData';

const allTexts = [
  ASSISTANT_INTRO.es,
  ASSISTANT_INTRO.en,
  ...ASSISTANT_ENTRIES.flatMap((entry) => [
    entry.question.es,
    entry.question.en,
    entry.answer.es,
    entry.answer.en,
  ]),
];

describe('Assistant knowledge base', () => {
  it('has unique ids and both languages for every question and answer', () => {
    const ids = ASSISTANT_ENTRIES.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ASSISTANT_ENTRIES.length).toBeGreaterThanOrEqual(8);
    for (const text of allTexts) expect(text.trim().length).toBeGreaterThan(0);
  });

  it('never uses long dashes', () => {
    for (const text of allTexts) expect(text).not.toMatch(/[—–]/);
  });

  it('never exposes phone numbers (they live in the PDF)', () => {
    for (const text of allTexts) expect(text).not.toMatch(/\+?\d[\d\s().-]{6,}\d/);
  });

  it('only points to stations that exist', () => {
    const stationIds = new Set(STATIONS.map((station) => station.id));
    for (const entry of ASSISTANT_ENTRIES) {
      for (const action of entry.actions) {
        if (action.kind === 'station') expect(stationIds.has(action.station)).toBe(true);
      }
    }
  });
});

describe('Assistant panel', () => {
  it('answers a suggested question and offers its follow-up actions', () => {
    // Reduced motion: the answer appears complete, without the word reveal
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('reduce'),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          onchange: null,
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );
    const onCompose = vi.fn();
    render(<AssistantPanel locale="es" onCompose={onCompose} />);

    const log = screen.getByRole('log');
    // Visible text plus the complete copy for screen readers
    expect(within(log).getAllByText(/respuestas están escritas de antemano/)).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: '¿Cómo lo contacto?' }));
    expect(within(log).getByText('¿Cómo lo contacto?')).toBeTruthy();
    expect(within(log).getAllByText(/junior\.cantor11@gmail\.com/).length).toBeGreaterThan(0);

    fireEvent.click(within(log).getByRole('button', { name: 'Redactar correo' }));
    expect(onCompose).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });
});
