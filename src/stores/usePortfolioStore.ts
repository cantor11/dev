import { create } from 'zustand';
import {
  type InteractiveNodeId,
  type Locale,
  type StationId,
  STATIONS,
  getStationById,
  getStationFromHash,
} from '@/data/portfolioData';

export type ThemeMode = 'dark' | 'light';
export type QualityPreset = 'performance' | 'balanced' | 'ultra';
export type AudioStatus = 'idle' | 'playing' | 'paused';
/** `landing`: 2D cover. `world`: 3D portfolio (mounted lazily). */
export type AppPhase = 'landing' | 'world';

export interface RenderTelemetryStats {
  fps: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

export interface PortfolioState {
  appPhase: AppPhase;
  currentSection: StationId;
  targetSection: StationId;
  isTransitioning: boolean;
  transitionRequestId: number;
  /** Duration of the current camera flight, so HUD progress matches the camera. */
  flightDurationMs: number;
  /** +1 when moving forward through the stations, -1 when moving back. */
  navDirection: 1 | -1;
  hoveredNodeId: InteractiveNodeId | null;
  selectedNodeId: InteractiveNodeId | null;
  focusedNodeId: InteractiveNodeId | null;
  openComposerOnModal: boolean;
  locale: Locale;
  theme: ThemeMode;
  qualityPreset: QualityPreset;
  autoQuality: boolean;
  ambientMotion: boolean;
  /** Visitor preference (persisted). Playback still waits for a first gesture. */
  soundEnabled: boolean;
  /** Interface sound effects (persisted, independent from the music). */
  sfxEnabled: boolean;
  audioStatus: AudioStatus;
  renderStats: RenderTelemetryStats;
  isAssetReady: boolean;
  dracoInitMs: number | null;
  raycastTimeMs: number;
  enterPortfolio: (section?: StationId) => void;
  navigateTo: (
    section: StationId,
    options?: { syncHistory?: boolean; direction?: 1 | -1 },
  ) => void;
  setFlightDuration: (ms: number) => void;
  stepStation: (direction: -1 | 1) => void;
  completeTransition: (section: StationId, requestId: number) => void;
  setHoveredNode: (nodeId: InteractiveNodeId | null) => void;
  selectNode: (nodeId: InteractiveNodeId | null, options?: { openComposer?: boolean }) => void;
  closeModal: () => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setQualityPreset: (preset: QualityPreset) => void;
  setAutoQuality: (enabled: boolean) => void;
  setAmbientMotion: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setAudioStatus: (status: AudioStatus) => void;
  stepDownQuality: () => void;
  setRenderStats: (stats: RenderTelemetryStats) => void;
  setAssetReady: (ready: boolean) => void;
  setDracoInitMs: (ms: number) => void;
  setRaycastTimeMs: (ms: number) => void;
  syncFromHash: (hash: string) => void;
}

const initialSection: StationId =
  typeof window !== 'undefined'
    ? (getStationFromHash(window.location.hash) ?? 'sobre-mi')
    : 'sobre-mi';

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const SOUND_PREFERENCE_KEY = 'jc-portfolio-sound';
const SFX_PREFERENCE_KEY = 'jc-portfolio-sfx';

function readOnOffPreference(key: string): boolean {
  try {
    return typeof window === 'undefined' || window.localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

function persistOnOffPreference(key: string, enabled: boolean): void {
  try {
    window.localStorage.setItem(key, enabled ? 'on' : 'off');
  } catch {
    // Private mode or blocked storage: the preference simply lasts for this visit
  }
}

function syncDocumentTheme(theme: ThemeMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
  }
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  appPhase: 'landing',
  currentSection: initialSection,
  targetSection: initialSection,
  isTransitioning: false,
  transitionRequestId: 0,
  flightDurationMs: 1600,
  navDirection: 1,
  hoveredNodeId: null,
  selectedNodeId: null,
  focusedNodeId: null,
  openComposerOnModal: false,
  locale: 'es',
  theme: 'dark',
  qualityPreset: 'balanced',
  autoQuality: true,
  ambientMotion: !prefersReducedMotion,
  soundEnabled: readOnOffPreference(SOUND_PREFERENCE_KEY),
  sfxEnabled: readOnOffPreference(SFX_PREFERENCE_KEY),
  audioStatus: 'idle',
  renderStats: {
    fps: 60,
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
  },
  isAssetReady: false,
  dracoInitMs: null,
  raycastTimeMs: 0,

  enterPortfolio: (section) => {
    const target = section ?? get().targetSection;
    if (typeof window !== 'undefined') {
      const targetHash = getStationById(target).hash;
      if (window.location.hash !== targetHash) {
        window.history.replaceState({ section: target }, '', targetHash);
      }
    }
    // The camera rig snaps to the target on first mount, so no flight is queued
    set({
      appPhase: 'world',
      currentSection: target,
      targetSection: target,
      isTransitioning: false,
      selectedNodeId: null,
      focusedNodeId: null,
    });
  },

  navigateTo: (section, options) => {
    const { targetSection, isTransitioning, transitionRequestId, focusedNodeId } = get();
    if (section === targetSection && !isTransitioning && !focusedNodeId) {
      return;
    }

    const nextRequestId = transitionRequestId + 1;
    const fromIndex = STATIONS.findIndex((s) => s.id === targetSection);
    const toIndex = STATIONS.findIndex((s) => s.id === section);
    const navDirection: 1 | -1 = options?.direction ?? (toIndex >= fromIndex ? 1 : -1);

    if (options?.syncHistory !== false && typeof window !== 'undefined') {
      const targetHash = getStationById(section).hash;
      if (window.location.hash !== targetHash) {
        window.history.pushState({ section }, '', targetHash);
      }
    }

    set({
      targetSection: section,
      isTransitioning: true,
      transitionRequestId: nextRequestId,
      navDirection,
      selectedNodeId: null,
      focusedNodeId: null,
      openComposerOnModal: false,
    });
  },

  stepStation: (direction) => {
    const { targetSection, navigateTo } = get();
    const currentIndex = STATIONS.findIndex((s) => s.id === targetSection);
    const nextIndex = (currentIndex + direction + STATIONS.length) % STATIONS.length;
    navigateTo(STATIONS[nextIndex].id, { direction });
  },

  completeTransition: (section, requestId) => {
    const { transitionRequestId } = get();
    if (requestId !== transitionRequestId) {
      return;
    }
    set({
      currentSection: section,
      targetSection: section,
      isTransitioning: false,
    });
  },

  setFlightDuration: (flightDurationMs) => {
    if (get().flightDurationMs !== flightDurationMs) set({ flightDurationMs });
  },

  setHoveredNode: (nodeId) => {
    if (get().hoveredNodeId === nodeId) return;
    set({ hoveredNodeId: nodeId });
  },

  selectNode: (nodeId, options) => {
    set({
      selectedNodeId: nodeId,
      focusedNodeId: nodeId,
      openComposerOnModal: Boolean(options?.openComposer),
    });
  },

  closeModal: () => {
    set({
      selectedNodeId: null,
      focusedNodeId: null,
      openComposerOnModal: false,
    });
  },

  setLocale: (locale) => set({ locale }),

  toggleLocale: () => {
    set((state) => ({ locale: state.locale === 'es' ? 'en' : 'es' }));
  },

  setTheme: (theme) => {
    syncDocumentTheme(theme);
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    syncDocumentTheme(next);
    set({ theme: next });
  },

  setQualityPreset: (qualityPreset) => {
    set({ qualityPreset, autoQuality: false });
  },

  setAutoQuality: (autoQuality) => {
    set({ autoQuality });
  },

  setAmbientMotion: (ambientMotion) => {
    set({ ambientMotion });
  },

  setSoundEnabled: (soundEnabled) => {
    persistOnOffPreference(SOUND_PREFERENCE_KEY, soundEnabled);
    set({ soundEnabled });
  },

  setSfxEnabled: (sfxEnabled) => {
    persistOnOffPreference(SFX_PREFERENCE_KEY, sfxEnabled);
    set({ sfxEnabled });
  },

  setAudioStatus: (audioStatus) => set({ audioStatus }),

  stepDownQuality: () => {
    const { qualityPreset, autoQuality } = get();
    if (!autoQuality) return;
    if (qualityPreset === 'ultra') {
      set({ qualityPreset: 'balanced' });
    } else if (qualityPreset === 'balanced') {
      set({ qualityPreset: 'performance' });
    }
  },

  setRenderStats: (renderStats) => {
    set({ renderStats });
  },

  setAssetReady: (ready) => set({ isAssetReady: ready }),

  setDracoInitMs: (ms) => set({ dracoInitMs: ms }),

  setRaycastTimeMs: (ms) => set({ raycastTimeMs: ms }),

  syncFromHash: (hash) => {
    const section = getStationFromHash(hash) ?? 'sobre-mi';
    get().navigateTo(section, { syncHistory: false });
  },
}));
