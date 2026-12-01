import { RecoveryCard } from '@/components/errors/RecoveryCard';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { reloadInto3d } from '@/utils/recovery';

/** Full-page card for a view that failed to download or render. */
export function ViewFallback({ onReset }: { onReset: () => void }) {
  const openClassic = usePortfolioStore((s) => s.openClassic);
  return (
    <div className="grid h-dvh place-items-center bg-[var(--bg-stage)] px-4">
      <RecoveryCard
        title={{ es: 'Esta vista no pudo abrirse', en: 'This view could not open' }}
        body={{
          es: 'Puede ser una conexión inestable o una versión nueva del sitio publicada mientras navegabas.',
          en: 'It may be an unstable connection or a new version of the site published while you were browsing.',
        }}
        onRetry={() => {
          if (usePortfolioStore.getState().appPhase === 'world') reloadInto3d();
          else window.location.reload();
        }}
        onClassic={() => {
          openClassic('scene-error');
          onReset();
        }}
      />
    </div>
  );
}
