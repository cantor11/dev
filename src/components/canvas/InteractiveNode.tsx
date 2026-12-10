import { useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { OutlineSelect } from '@/components/canvas/OutlineSelect';
import { playSfx } from '@/audio/sfx';
import { InteractiveNodeContext } from '@/components/canvas/interactiveNodeContext';
import { type InteractiveNodeId } from '@/data/portfolioData';
import { NODE_DETAILS } from '@/data/portfolioDetails';
import { useInteractiveLayer } from '@/hooks/useInteractiveLayer';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

interface InteractiveNodeProps {
  nodeId: InteractiveNodeId;
  position?: [number, number, number];
  rotation?: [number, number, number];
  children: ReactNode;
}

const SCALE_DEFAULT = 1;
const SCALE_HOVER = 1.045;
const LIFT_HOVER = 0.042;
const DRAG_THRESHOLD_PX = 6;

export function InteractiveNode({
  nodeId,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  children,
}: InteractiveNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const baseY = position[1];

  const isHovered = usePortfolioStore((s) => s.hoveredNodeId === nodeId);
  const isSelected = usePortfolioStore((s) => s.selectedNodeId === nodeId);
  const arcadeActive = usePortfolioStore((s) => s.arcadeActive);
  const setHoveredNode = usePortfolioStore((s) => s.setHoveredNode);
  const selectNode = usePortfolioStore((s) => s.selectNode);
  // Only the station in view is interactive: models of other stations that
  // show up in the background must not hover or open their card.
  const stationId = NODE_DETAILS[nodeId].stationId;
  const canInteract = usePortfolioStore(
    (s) => s.currentSection === stationId && !s.isTransitioning && !s.arcadeActive && s.sceneEntrance !== 'flying',
  );
  const highlighted = !arcadeActive && (isHovered || isSelected);

  useEffect(() => {
    if (!canInteract) {
      pointerDownPos.current = null;
      if (usePortfolioStore.getState().hoveredNodeId === nodeId) setHoveredNode(null);
    }
  }, [canInteract, nodeId, setHoveredNode]);

  // Only the station in view takes part in raycasting: the others leave the
  // interactive layer, so a pointer move tests a handful of meshes, not all
  useInteractiveLayer(groupRef, canInteract);

  // Every node reads the shared hover state, so moving between nested nodes
  // (the skills hub and its crown) never leaves the cursor in the wrong state
  useEffect(() => {
    document.body.style.cursor = usePortfolioStore.getState().hoveredNodeId ? 'pointer' : 'auto';
    return () => {
      if (usePortfolioStore.getState().hoveredNodeId === null) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [isHovered]);

  useFrame(({ frameloop, invalidate }, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const state = usePortfolioStore.getState();
    const isHighlighted = !state.arcadeActive && (state.hoveredNodeId === nodeId || state.selectedNodeId === nodeId);
    const targetScale = isHighlighted ? SCALE_HOVER : SCALE_DEFAULT;
    const targetY = isHighlighted ? baseY + LIFT_HOVER : baseY;
    // Restore the monitor plane before the arcade aligns to it and freezes the scene.
    if (state.arcadeActive || (Math.abs(group.scale.x - targetScale) < 1e-4 && Math.abs(group.position.y - targetY) < 1e-4)) {
      if (group.scale.x !== targetScale) group.scale.setScalar(targetScale);
      if (group.position.y !== targetY) group.position.y = targetY;
      return;
    }
    const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, 11, delta);
    const nextY = THREE.MathUtils.damp(group.position.y, targetY, 11, delta);
    group.scale.setScalar(nextScale);
    group.position.y = nextY;
    if (frameloop === 'demand') invalidate();
  });

  // Inactive nodes let the event through (no stopPropagation) so an object of
  // the current station behind them can still receive it.
  const handlePointerEnter = (e: ThreeEvent<PointerEvent>) => {
    if (!canInteract) return;
    e.stopPropagation();
    if (usePortfolioStore.getState().hoveredNodeId !== nodeId) playSfx('tick');
    setHoveredNode(nodeId);
  };

  const handlePointerLeave = (e: ThreeEvent<PointerEvent>) => {
    if (!canInteract) return;
    e.stopPropagation();
    if (usePortfolioStore.getState().hoveredNodeId === nodeId) {
      setHoveredNode(null);
    }
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!canInteract) return;
    e.stopPropagation();
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    const down = pointerDownPos.current;
    pointerDownPos.current = null;
    if (!canInteract || !down) return;
    e.stopPropagation();
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) <= DRAG_THRESHOLD_PX) {
      playSfx('select');
      selectNode(nodeId);
    }
  };

  return (
    <InteractiveNodeContext.Provider value={nodeId}>
      <OutlineSelect enabled={highlighted}>
        <group
          ref={groupRef}
          name={`interactive-${nodeId}`}
          position={position}
          rotation={rotation}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          {children}
        </group>
      </OutlineSelect>
    </InteractiveNodeContext.Provider>
  );
}
