import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { studioClock } from '@/shaders/studioSurface';
import { createChamferBoxGeometry } from '@/utils/chamferGeometry';

const KEYS = [
  ['C', '±', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', '√', '='],
];
const FLAT_KEYS = KEYS.flat();
const KEY_W = 0.78;
const KEY_H = 0.62;
const KEY_X0 = -1.38;
const KEY_DX = 0.92;
const KEY_Y0 = 3.95;
const KEY_DY = 0.78;
const FACE_Z = 0.25;

/** Expressions the calculator types (the first one is the years of study in the CV). */
const EXPRESSIONS: [string, string][] = [
  ['2026−2021', '5'],
  ['355÷113', '3.14159'],
  ['12×8', '96'],
  ['√2', '1.41421'],
  ['0.1+0.2', '0.3'],
];
const TYPE_S = 0.32;
const HOLD_S = 2.4;

type KeyRole = 'digit' | 'op' | 'fn' | 'equals';

function roleOf(key: string): KeyRole {
  if (key === '=') return 'equals';
  if (/[0-9.]/.test(key)) return 'digit';
  if (['C', '±', '%'].includes(key)) return 'fn';
  return 'op';
}

function keyCentre(index: number): [number, number] {
  const row = Math.floor(index / 4);
  const col = index % 4;
  return [KEY_X0 + col * KEY_DX, KEY_Y0 - row * KEY_DY];
}

function buildBody(): THREE.BufferGeometry {
  const body = createChamferBoxGeometry(4.2, 6.4, 0.5, 0.08);
  body.translate(0, 3.2, 0);
  const bezel = createChamferBoxGeometry(3.8, 1.5, 0.08, 0.03);
  bezel.translate(0, 5.42, FACE_Z);
  const merged = mergeGeometries([body, bezel].map((g) => (g.index ? g.toNonIndexed() : g)));
  body.dispose();
  bezel.dispose();
  return merged ?? new THREE.BoxGeometry();
}

function drawDisplay(ctx: CanvasRenderingContext2D, top: string, main: string) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = '#0f1311';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7f9c8f';
  ctx.font = '500 56px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(top, width - 48, 92);
  ctx.fillStyle = '#7fe0b4';
  ctx.font = '500 150px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(main, width - 48, height - 64);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5c9c7e';
  ctx.font = '500 34px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('DEG', 44, 80);
}

function drawLegends(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Canvas covers x [-1.9, 1.9] and y [0.39, 4.39] of the face
  FLAT_KEYS.forEach((key, i) => {
    const [x, y] = keyCentre(i);
    const px = ((x + 1.9) / 3.8) * width;
    const py = ((4.39 - y) / 4.0) * height;
    const role = roleOf(key);
    ctx.fillStyle = role === 'digit' ? '#1b1a17' : '#f3efe6';
    ctx.font = `${role === 'digit' ? 600 : 500} 92px "IBM Plex Sans", system-ui, sans-serif`;
    ctx.fillText(key, px, py);
  });
}

/**
 * Giant desk calculator leaning on its base, facing the campus. Its display
 * types real expressions and lights each key as it is pressed. Four draw
 * calls: body, display, instanced keys and the legend sheet.
 */
export function GiantCalculator({
  isDark,
  position = [44, 0, 6] as [number, number, number],
  rotationY = -1.82,
  scale = 1.2,
}: {
  isDark: boolean;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const keysRef = useRef<THREE.InstancedMesh>(null);
  const state = useRef({ expr: 0, time: 0, lastKey: -1, displayKey: '' });

  const geo = useMemo(
    () => ({ body: buildBody(), key: createChamferBoxGeometry(KEY_W, KEY_H, 0.16, 0.04), base: new THREE.BoxGeometry(4.8, 0.4, 2.6) }),
    [],
  );

  const display = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 380;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { ctx: canvas.getContext('2d'), texture };
  }, []);

  const legends = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1078;
    const ctx = canvas.getContext('2d');
    if (ctx) drawLegends(ctx);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);

  const palette = useMemo(
    () => ({
      digit: new THREE.Color(isDark ? '#d8d1c3' : '#efe9de'),
      op: new THREE.Color(isDark ? '#a8693f' : '#b0602e'),
      fn: new THREE.Color(isDark ? '#4a4640' : '#6a645a'),
      equals: new THREE.Color(isDark ? '#4f8f72' : '#3f7a5e'),
      lit: new THREE.Color('#eb8647'),
    }),
    [isDark],
  );

  const paintKeys = (litIndex: number) => {
    const mesh = keysRef.current;
    if (!mesh) return;
    FLAT_KEYS.forEach((key, i) => mesh.setColorAt(i, i === litIndex ? palette.lit : palette[roleOf(key)]));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  useLayoutEffect(() => {
    const mesh = keysRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    FLAT_KEYS.forEach((_, i) => {
      const [x, y] = keyCentre(i);
      dummy.position.set(x, y, FACE_Z + 0.08);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    paintKeys(-1);
    if (display.ctx) drawDisplay(display.ctx, '', '0');
    display.texture.needsUpdate = true;
    // paintKeys reads refs and the palette of this render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      display.texture.dispose();
      legends.dispose();
    },
    [geo, display, legends],
  );

  useFrame(() => {
    const dt = studioClock.delta;
    if (dt === 0) return;
    const s = state.current;
    s.time += dt;
    const [expression, result] = EXPRESSIONS[s.expr];
    const chars = Array.from(expression);
    const typed = Math.min(chars.length + 1, Math.floor(s.time / TYPE_S));
    const total = (chars.length + 1) * TYPE_S + HOLD_S;

    // Which key is being pressed right now (the expression, then "=")
    const pressing = typed < chars.length ? chars[typed] : typed === chars.length ? '=' : null;
    const keyIndex = pressing ? FLAT_KEYS.indexOf(pressing) : -1;
    const lit = s.time % TYPE_S < TYPE_S * 0.55 ? keyIndex : -1;
    if (lit !== s.lastKey) {
      s.lastKey = lit;
      paintKeys(lit);
    }

    const shownTyped = Math.min(typed, chars.length);
    const done = typed > chars.length;
    const key = `${s.expr}:${shownTyped}:${done}`;
    if (key !== s.displayKey && display.ctx) {
      s.displayKey = key;
      const top = done ? `${expression} =` : '';
      const main = done ? result : chars.slice(0, shownTyped).join('') || '0';
      drawDisplay(display.ctx, top, main);
      display.texture.needsUpdate = true;
    }

    if (s.time >= total) {
      s.time = 0;
      s.expr = (s.expr + 1) % EXPRESSIONS.length;
    }
  });

  const graphite = isDark ? '#2a2825' : '#4a4640';

  return (
    <group position={position} rotation-y={rotationY} scale={scale} name="backdrop-calculator">
      <mesh geometry={geo.base} position={[0, 0.2, -0.4]}>
        <meshStandardMaterial color={graphite} metalness={0.4} roughness={0.55} />
      </mesh>
      {/* Leaning back on the base like a desk calculator */}
      <group position={[0, 0.4, 0]} rotation-x={-0.3}>
        <mesh geometry={geo.body}>
          <meshStandardMaterial color={graphite} metalness={0.35} roughness={0.5} />
        </mesh>
        <mesh position={[0, 5.42, FACE_Z + 0.045]}>
          <planeGeometry args={[3.6, 1.34]} />
          <meshBasicMaterial map={display.texture} toneMapped={false} />
        </mesh>
        <instancedMesh ref={keysRef} args={[geo.key, undefined, FLAT_KEYS.length]} frustumCulled={false}>
          <meshStandardMaterial roughness={0.6} metalness={0.05} />
        </instancedMesh>
        <mesh position={[0, 2.39, FACE_Z + 0.165]}>
          <planeGeometry args={[3.8, 4.0]} />
          <meshBasicMaterial map={legends} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
