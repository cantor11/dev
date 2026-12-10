import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ARCADE_SCREEN,
  getStationById,
  STATIONS,
  type StationId,
} from '@/data/portfolioData';
import { NODE_DETAILS } from '@/data/portfolioDetails';
import { playSfx } from '@/audio/sfx';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { type PortfolioState, usePortfolioStore } from '@/stores/usePortfolioStore';
import { computeTargetDpr } from '@/utils/qualityDpr';

const MIN_POLAR_RAD = THREE.MathUtils.degToRad(15);
const MAX_POLAR_RAD = THREE.MathUtils.degToRad(85);

/** Idle drift: after this many seconds without input the camera sways slowly. */
const IDLE_DRIFT_DELAY_S = 6;
const IDLE_DRIFT_AMPLITUDE_RAD = THREE.MathUtils.degToRad(7);
const IDLE_DRIFT_SPEED = 0.18;
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const ORBIT_MIN_DISTANCE = 3.0;
const ORBIT_MAX_DISTANCE = 22;
/** Lets the camera sit close to the monitor while playing. */
const ARCADE_MIN_DISTANCE = 0.3;

function getResponsiveCameraCoords(
  camPos: [number, number, number],
  targetPos: [number, number, number],
): [number, number, number] {
  if (typeof window === 'undefined') return camPos;
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  if (aspect >= 1.0) return camPos;
  const scale = aspect < 0.65 ? 1.85 : 1.3;
  const dx = camPos[0] - targetPos[0];
  const dy = camPos[1] - targetPos[1];
  const dz = camPos[2] - targetPos[2];
  return [
    targetPos[0] + dx * scale,
    targetPos[1] + dy * scale,
    targetPos[2] + dz * scale,
  ];
}

const INTRO_SECONDS = 4.2;
const COMPACT_INTRO_SECONDS = 2.7;
const MAX_INTRO_FRAME_SECONDS = 0.075;
/** Overview the camera starts from (seen while the loader blinds open). */
const INTRO_START = new THREE.Vector3(0, 17, 34);
const INTRO_START_TARGET = new THREE.Vector3(0, 1, -6);
/** Waypoints of the opening flight around the campus (camera, then target). */
const INTRO_PATH = [
  new THREE.Vector3(-26, 10, 12),
  new THREE.Vector3(-14, 7.5, -30),
  new THREE.Vector3(18, 6.5, -24),
  new THREE.Vector3(22, 5, 6),
];
const INTRO_TARGETS = [
  new THREE.Vector3(-8, 1.2, -6),
  new THREE.Vector3(0, 1.4, -14),
  new THREE.Vector3(8, 1.2, -10),
  new THREE.Vector3(6, 1.2, -2),
];

interface OpeningFlight {
  path: THREE.CatmullRomCurve3;
  targets: THREE.CatmullRomCurve3;
  elapsed: number;
  duration: number;
  frameSeconds: number;
  speed: number;
  release: () => void;
}

// Apply the orbit limit to the authored poses, never to the interpolated camera.
function withinOrbit(position: THREE.Vector3, target: THREE.Vector3): THREE.Vector3 {
  return position.clone().sub(target).clampLength(0, ORBIT_MAX_DISTANCE).add(target);
}

/** The opening flight plays on every 3D entry (and never with reduced motion). */
function shouldPlayIntro(): boolean {
  return !readPrefersReducedMotion();
}

/** Station (or focused node) pose the camera rests at, responsive to the viewport. */
function getRestingPose(state: PortfolioState): [THREE.Vector3, THREE.Vector3] {
  const station = getStationById(state.targetSection);
  const focused = state.focusedNodeId ? NODE_DETAILS[state.focusedNodeId] : null;
  const useFocus = focused !== null && focused.stationId === station.id;
  const cam = useFocus ? focused.focusCameraPosition : station.cameraPosition;
  const target = useFocus ? focused.focusCameraTarget : station.cameraTarget;
  return [new THREE.Vector3(...getResponsiveCameraCoords(cam, target)), new THREE.Vector3(...target)];
}

/** Frame the monitor between the HUD bars and enlarge the controls only when needed. */
function getArcadeView(camera: THREE.Camera) {
  const width = window.innerWidth;
  const height = Math.max(1, window.innerHeight);
  const gap = height < 480 ? 8 : 18;
  const header = document.getElementById('portfolio-header');
  const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
  const hudPadding = header && getComputedStyle(header);
  const left = Math.max(gap, Number.parseFloat(hudPadding?.paddingLeft ?? '0'));
  const right = Math.max(gap, Number.parseFloat(hudPadding?.paddingRight ?? '0'));
  const footerTop = document.getElementById('station-actions')?.getBoundingClientRect().top ?? height;
  const top = headerBottom + gap;
  const availableWidth = Math.max(1, width - left - right);
  const availableHeight = Math.max(1, footerTop - gap - top);
  const centerX = left + availableWidth / 2;
  const centerY = top + availableHeight / 2;
  const screenRatio = ARCADE_SCREEN.width / ARCADE_SCREEN.height;
  // Set the distance from the full casing, then align the controls to the inner screen.
  const casingFitHeight = availableHeight * ARCADE_SCREEN.height / ARCADE_SCREEN.frameHeight;
  const casingFitWidth = availableWidth * ARCADE_SCREEN.height / ARCADE_SCREEN.frameWidth;
  const screenHeight = Math.max(1, Math.min(casingFitHeight, casingFitWidth, height * 0.58, width * 0.8 / screenRatio, 520));
  const fov = camera instanceof THREE.PerspectiveCamera ? camera.getEffectiveFOV() : 45;
  const viewHeight = ARCADE_SCREEN.height * height / screenHeight;
  const distance = viewHeight / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
  const target = new THREE.Vector3(...ARCADE_SCREEN.center);
  // Keep the plane perpendicular to the camera and shift its projection toward the free space.
  target.x += (width / 2 - centerX) * ARCADE_SCREEN.height / screenHeight;
  target.y += (centerY - height / 2) * ARCADE_SCREEN.height / screenHeight;
  const position = target.clone().add(new THREE.Vector3(0, 0, distance));
  const expanded = screenHeight < 245;
  const panelWidth = expanded ? Math.min(availableWidth, 704) : screenHeight * screenRatio;
  const panelHeight = expanded ? Math.min(availableHeight, 400) : screenHeight;
  // Scale the painted scene and its overlay together, with room for the bezel.
  const gameScale = expanded
    ? Math.min(1.16, availableWidth / panelWidth, availableHeight / panelHeight)
    : Math.min(1.16, casingFitHeight / screenHeight, casingFitWidth / screenHeight, width * 0.9 / panelWidth);
  const bounds = {
    left: centerX - panelWidth / 2,
    top: centerY - panelHeight / 2,
    width: panelWidth,
    height: panelHeight,
    expanded,
    gameScale: Math.max(1, gameScale),
  };
  return { position, target, bounds };
}

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const isFirstMount = useRef(true);
  const lastStationKeyRef = useRef<string>('');
  const pendingStationGoalRef = useRef<{ id: StationId; requestId: number } | null>(null);
  const idleSecondsRef = useRef(0);
  const driftRef = useRef({ phase: 0, applied: 0 });
  const driftOffset = useRef(new THREE.Vector3());

  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const targetSection = usePortfolioStore((s) => s.targetSection);
  const transitionRequestId = usePortfolioStore((s) => s.transitionRequestId);
  const focusedNodeId = usePortfolioStore((s) => s.focusedNodeId);
  const completeTransition = usePortfolioStore((s) => s.completeTransition);
  const navigateTo = usePortfolioStore((s) => s.navigateTo);
  const stepStation = usePortfolioStore((s) => s.stepStation);
  const syncFromHash = usePortfolioStore((s) => s.syncFromHash);
  const arcadeActive = usePortfolioStore((s) => s.arcadeActive);
  const arcadeWasActiveRef = useRef(false);
  const introPendingRef = useRef<boolean | null>(null);
  const openingRef = useRef<OpeningFlight | null>(null);
  const stopOpening = useCallback(() => {
    introPendingRef.current = false;
    openingRef.current?.release();
    openingRef.current = null;
    const state = usePortfolioStore.getState();
    if (state.sceneEntrance === 'revealed' || state.sceneEntrance === 'flying') {
      state.setSceneEntrance('settled');
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      syncFromHash(window.location.hash);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [syncFromHash]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const state = usePortfolioStore.getState();
      // Ignore stale events while R3F's secondary root finishes unmounting
      if (state.appPhase !== 'world') return;
      // Packet Runner owns the keyboard while it is being played
      if (state.arcadeActive || state.arcadeReturning) return;
      // Escape is the way back to the cover, but only when nothing else is
      // using it: an open card, Settings or the sections menu close first, and
      // during the opening flight it only fast-forwards the flight
      if (event.key === 'Escape') {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        if (document.querySelector('dialog[open], .settings-panel[data-open="true"], #portfolio-station-nav[data-open="true"]')) return;
        if (openingRef.current) return;
        const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
        if (typing) return;
        usePortfolioStore.getState().returnToLanding();
        return;
      }
      // Single-key shortcuts can be turned off (WCAG 2.1.4), and never steal
      // browser combos such as Alt+Left (back) or Ctrl+1 (first tab)
      if (!usePortfolioStore.getState().keyboardShortcuts) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          document.querySelector('dialog[open]'))
      ) {
        return;
      }

      if (event.key >= '1' && event.key <= '5') {
        const index = Number(event.key) - 1;
        const station = STATIONS[index];
        if (station) navigateTo(station.id);
      } else if (event.key === 'ArrowRight') {
        stepStation(1);
      } else if (event.key === 'ArrowLeft') {
        stepStation(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigateTo, stepStation]);

  // Unified camera flight & sub-node focus controller (prevents effect races)
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const stationKey = `${targetSection}:${transitionRequestId}`;
    const isStationNavigation = stationKey !== lastStationKeyRef.current;
    lastStationKeyRef.current = stationKey;

    const [endCam, endTarget] = getRestingPose({
      ...usePortfolioStore.getState(),
      targetSection,
      focusedNodeId: isStationNavigation ? null : focusedNodeId,
    });

    if (isFirstMount.current) {
      isFirstMount.current = false;
      introPendingRef.current = shouldPlayIntro();
      // With the intro pending, the camera waits at the overview behind the loader
      camera.position.copy(introPendingRef.current ? withinOrbit(INTRO_START, INTRO_START_TARGET) : endCam);
      controls.target.copy(introPendingRef.current ? INTRO_START_TARGET : endTarget);
      if (introPendingRef.current) controls.enabled = false;
      controls.update();
      completeTransition(targetSection, transitionRequestId);
      return;
    }

    // Keep the overview parked until the curtains have opened.
    if (!isStationNavigation && !focusedNodeId && (introPendingRef.current || openingRef.current)) return;
    stopOpening();
    const startCam = camera.position.clone();
    const startTarget = controls.target.clone();
    const dist = startCam.distanceTo(endCam);

    if (!isStationNavigation && dist < 0.04) {
      return;
    }

    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }

    // The in-site motion choice wins over the OS setting, like everywhere else
    const prefersReducedMotion = readPrefersReducedMotion();

    const duration = prefersReducedMotion
      ? isStationNavigation
        ? 0.45
        : 0.28
      : isStationNavigation
        ? THREE.MathUtils.clamp(1.25 + dist * 0.02, 1.38, 1.85)
        : 0.85;

    if (isStationNavigation) {
      usePortfolioStore.getState().setFlightDuration(Math.round(duration * 1000));
      playSfx('whoosh', { durationMs: duration * 1000 });
    }

    const arcHeight =
      !prefersReducedMotion && isStationNavigation && dist > 4
        ? Math.min(dist * 0.075, 1.35)
        : 0;

    if (isStationNavigation) {
      pendingStationGoalRef.current = {
        id: targetSection,
        requestId: transitionRequestId,
      };
      controls.enabled = false;
    }

    const progress = { u: 0 };
    const tween = gsap.to(progress, {
      u: 1,
      duration,
      ease: isStationNavigation ? 'sine.inOut' : 'power2.out',
      onUpdate: () => {
        const u = progress.u;
        camera.position.x = THREE.MathUtils.lerp(startCam.x, endCam.x, u);
        camera.position.z = THREE.MathUtils.lerp(startCam.z, endCam.z, u);
        camera.position.y =
          THREE.MathUtils.lerp(startCam.y, endCam.y, u) +
          Math.sin(u * Math.PI) * arcHeight;
        controls.target.lerpVectors(startTarget, endTarget, u);
        controls.update();
      },
      onComplete: () => {
        controls.enabled = true;
        // A flight may start from the arcade close-up; orbit limits come back on landing
        controls.minDistance = ORBIT_MIN_DISTANCE;
        controls.update();
        if (pendingStationGoalRef.current) {
          const { id, requestId } = pendingStationGoalRef.current;
          pendingStationGoalRef.current = null;
          completeTransition(id, requestId);
        }
      },
      onInterrupt: () => {
        controls.enabled = true;
      },
    });

    tweenRef.current = tween;

    return () => {
      tween.kill();
    };
  }, [camera, targetSection, transitionRequestId, focusedNodeId, completeTransition, stopOpening]);

  // Arcade: fly to the monitor and back. Declared after the station
  // effect so that, when both fire in one commit, this tween wins.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (!arcadeActive && !arcadeWasActiveRef.current) return;
    const entering = arcadeActive;
    arcadeWasActiveRef.current = arcadeActive;

    const state = usePortfolioStore.getState();
    // Leaving through the navigation: the station flight already took over
    if (!entering && state.isTransitioning) return;
    if (entering) stopOpening();

    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }

    const view = entering ? getArcadeView(camera) : null;
    const [endCam, endTarget] = view ? [view.position, view.target] : getRestingPose(state);
    const startCam = camera.position.clone();
    const startTarget = controls.target.clone();
    if (entering) controls.minDistance = ARCADE_MIN_DISTANCE;
    controls.enabled = false;

    const duration = readPrefersReducedMotion() ? 0.3 : 0.95;
    playSfx('whoosh', { durationMs: duration * 1000 });
    const progress = { u: 0 };
    const tween = gsap.to(progress, {
      u: 1,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.position.lerpVectors(startCam, endCam, progress.u);
        controls.target.lerpVectors(startTarget, endTarget, progress.u);
        controls.update();
        invalidate();
      },
      onComplete: () => {
        if (entering) {
          const { position, target, bounds } = getArcadeView(camera);
          camera.position.copy(position);
          controls.target.copy(target);
          controls.update();
          usePortfolioStore.getState().setArcadeBounds(bounds);
        } else {
          const [position, target] = getRestingPose(usePortfolioStore.getState());
          camera.position.copy(position);
          controls.target.copy(target);
          controls.minDistance = ORBIT_MIN_DISTANCE;
          controls.enabled = true;
          controls.update();
          usePortfolioStore.getState().finishArcadeReturn();
        }
      },
    });
    tweenRef.current = tween;
    return () => {
      tween.kill();
    };
  }, [arcadeActive, camera, invalidate, stopOpening]);

  useEffect(() => {
    if (!arcadeActive) return;
    const reframe = () => {
      const controls = controlsRef.current;
      const state = usePortfolioStore.getState();
      if (!controls || !state.arcadeActive || !state.arcadeBounds) return;
      const { position, target, bounds } = getArcadeView(camera);
      const previous = state.arcadeBounds;
      const samePose = camera.position.distanceToSquared(position) < 1e-10
        && controls.target.distanceToSquared(target) < 1e-10;
      if (
        samePose && bounds.expanded === previous.expanded && bounds.gameScale === previous.gameScale
        && bounds.left === previous.left && bounds.top === previous.top
        && bounds.width === previous.width && bounds.height === previous.height
      ) return;
      camera.position.copy(position);
      controls.target.copy(target);
      controls.update();
      state.setArcadeBounds(bounds);
      invalidate();
    };
    const observer = new ResizeObserver(reframe);
    for (const id of ['portfolio-header', 'station-actions']) {
      const bar = document.getElementById(id);
      if (bar) observer.observe(bar);
    }
    window.addEventListener('resize', reframe, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', reframe);
    };
  }, [arcadeActive, camera, invalidate]);

  // Any direct input cancels the idle drift and makes the current pose the new base
  useEffect(() => {
    const resetIdle = () => {
      idleSecondsRef.current = 0;
      driftRef.current.phase = 0;
      driftRef.current.applied = 0;
    };
    const events = ['pointerdown', 'wheel', 'keydown', 'touchstart'] as const;
    for (const type of events) window.addEventListener(type, resetIdle, { passive: true });
    return () => {
      for (const type of events) window.removeEventListener(type, resetIdle);
    };
  }, []);

  // Advance the opening flight on the same clock as the frames it produces.
  useFrame(({ gl }, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const store = usePortfolioStore.getState();
    if (store.sceneEntrance === 'revealed') {
      if (!introPendingRef.current || !store.ambientMotion) {
        if (introPendingRef.current) {
          const [position, target] = getRestingPose(store);
          camera.position.copy(position);
          controls.target.copy(target);
          controls.enabled = true;
          controls.update();
        }
        stopOpening();
        return;
      }
      introPendingRef.current = false;
      const [endCam, endTarget] = getRestingPose(store);
      const constrained = gl.getPixelRatio() < computeTargetDpr(store.qualityPreset) * 0.9;
      const cameraPoints = [camera.position.clone()];
      const focusPoints = [controls.target.clone()];
      if (constrained) {
        // Keep a curved approach on slow renderers, with less scene to cross per frame.
        const sideways = new THREE.Vector3().subVectors(endCam, camera.position).cross(WORLD_UP).normalize();
        const bend = camera.position.clone().lerp(endCam, 0.45).addScaledVector(sideways, 3);
        bend.y += 1.25;
        cameraPoints.push(bend);
        focusPoints.push(controls.target.clone().lerp(endTarget, 0.45));
      } else {
        cameraPoints.push(...INTRO_PATH.map((position, i) => withinOrbit(position, INTRO_TARGETS[i])));
        focusPoints.push(...INTRO_TARGETS);
      }
      const path = new THREE.CatmullRomCurve3([...cameraPoints, endCam], false, 'centripetal');
      const targets = new THREE.CatmullRomCurve3([...focusPoints, endTarget], false, 'centripetal');
      const skip = () => {
        if (openingRef.current) openingRef.current.speed = 7;
      };
      const release = () => {
        window.removeEventListener('pointerdown', skip, true);
        window.removeEventListener('wheel', skip, true);
        window.removeEventListener('keydown', skip, true);
      };
      openingRef.current = {
        path, targets, elapsed: 0, duration: constrained ? COMPACT_INTRO_SECONDS : INTRO_SECONDS,
        frameSeconds: 1 / 60, speed: 1, release,
      };
      window.addEventListener('pointerdown', skip, true);
      window.addEventListener('wheel', skip, { capture: true, passive: true });
      window.addEventListener('keydown', skip, true);
      store.setSceneEntrance('flying');
      return;
    }
    const flight = openingRef.current;
    if (!flight) return;

    // Follow a consistently slower display, but don't turn a one-off stall
    // into a large camera step.
    const frameLimit = Math.max(MAX_INTRO_FRAME_SECONDS, flight.frameSeconds * 1.5);
    flight.elapsed += Math.min(delta, frameLimit) * flight.speed;
    flight.frameSeconds += (Math.min(delta, 0.12) - flight.frameSeconds) * 0.16;
    const progress = Math.min(1, flight.elapsed / flight.duration);
    if (progress >= 1 || !store.ambientMotion) {
      const [position, target] = getRestingPose(store);
      camera.position.copy(position);
      controls.target.copy(target);
      controls.enabled = true;
      controls.update();
      stopOpening();
      return;
    }
    const eased = progress * progress * (3 - 2 * progress);
    const parameter = flight.path.getUtoTmapping(eased, 0);
    flight.path.getPoint(parameter, camera.position);
    flight.targets.getPoint(parameter, controls.target);
    camera.lookAt(controls.target);
  });

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const state = usePortfolioStore.getState();
    const busy =
      state.arcadeActive ||
      state.isTransitioning ||
      state.selectedNodeId !== null ||
      state.hoveredNodeId !== null ||
      !state.ambientMotion ||
      state.sceneEntrance !== 'settled' ||
      Boolean(tweenRef.current?.isActive());

    if (busy) {
      idleSecondsRef.current = 0;
      driftRef.current.phase = 0;
      driftRef.current.applied = 0;
      return;
    }

    idleSecondsRef.current += Math.min(delta, 0.1);
    if (idleSecondsRef.current < IDLE_DRIFT_DELAY_S) return;

    // Relative azimuth increments around the target; amplitude eases in over 3 s
    const drift = driftRef.current;
    drift.phase += Math.min(delta, 0.1) * IDLE_DRIFT_SPEED;
    const easeIn = Math.min(1, (idleSecondsRef.current - IDLE_DRIFT_DELAY_S) / 3);
    const angle = Math.sin(drift.phase) * IDLE_DRIFT_AMPLITUDE_RAD * easeIn;
    const step = angle - drift.applied;
    drift.applied = angle;

    const offset = driftOffset.current.copy(camera.position).sub(controls.target);
    offset.applyAxisAngle(WORLD_UP, step);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  });

  // Abandoning the 3D view mid-intro must not leave the skip listeners behind
  useEffect(() => () => {
    tweenRef.current?.kill();
    openingRef.current?.release();
  }, []);

  useEffect(() => {
    // Only a real width change (rotation, window resize) reframes the camera.
    // Height-only changes are the mobile URL bar or the on-screen keyboard,
    // and snapping back would throw away the visitor's orbit.
    let lastWidth = window.innerWidth;
    let timer = 0;
    const reframe = () => {
      if (usePortfolioStore.getState().isTransitioning) return;
      const controls = controlsRef.current;
      if (!controls) return;
      const state = usePortfolioStore.getState();
      if (state.arcadeActive || state.arcadeReturning || state.sceneEntrance === 'loading' || openingRef.current) return;
      const [cam, target] = getRestingPose(state);
      camera.position.copy(cam);
      controls.target.copy(target);
      controls.update();
    };
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const widthChanged = window.innerWidth !== lastWidth;
        lastWidth = window.innerWidth;
        if (widthChanged) reframe();
      }, 160);
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', reframe, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', reframe);
    };
  }, [camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.055}
      enablePan={false}
      minDistance={ORBIT_MIN_DISTANCE}
      maxDistance={ORBIT_MAX_DISTANCE}
      minPolarAngle={MIN_POLAR_RAD}
      maxPolarAngle={arcadeActive ? Math.PI / 2 : MAX_POLAR_RAD}
      rotateSpeed={0.75}
      zoomSpeed={0.85}
    />
  );
}
