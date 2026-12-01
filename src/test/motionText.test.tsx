import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RollText } from '@/components/motion/RollText';
import { ScrambleText } from '@/components/motion/ScrambleText';
import { scrambleFrame } from '@/utils/scramble';

describe('Text motion helpers', () => {
  it('scrambles unresolved letters, keeps spaces and resolves completely', () => {
    const constant = () => 0;
    expect(scrambleFrame('Sobre Mí', 0, constant)).toBe('AAAAA AA');
    expect(scrambleFrame('Sobre Mí', 0.5, constant)).toBe('SobrA AA');
    expect(scrambleFrame('Sobre Mí', 1, constant)).toBe('Sobre Mí');
  });

  it('exposes one readable label to assistive technology', () => {
    render(
      <button type="button" className="roll-host">
        <RollText text="Ver portafolio" />
      </button>,
    );
    expect(screen.getByRole('button', { name: 'Ver portafolio' })).toBeInTheDocument();

    render(<ScrambleText text="Experiencia" animateOnMount />);
    // sr-only copy holds the final text even while the visual one decodes
    expect(screen.getAllByText('Experiencia').length).toBeGreaterThan(0);
  });
});
