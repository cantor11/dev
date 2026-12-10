import { create } from 'zustand';
import { readPrefersReducedMotion, saveMotionChoice } from '@/hooks/usePrefersReducedMotion';
import {
  type InteractiveNodeId,
  type Locale,
  type StationId,
  STATIONS,
  getStationById,
  getStationFromHash,
} from '@/data/portfolioData';
import {
  LOCALE_STORAGE_KEY,
  portfolioLocalePath,
  readInitialLocale,
  readInitialTheme,
  readSavedPreference,
  THEME_STORAGE_KEY,
} from '@/utils/preferences';

export type ThemeMode = 'dark' | 'light';
export type QualityPreset = 'performance' | 'balanced' | 'ultra';
export type AudioStatus = 'idle' | 'playing' | 'paused';
/** `landing`: 2D cover. `world`: 3D portfolio (mounted lazily). `classic`: the same content as plain HTML, no WebGL. */
export type AppPhase = 'landing' | 'world' | 'classic';

/** Why the classic view opened on its own (shown as a short notice). */
export type ClassicNotice = 'none' | 'no-webgl' | 'software' | 'scene-error';

/** Which view the detail dialog opens on (contact card: composer or assistant). */
export type ModalView = 'overview' | 'composer' | 'assistant';


/** Lazy Rapier chunk behind "Registrar pedido". */
export type PhysicsStatus = 'idle' | 'loading' | 'failed';

export interface ArcadeBounds {
  left: number;
  top: number;
  width: number;
  height: number;
  expanded: boolean;
  gameScale: number;
}

export interface RenderTelemetryStats {
  fps: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

export interface PortfolioState {
  appPhase: AppPhase;
  classicNotice: ClassicNotice;
  /** True while the CLI/ASCII boot transition overlay covers the 2D classic view. */
  classicBootActive: boolean;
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
  initialModalView: ModalView;
  resumeModalOpen: boolean;
  openResumeModal: () => void;
  closeResumeModal: () => void;
  locale: Locale;
  theme: ThemeMode;
  qualityPreset: QualityPreset;
  autoQuality: boolean;
  ambientMotion: boolean;
  /** Visitor preference (persisted). Playback still waits for a first gesture. */
  soundEnabled: boolean;
  /** Interface sound effects (persisted, independent from the music). */
  sfxEnabled: boolean;
  /** Single-key station shortcuts (1 to 5, arrows). Can be turned off (WCAG 2.1.4). */
  keyboardShortcuts: boolean;
  setKeyboardShortcuts: (enabled: boolean) => void;
  /** Bumped by the "Empujar paquetes" button: the physics demo kicks every parcel. */
  parcelPushes: number;
  pushParcels: () => void;
  audioStatus: AudioStatus;
  renderStats: RenderTelemetryStats;
  isAssetReady: boolean;
  /** The loader curtains, opening flight and normal tour are separate rendering phases. */
  sceneEntrance: 'loading' | 'revealed' | 'flying' | 'settled';
  /** The 3D scene threw (asset, shader or chunk): the loader steps aside for the fallback. */
  sceneError: boolean;
  /** The GPU dropped the WebGL context (common when mobile browsers background a tab). */
  contextLost: boolean;
  /** Bumped to remount the canvas with a fresh WebGL context. */
  sceneEpoch: number;
  physicsStatus: PhysicsStatus;
  reportSceneError: () => void;
  setContextLost: (lost: boolean) => void;
  remountScene: () => void;
  setPhysicsStatus: (status: PhysicsStatus) => void;
  /** The game menu or a game is visible on the desk monitor. */
  arcadeActive: boolean;
  arcadeReturning: boolean;
  arcadeBounds: ArcadeBounds | null;
  startArcade: () => void;
  exitArcade: () => void;
  finishArcadeReturn: () => void;
  setArcadeBounds: (bounds: ArcadeBounds) => void;
  /** GSS physics demo: orders dropped into the tray during this visit. */
  ordersPlaced: number;
  placeOrder: () => void;
  resetOrders: () => void;
  enterPortfolio: (section?: StationId) => void;
  /** Opens the HTML version of the portfolio (from the cover, the HUD or a fallback). */
  openClassic: (notice?: ClassicNotice, options?: { animate?: boolean }) => void;
  /** Marks the CLI/ASCII 2D boot transition finished and reveals the classic page. */
  finishClassicBoot: () => void;
  /** Back to the 2D cover from the 3D view or the classic view. */
  returnToLanding: () => void;
  navigateTo: (
    section: StationId,
    options?: { syncHistory?: boolean; direction?: 1 | -1 },
  ) => void;
  setFlightDuration: (ms: number) => void;
  stepStation: (direction: -1 | 1) => void;
  completeTransition: (section: StationId, requestId: number) => void;
  setHoveredNode: (nodeId: InteractiveNodeId | null) => void;
  selectNode: (nodeId: InteractiveNodeId | null, options?: { view?: ModalView }) => void;
  closeModal: () => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setQualityPreset: (preset: QualityPreset) => void;
  setAutoQuality: (enabled: boolean) => void;
  /** `remember: false` for automatic changes that must not become a saved choice. */
  setAmbientMotion: (enabled: boolean, options?: { remember?: boolean }) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setAudioStatus: (status: AudioStatus) => void;
  stepDownQuality: () => void;
  setRenderStats: (stats: RenderTelemetryStats) => void;
  setAssetReady: (ready: boolean) => void;
  setSceneEntrance: (phase: PortfolioState['sceneEntrance']) => void;
  syncFromHash: (hash: string) => void;
}

const CLASSIC_HASH = '#clasica';
/** Set right before a recovery reload so the visitor lands back in the 3D view. */
export const RESUME_3D_KEY = 'jc-portfolio-resume';

function consumeResumeFlag(): boolean {
  try {
    if (window.sessionStorage.getItem(RESUME_3D_KEY) !== 'world') return false;
    window.sessionStorage.removeItem(RESUME_3D_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * A refresh always starts on the cover, whatever view or section was in the
 * URL. The only exception is the recovery reload, which asks to come back
 * into the 3D view (see utils/recovery).
 */
const initialPhase: AppPhase = typeof window !== 'undefined' && consumeResumeFlag() ? 'world' : 'landing';
if (typeof window !== 'undefined' && initialPhase === 'landing' && window.location.hash) {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

const initialSection: StationId =
  initialPhase === 'world' && typeof window !== 'undefined'
    ? (getStationFromHash(window.location.hash) ?? 'sobre-mi')
    : 'sobre-mi';

// The visitor's in-site motion choice wins over the OS setting (see the hook)
const prefersReducedMotion = readPrefersReducedMotion();

const SOUND_PREFERENCE_KEY = 'jc-portfolio-sound';
const SFX_PREFERENCE_KEY = 'jc-portfolio-sfx';
const SHORTCUTS_PREFERENCE_KEY = 'jc-portfolio-shortcuts';
const LOCALE_KEY = LOCALE_STORAGE_KEY;
/** Saved only when the visitor picks a profile by hand (automatic tuning stays off then). */
const QUALITY_KEY = 'jc-portfolio-quality';
const THEME_KEY = THEME_STORAGE_KEY;
function readOnOffPreference(key: string): boolean {
  return readSavedPreference(key) !== 'off';
}

function persistValue(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Blocked storage: the choice lasts for this visit only
  }
}

function persistOnOffPreference(key: string, enabled: boolean): void {
  persistValue(key, enabled ? 'on' : 'off');
}

/**
 * A manual choice wins. Otherwise modest hardware (4 GB or less, 4 cores or
 * fewer) starts on Rendimiento instead of waiting for the FPS monitor to
 * step down after a few janky seconds.
 */
function readInitialQuality(): { preset: QualityPreset; auto: boolean } {
  try {
    const saved = window.localStorage.getItem(QUALITY_KEY);
    if (saved === 'performance' || saved === 'balanced' || saved === 'ultra') return { preset: saved, auto: false };
  } catch {
    // Fall through to the hardware hint
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowEnd =
    (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) ||
    (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4);
  return { preset: lowEnd ? 'performance' : 'balanced', auto: true };
}

/** Keeps the document language in sync with the visitor's choice. */
function syncDocumentLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  const spanish = portfolioLocalePath('es');
  const english = portfolioLocalePath('en');
  const { pathname, search, hash } = window.location;
  const target = portfolioLocalePath(locale);
  const portfolioPaths = [
    spanish, english, spanish.slice(0, -1), english.slice(0, -1), spanish + 'index.html', english + 'index.html',
  ];
  if (pathname !== target && portfolioPaths.includes(pathname)) {
    window.history.replaceState(window.history.state, '', target + search + hash);
  }
}

const THEME_COLOR: Record<ThemeMode, string> = {
  dark: '#11100e',
  light: '#eae5da',
};

function syncDocumentTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  // The first matching theme-color controls the browser chrome on mobile.
  meta.removeAttribute('media');
  meta.setAttribute('data-dynamic', 'true');
  meta.content = THEME_COLOR[theme];
}

const initialLocale: Locale = typeof window === 'undefined' ? 'es' : readInitialLocale();
const initialTheme: ThemeMode = typeof window === 'undefined' ? 'dark' : readInitialTheme();
const initialQuality = typeof window === 'undefined' ? { preset: 'balanced' as const, auto: true } : readInitialQuality();
// Applied before the first render so neither the language nor the theme flashes
syncDocumentLocale(initialLocale);
syncDocumentTheme(initialTheme);

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  appPhase: initialPhase,
  classicNotice: 'none',
  classicBootActive: false,
  currentSection: initialSection,
  targetSection: initialSection,
  isTransitioning: false,
  transitionRequestId: 0,
  flightDurationMs: 1600,
  navDirection: 1,
  hoveredNodeId: null,
  selectedNodeId: null,
  focusedNodeId: null,
  initialModalView: 'overview',
  resumeModalOpen: false,
  locale: initialLocale,
  theme: initialTheme,
  qualityPreset: initialQuality.preset,
  autoQuality: initialQuality.auto,
  ambientMotion: !prefersReducedMotion,
  soundEnabled: readOnOffPreference(SOUND_PREFERENCE_KEY),
  sfxEnabled: readOnOffPreference(SFX_PREFERENCE_KEY),
  keyboardShortcuts: readOnOffPreference(SHORTCUTS_PREFERENCE_KEY),
  parcelPushes: 0,
  audioStatus: 'idle',
  renderStats: {
    fps: 60,
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
  },
  isAssetReady: false,
  sceneEntrance: 'loading',
  sceneError: false,
  contextLost: false,
  sceneEpoch: 0,
  physicsStatus: 'idle',
  arcadeActive: false,
  arcadeReturning: false,
  arcadeBounds: null,
  ordersPlaced: 0,

  startArcade: () => {
    set({
      arcadeActive: true,
      arcadeReturning: false,
      arcadeBounds: null,
      selectedNodeId: null,
      focusedNodeId: null,
      hoveredNodeId: null,
      initialModalView: 'overview',
    });
  },

  placeOrder: () => set({ ordersPlaced: get().ordersPlaced + 1 }),

  resetOrders: () => {
    if (get().ordersPlaced !== 0) set({ ordersPlaced: 0 });
  },

  exitArcade: () => {
    const { arcadeActive, arcadeBounds } = get();
    if (arcadeActive) set({ arcadeActive: false, arcadeReturning: arcadeBounds !== null, arcadeBounds: null });
  },

  finishArcadeReturn: () => {
    if (get().arcadeReturning) set({ arcadeReturning: false });
  },

  setArcadeBounds: (arcadeBounds) => { if (get().arcadeActive) set({ arcadeBounds }); },

  enterPortfolio: (section) => {
    const target = section ?? get().targetSection;
    if (typeof window !== 'undefined') {
      const targetHash = getStationById(target).hash;
      if (window.location.hash !== targetHash) {
        window.history.replaceState({ section: target }, '', targetHash);
      }
    }
    // Every entry into the 3D world starts fresh so loader, blinds, mesh reveal
    // and opening flight replay cleanly even when GLBs are already cached
    set({
      appPhase: 'world',
      classicNotice: 'none',
      classicBootActive: false,
      isAssetReady: false,
      sceneEntrance: 'loading',
      sceneError: false,
      currentSection: target,
      targetSection: target,
      isTransitioning: false,
      selectedNodeId: null,
      focusedNodeId: null,
    });
  },

  openClassic: (notice, options) => {
    if (typeof window !== 'undefined' && !window.location.hash.startsWith(CLASSIC_HASH)) {
      window.history.replaceState(null, '', CLASSIC_HASH);
    }
    const resolvedNotice = notice ?? 'none';
    const shouldBoot = Boolean(options?.animate) && resolvedNotice === 'none' && !readPrefersReducedMotion();
    set({
      appPhase: 'classic',
      classicNotice: resolvedNotice,
      classicBootActive: shouldBoot,
      isAssetReady: false,
      sceneEntrance: 'loading',
      sceneError: false,
      contextLost: false,
      selectedNodeId: null,
      focusedNodeId: null,
      hoveredNodeId: null,
      arcadeActive: false,
      arcadeReturning: false,
      arcadeBounds: null,
      isTransitioning: false,
    });
  },

  finishClassicBoot: () => {
    set({ classicBootActive: false });
  },

  returnToLanding: () => {
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    set({
      appPhase: 'landing',
      classicNotice: 'none',
      classicBootActive: false,
      selectedNodeId: null,
      focusedNodeId: null,
      hoveredNodeId: null,
      arcadeActive: false,
      arcadeReturning: false,
      arcadeBounds: null,
      isTransitioning: false,
      isAssetReady: false,
      sceneEntrance: 'loading',
      sceneError: false,
      contextLost: false,
    });
  },

  navigateTo: (section, options) => {
    const { targetSection, isTransitioning, transitionRequestId, focusedNodeId, arcadeActive } = get();
    if (section === targetSection && !isTransitioning && !focusedNodeId && !arcadeActive) {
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
      initialModalView: 'overview',
      arcadeActive: false,
      arcadeReturning: false,
      arcadeBounds: null,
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
      initialModalView: options?.view ?? 'overview',
      arcadeActive: false,
      arcadeReturning: false,
      arcadeBounds: null,
    });
  },

  closeModal: () => {
    set({
      selectedNodeId: null,
      focusedNodeId: null,
      initialModalView: 'overview',
    });
  },

  openResumeModal: () => set({ resumeModalOpen: true }),

  closeResumeModal: () => set({ resumeModalOpen: false }),

  setLocale: (locale) => {
    syncDocumentLocale(locale);
    persistValue(LOCALE_KEY, locale);
    set({ locale });
  },

  toggleLocale: () => {
    get().setLocale(get().locale === 'es' ? 'en' : 'es');
  },

  setTheme: (theme) => {
    syncDocumentTheme(theme);
    persistValue(THEME_KEY, theme);
    set({ theme });
  },

  toggleTheme: () => {
    get().setTheme(get().theme === 'dark' ? 'light' : 'dark');
  },

  setKeyboardShortcuts: (keyboardShortcuts) => {
    persistOnOffPreference(SHORTCUTS_PREFERENCE_KEY, keyboardShortcuts);
    set({ keyboardShortcuts });
  },

  pushParcels: () => set({ parcelPushes: get().parcelPushes + 1 }),

  setQualityPreset: (qualityPreset) => {
    persistValue(QUALITY_KEY, qualityPreset);
    set({ qualityPreset, autoQuality: false });
  },

  setAutoQuality: (autoQuality) => {
    // Back to automatic: forget the manual profile
    if (autoQuality) {
      try {
        window.localStorage.removeItem(QUALITY_KEY);
      } catch {
        // Nothing saved to forget
      }
    }
    set({ autoQuality });
  },

  setAmbientMotion: (ambientMotion, options) => {
    if (options?.remember !== false) saveMotionChoice(ambientMotion);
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
  setSceneEntrance: (sceneEntrance) => set({ sceneEntrance }),

  reportSceneError: () => {
    set({
      sceneError: true,
      sceneEntrance: 'settled',
      contextLost: false,
      selectedNodeId: null,
      focusedNodeId: null,
      arcadeActive: false,
      arcadeReturning: false,
      arcadeBounds: null,
    });
  },

  setContextLost: (contextLost) => {
    // Once a scene asset/render error owns the screen, never stack the context-lost banner on top
    if (contextLost && get().sceneError) return;
    if (get().contextLost !== contextLost) set({ contextLost });
  },

  remountScene: () => set({
    sceneEpoch: get().sceneEpoch + 1,
    isAssetReady: false,
    sceneEntrance: 'loading',
    contextLost: false,
    sceneError: false,
    arcadeReturning: false,
    arcadeBounds: null,
  }),

  setPhysicsStatus: (physicsStatus) => {
    if (get().physicsStatus !== physicsStatus) set({ physicsStatus });
  },

  syncFromHash: (hash) => {
    syncDocumentLocale(get().locale);
    const section = getStationFromHash(hash) ?? 'sobre-mi';
    get().navigateTo(section, { syncHistory: false });
  },
}));
