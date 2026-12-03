import { forwardRef } from 'react';
import { withBase } from '@/utils/assetUrl';

interface SetupIllustrationProps {
  alt: string;
  sizes: string;
  className?: string;
  defaultSize?: 800 | 1600;
  loading?: 'eager' | 'lazy';
  decoding?: 'sync' | 'async';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export const SetupIllustration = forwardRef<HTMLImageElement, SetupIllustrationProps>(function SetupIllustration(
  { alt, sizes, className, defaultSize = 800, loading, decoding = 'async', fetchPriority },
  ref,
) {
  const src680 = withBase('images/landing/estudio-setup-680.webp');
  const src800 = withBase('images/landing/estudio-setup-800.webp');
  const src1600 = withBase('images/landing/estudio-setup-1600.webp');
  const priorityAttr = fetchPriority ? ({ fetchpriority: fetchPriority } as Record<string, string>) : {};
  return (
    <img
      draggable={false}
      ref={ref}
      src={defaultSize === 1600 ? src1600 : src800}
      srcSet={`${src680} 680w, ${src800} 800w, ${src1600} 1600w`}
      sizes={sizes}
      width={1600}
      height={1184}
      alt={alt}
      loading={loading}
      decoding={decoding}
      {...priorityAttr}
      className={className}
    />
  );
});
