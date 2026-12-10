import type { Locale } from '@/data/portfolioData';
import { withBase } from '@/utils/assetUrl';

interface PrivacyPolicyLinkProps {
  locale: Locale;
  className?: string;
  newTab?: boolean;
}

export function PrivacyPolicyLink({ locale, className, newTab }: PrivacyPolicyLinkProps) {
  const es = locale === 'es';
  return (
    <a
      href={withBase(es ? 'privacidad/' : 'en/privacy/')}
      className={className}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener noreferrer' : undefined}
    >
      {es ? 'Política de privacidad' : 'Privacy policy'}
      {newTab && <span className="sr-only">{es ? ' (abre en otra pestaña)' : ' (opens in another tab)'}</span>}
    </a>
  );
}
