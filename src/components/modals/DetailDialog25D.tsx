import {
  type KeyboardEvent,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { DetailContactComposer } from '@/components/modals/DetailContactComposer';
import { DetailOverviewView } from '@/components/modals/DetailOverviewView';
import { StationTerminal } from '@/components/modals/StationTerminal';
import {
  type InteractiveNodeId,
  type NodeLink,
  PROFILE,
} from '@/data/portfolioData';
import { getNodesByStation, NODE_DETAILS } from '@/data/portfolioDetails';
import { useDialogLightDismiss } from '@/hooks/useDialogLightDismiss';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { apertureOrigin, insetFrom, recordPointer } from '@/utils/aperture';

// WebGPU + TSL lab: three/webgpu is only downloaded when the visitor opens it
const TslLab = lazy(() => import('@/pages/portfolio/lab/TslLab'));
const AssistantPanel = lazy(() =>
  import('@/components/assistant/AssistantPanel').then((module) => ({ default: module.AssistantPanel })),
);

type DialogView = 'overview' | 'composer' | 'assistant' | 'lab';

function SubViewBackBar({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
      <button
        type="button"
        onClick={onBack}
        className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium studio-control"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>
    </div>
  );
}

export function DetailDialog25D() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isClosingRef = useRef(false);
  const lastActiveNodeRef = useRef<InteractiveNodeId | null>(null);

  const selectedNodeId = usePortfolioStore((s) => s.selectedNodeId);
  const initialModalView = usePortfolioStore((s) => s.initialModalView);
  const locale = usePortfolioStore((s) => s.locale);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const closeModal = usePortfolioStore((s) => s.closeModal);
  const openResumeModal = usePortfolioStore((s) => s.openResumeModal);

  const [closingNodeId, setClosingNodeId] = useState<InteractiveNodeId | null>(null);
  const [view, setView] = useState<DialogView>('overview');

  useEffect(() => {
    if (selectedNodeId) lastActiveNodeRef.current = selectedNodeId;
  }, [selectedNodeId]);

  const activeNodeId = selectedNodeId ?? closingNodeId;
  const detail = activeNodeId ? NODE_DETAILS[activeNodeId] : null;
  const isComposerView = detail?.id === 'contact-terminal' && view === 'composer';
  const isAssistantView = detail?.id === 'contact-terminal' && view === 'assistant';
  const isLabView = detail?.id === 'projects-web3d' && view === 'lab';
  const isContactOverview = detail?.id === 'contact-terminal' && !isComposerView && !isAssistantView;
  const layout = isLabView ? 'lab' : isComposerView || isAssistantView ? 'focused' : 'overview';
  const isOverviewOpen = activeNodeId !== null && layout === 'overview';

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const header = document.getElementById('portfolio-header');
    const footer = document.getElementById('station-actions');
    if (!isOverviewOpen || !dialog || !header || !footer) return;

    const updateHudBounds = () => {
      dialog.style.setProperty('--station-hud-top', `${Math.ceil(header.getBoundingClientRect().bottom)}px`);
      dialog.style.setProperty('--station-hud-bottom', `${Math.ceil(window.innerHeight - footer.getBoundingClientRect().top)}px`);
    };

    updateHudBounds();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHudBounds) : null;
    observer?.observe(header);
    observer?.observe(footer);
    window.addEventListener('resize', updateHudBounds);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateHudBounds);
    };
  }, [isOverviewOpen]);

  const closeDialogSmoothly = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || isClosingRef.current) {
      closeModal();
      return;
    }

    playSfx('close');
    const retainId = usePortfolioStore.getState().selectedNodeId ?? lastActiveNodeRef.current;
    setClosingNodeId(retainId);
    closeModal();

    if (typeof dialog.getAnimations !== 'function') {
      delete dialog.dataset.closing;
      dialog.close();
      setClosingNodeId(null);
      setView('overview');
      return;
    }

    isClosingRef.current = true;
    dialog.dataset.closing = 'true';

    const animations = dialog.getAnimations();
    if (animations.length === 0) {
      isClosingRef.current = false;
      delete dialog.dataset.closing;
      dialog.close();
      setClosingNodeId(null);
      setView('overview');
      return;
    }

    let settled = false;
    const finishClose = () => {
      if (settled) return;
      settled = true;
      isClosingRef.current = false;
      delete dialog.dataset.closing;
      if (dialog.open) dialog.close();
      if (!usePortfolioStore.getState().selectedNodeId) {
        setClosingNodeId(null);
        setView('overview');
      }
    };

    const timerId = window.setTimeout(finishClose, 260);
    Promise.allSettled(animations.map((anim) => anim.finished)).then(() => {
      window.clearTimeout(timerId);
      finishClose();
    });
  }, [closeModal]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedNodeId) {
      isClosingRef.current = false;
      delete dialog.dataset.closing;
      setClosingNodeId(null);
      setView(selectedNodeId === 'contact-terminal' ? initialModalView : 'overview');

      if (!dialog.open) {
        const origin = readPrefersReducedMotion() ? null : apertureOrigin(document.activeElement);
        const revealFromOpener = origin && typeof dialog.animate === 'function';
        if (revealFromOpener) dialog.dataset.aperture = 'true';
        dialog.showModal();
        if (revealFromOpener) {
          dialog.animate(
            [
              { clipPath: insetFrom(dialog.getBoundingClientRect(), origin), opacity: 0.45 },
              { clipPath: 'inset(0px round 10px)', opacity: 1 },
            ],
            { duration: 250, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          );
        }
        playSfx('open');
      }
    } else if (dialog.open && !isClosingRef.current) {
      closeDialogSmoothly();
    }
  }, [selectedNodeId, initialModalView, closeDialogSmoothly]);

  useEffect(() => {
    window.addEventListener('pointerdown', recordPointer, true);
    return () => window.removeEventListener('pointerdown', recordPointer, true);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      delete dialog.dataset.aperture;
      isClosingRef.current = false;
      delete dialog.dataset.closing;
      dialog.returnValue = '';
      setClosingNodeId(null);
      setView('overview');
      closeModal();
      // If the opener control was replaced on station change, move focus to the heading
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!active || active === document.body) document.getElementById('station-heading')?.focus();
      });
    };

    const onCancel = (e: Event) => {
      e.preventDefault();
      closeDialogSmoothly();
    };

    dialog.addEventListener('close', onClose);
    dialog.addEventListener('cancel', onCancel);
    return () => {
      dialog.removeEventListener('close', onClose);
      dialog.removeEventListener('cancel', onCancel);
    };
  }, [closeModal, closeDialogSmoothly]);

  useDialogLightDismiss(dialogRef, closeDialogSmoothly, { alwaysAttach: true });

  const siblingNodes = detail ? getNodesByStation(detail.stationId) : [];

  const selectDetailTab = (id: InteractiveNodeId) => {
    if (id === detail?.id && view === 'overview') return;
    playSfx('select');
    setView('overview');
    selectNode(id);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!detail) return;
    const index = siblingNodes.findIndex((node) => node.id === detail.id);
    const last = siblingNodes.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % siblingNodes.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + siblingNodes.length) % siblingNodes.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : -1;
    if (next < 0) return;
    event.preventDefault();
    const target = siblingNodes[next];
    selectDetailTab(target.id);
    requestAnimationFrame(() => document.getElementById(`detail-tab-${target.id}`)?.focus());
  };

  const handleOverviewAction = (action: NonNullable<NodeLink['action']>) => {
    if (action === 'open-tsl-lab') setView('lab');
    else if (action === 'open-assistant') setView('assistant');
    else if (action === 'compose-email') setView('composer');
    else if (action === 'open-resume') openResumeModal();
  };

  const headerEyebrow = detail
    ? isComposerView
      ? locale === 'es'
        ? 'Contacto'
        : 'Contact'
      : isAssistantView
        ? locale === 'es'
          ? 'Asistente · Respuestas predefinidas'
          : 'Assistant · Predefined answers'
        : isLabView
          ? locale === 'es'
            ? 'Laboratorio · WebGPU y TSL'
            : 'Lab · WebGPU & TSL'
          : isContactOverview ? '' : detail.category[locale]
    : '';

  const headerTitle = detail
    ? isComposerView
      ? locale === 'es'
        ? `Redactar mensaje para ${PROFILE.shortName}`
        : `Compose email to ${PROFILE.shortName}`
      : isAssistantView
        ? locale === 'es'
          ? `Preguntas sobre ${PROFILE.shortName}`
          : `Questions about ${PROFILE.shortName}`
        : isLabView
          ? locale === 'es'
            ? 'Shaders del estudio portados a TSL'
            : 'Studio shaders ported to TSL'
          : isContactOverview ? (locale === 'es' ? 'Contacto' : 'Contact') : detail.title[locale]
    : '';

  const headerSubtitle = detail
    ? isComposerView
      ? `${PROFILE.email} · ${PROFILE.location}`
      : isAssistantView
        ? locale === 'es'
          ? 'Basado en la hoja de vida · sin modelo de lenguaje'
          : 'Based on the resume · no language model'
        : isLabView
          ? 'three/webgpu r169 · WebGPURenderer · MeshBasicNodeMaterial'
          : `${detail.organization[locale]} · ${detail.period[locale]}`
    : '';

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog station-detail-dialog"
      data-layout={layout}
      data-bounded={isOverviewOpen || undefined}
      aria-labelledby="detail-dialog-title"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {detail && (
        <article className="station-detail-card flex min-h-0 flex-col">
          <header className="station-detail-header flex shrink-0 flex-col gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 sm:gap-3 sm:px-6 sm:py-5">
            <div className="flex items-start justify-between gap-4">
              <div key={`${detail.id}-hdr-${view}`} className="studio-content-swap min-w-0">
                {headerEyebrow && <p className="station-detail-eyebrow text-xs font-medium text-[var(--accent-primary)]">{headerEyebrow}</p>}
                <h2
                  id="detail-dialog-title"
                  className="mt-1 font-display text-xl font-medium leading-tight text-[var(--text-primary)] sm:text-2xl"
                >
                  {headerTitle}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">{headerSubtitle}</p>
              </div>

              <button
                type="button"
                onClick={closeDialogSmoothly}
                aria-label={locale === 'es' ? 'Cerrar panel de detalle' : 'Close detail panel'}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] studio-control"
                // Native <dialog>: the close button receives initial focus (WAI-ARIA APG)
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {siblingNodes.length > 1 && (
              <div
                role="tablist"
                aria-label={locale === 'es' ? 'Modelos de esta estación' : 'Models in this station'}
                className="detail-tabs -mx-1 flex items-center gap-3 overflow-x-auto px-1 sm:gap-5"
              >
                {siblingNodes.map((node) => {
                  const isCurrent = node.id === detail.id;
                  return (
                    <button
                      key={node.id}
                      id={`detail-tab-${node.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-controls="detail-tabpanel"
                      tabIndex={isCurrent ? 0 : -1}
                      onKeyDown={handleTabKeyDown}
                      onClick={() => selectDetailTab(node.id)}
                      className="detail-tab inline-flex min-h-10 shrink-0 items-center whitespace-nowrap px-1 text-xs font-medium"
                    >
                      {node.actionLabel[locale]}
                    </button>
                  );
                })}
              </div>
            )}
          </header>

          <div
            key={`${detail.id}-${view}`}
            id="detail-tabpanel"
            role={siblingNodes.length > 1 ? 'tabpanel' : undefined}
            aria-labelledby={siblingNodes.length > 1 ? `detail-tab-${detail.id}` : undefined}
            className="station-detail-body min-h-0 overflow-y-auto overscroll-contain"
          >
            {isComposerView ? (
              <DetailContactComposer locale={locale} onBack={() => setView('overview')} />
            ) : isAssistantView ? (
              <div className="studio-content-swap p-5 sm:p-6">
                <SubViewBackBar
                  label={locale === 'es' ? 'Volver a canales y referencias' : 'Back to channels & references'}
                  onBack={() => setView('overview')}
                />
                <Suspense fallback={
                  <p role="status" className="font-mono text-xs text-[var(--text-secondary)]">
                    {locale === 'es' ? 'Cargando preguntas…' : 'Loading questions…'}
                  </p>
                }>
                  <AssistantPanel locale={locale} onCompose={() => setView('composer')} />
                </Suspense>
              </div>
            ) : isLabView ? (
              <div className="studio-content-swap p-5 sm:p-6">
                <SubViewBackBar
                  label={locale === 'es' ? 'Volver a la ficha del proyecto' : 'Back to the project card'}
                  onBack={() => setView('overview')}
                />
                <Suspense
                  fallback={
                    <p role="status" className="font-mono text-xs text-[var(--text-secondary)]">
                      {locale === 'es' ? 'Cargando módulo WebGPU…' : 'Loading WebGPU module…'}
                    </p>
                  }
                >
                  <TslLab />
                </Suspense>
              </div>
            ) : (
              <div className="station-detail-overview studio-content-swap">
                <DetailOverviewView detail={detail} locale={locale} onAction={handleOverviewAction} />
                <div className="station-detail-visual">
                  <StationTerminal nodeId={detail.id} locale={locale} active={selectedNodeId !== null} />
                </div>
              </div>
            )}
          </div>
        </article>
      )}
    </dialog>
  );
}
