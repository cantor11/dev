import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { NewTabHint } from '@/components/a11y/NewTabHint';
import type { Locale } from '@/data/portfolioData';

interface ExternalLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel'> {
  href: string;
  locale: Locale;
  children: ReactNode;
}

export function ExternalLink({ href, locale, children, ...rest }: ExternalLinkProps) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" {...rest}>
      {children}
      <NewTabHint locale={locale} />
    </a>
  );
}
