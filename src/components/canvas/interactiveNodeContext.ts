import { createContext, useContext } from 'react';
import type { InteractiveNodeId } from '@/data/portfolioData';

/** Lets nested models know which interactive node they belong to (hover scan, activity). */
export const InteractiveNodeContext = createContext<InteractiveNodeId | null>(null);

export function useInteractiveNodeId(): InteractiveNodeId | null {
  return useContext(InteractiveNodeContext);
}
