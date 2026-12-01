import { ChevronLeft, ChevronRight, Gamepad2, Hand, Mail, MessageSquare, PackagePlus, RotateCcw } from 'lucide-react';
import {
  getStationById,
  NODE_DETAILS,
  type InteractiveNodeId,
} from '@/data/portfolioData';
import { ScrambleText } from '@/components/motion/ScrambleText';
import { prefetchOrderDrop } from '@/pages/portfolio/world/gss/loadOrderDrop';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

export function BottomTelemetryHUD() {
  const currentSection = usePortfolioStore((s) => s.currentSection);
  const targetSection = usePortfolioStore((s) => s.targetSection);
  const hoveredNodeId = usePortfolioStore((s) => s.hoveredNodeId);
  const focusedNodeId = usePortfolioStore((s) => s.focusedNodeId);
  const locale = usePortfolioStore((s) => s.locale);
  const navDirection = usePortfolioStore((s) => s.navDirection);
  const stepStation = usePortfolioStore((s) => s.stepStation);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  const arcadeActive = usePortfolioStore((s) => s.arcadeActive);
  const startArcade = usePortfolioStore((s) => s.startArcade);
  const ordersPlaced = usePortfolioStore((s) => s.ordersPlaced);
  const placeOrder = usePortfolioStore((s) => s.placeOrder);
  const physicsStatus = usePortfolioStore((s) => s.physicsStatus);
  const pushParcels = usePortfolioStore((s) => s.pushParcels);
  const resetOrders = usePortfolioStore((s) => s.resetOrders);

  const station = getStationById(targetSection || currentSection);

  const stationNodes = (Object.keys(NODE_DETAILS) as InteractiveNodeId[])
    .map((id) => NODE_DETAILS[id])
    .filter((d) => d.stationId === station.id);

  // The arcade overlay takes this slot while Packet Runner is played
  if (arcadeActive) return null;

  return (
    <section
      id="station-actions"
      aria-labelledby="station-heading"
      className="hud-safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Announced once the camera arrives, not on every keystroke of the scramble */}
      <p className="sr-only" aria-live="polite">
        {locale === 'es'
          ? `Estación ${getStationById(currentSection).index} de 5: ${getStationById(currentSection).label.es}`
          : `Station ${getStationById(currentSection).index} of 5: ${getStationById(currentSection).label.en}`}
      </p>
      <div className="pointer-events-auto mx-auto flex max-w-7xl flex-col gap-2.5 rounded-[6px] px-3.5 py-2.5 studio-surface sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => stepStation(-1)}
              aria-label={locale === 'es' ? 'Estación anterior' : 'Previous station'}
              className="inline-flex items-center justify-center rounded-[6px] px-2.5 py-1.5 transition-colors studio-control"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => stepStation(1)}
              aria-label={locale === 'es' ? 'Siguiente estación' : 'Next station'}
              className="inline-flex items-center justify-center rounded-[6px] px-2.5 py-1.5 transition-colors studio-control"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            key={station.id}
            className={`${navDirection === 1 ? 'swap-forward' : 'swap-back'} min-w-0`}
          >
            <h2
              id="station-heading"
              tabIndex={-1}
              className="truncate text-sm font-medium text-[var(--text-primary)] outline-none"
            >
              <span className="mr-2 font-mono text-xs text-[var(--accent-primary)]">
                0{station.index} / 05
              </span>
              <ScrambleText text={station.shortLabel[locale]} animateOnMount />
            </h2>
            <p className="truncate text-xs text-[var(--text-secondary)]">
              {station.subtitle[locale]}
            </p>
          </div>
        </div>

        <div key={`actions-${station.id}`} className="swap-actions flex flex-wrap items-center gap-2">
          {stationNodes.map((node, index) => {
            const isNodeHovered = hoveredNodeId === node.id || focusedNodeId === node.id;
            const isPrimaryAction = index === 0;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => selectNode(node.id)}
                className={`inline-flex items-center gap-2 rounded-[6px] px-3 py-1.5 text-xs font-medium transition ${
                  isNodeHovered
                    ? 'border border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : isPrimaryAction
                      ? 'font-semibold studio-cta'
                      : 'studio-control'
                }`}
              >
                <span>{node.actionLabel[locale]}</span>
              </button>
            );
          })}

          {station.id === 'experiencia' && (
            <button
              type="button"
              onClick={placeOrder}
              onPointerEnter={prefetchOrderDrop}
              onFocus={prefetchOrderDrop}
              disabled={currentSection !== 'experiencia' || physicsStatus === 'failed'}
              aria-busy={physicsStatus === 'loading'}
              aria-describedby="orders-status"
              className="inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition studio-control disabled:opacity-50"
            >
              <PackagePlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{locale === 'es' ? 'Registrar pedido' : 'Place order'}</span>
              {ordersPlaced > 0 && (
                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                  {String(ordersPlaced).padStart(2, '0')}
                </span>
              )}
            </button>
          )}
          {station.id === 'experiencia' && ordersPlaced > 0 && physicsStatus === 'idle' && (
            <button
              type="button"
              onClick={pushParcels}
              disabled={currentSection !== 'experiencia'}
              className="inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition studio-control disabled:opacity-50"
            >
              <Hand className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{locale === 'es' ? 'Empujar paquetes' : 'Push parcels'}</span>
            </button>
          )}
          {station.id === 'experiencia' && ordersPlaced > 0 && (
            <button
              type="button"
              onClick={resetOrders}
              className="inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition studio-control"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{locale === 'es' ? 'Reiniciar pedidos' : 'Reset orders'}</span>
            </button>
          )}
          {station.id === 'experiencia' && (
            <span id="orders-status" className="sr-only" aria-live="polite">
              {physicsStatus === 'failed'
                ? locale === 'es'
                  ? 'La demostración de física no pudo cargar.'
                  : 'The physics demo could not load.'
                : physicsStatus === 'loading'
                  ? locale === 'es'
                    ? 'Cargando la física…'
                    : 'Loading physics…'
                  : ordersPlaced > 0
                    ? locale === 'es'
                      ? `${ordersPlaced} pedidos registrados.`
                      : `${ordersPlaced} orders placed.`
                    : ''}
            </span>
          )}

          {station.id === 'sobre-mi' && (
            <button
              id="arcade-launch"
              type="button"
              onClick={startArcade}
              className="inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition studio-control"
            >
              <Gamepad2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{locale === 'es' ? 'Jugar en el PC' : 'Play on the PC'}</span>
            </button>
          )}

          {station.id === 'contacto' && (
            <>
              <button
                type="button"
                onClick={() => selectNode('contact-terminal', { view: 'assistant' })}
                className="inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition studio-control"
              >
                <MessageSquare
                  className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>{locale === 'es' ? 'Preguntar al asistente' : 'Ask the assistant'}</span>
              </button>
              <button
                type="button"
                onClick={() => selectNode('contact-terminal', { view: 'composer' })}
                className="inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition studio-control"
              >
                <Mail
                  className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>{locale === 'es' ? 'Escribir correo' : 'Write email'}</span>
              </button>

            </>
          )}
        </div>
      </div>
    </section>
  );
}
