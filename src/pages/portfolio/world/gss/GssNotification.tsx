import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { studioClock } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const CYCLE_S = 7;
const IN_S = 0.5;
const HOLD_END_S = 3.4;
const OUT_S = 0.5;
const WIDTH = 0.86;
const HEIGHT = WIDTH * (170 / 512);

const COPY = {
  es: { title: 'Pedido registrado', detail: 'POST /orders · 201' },
  en: { title: 'Order placed', detail: 'POST /orders · 201' },
};

function drawCard(ctx: CanvasRenderingContext2D, order: number, locale: 'es' | 'en') {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#1b1a17';
  ctx.beginPath();
  ctx.roundRect(4, 4, width - 8, height - 8, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 134, 71, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#eb8647';
  ctx.fillRect(4, 30, 8, height - 60);
  ctx.fillStyle = '#5cb88d';
  ctx.beginPath();
  ctx.arc(width - 46, 52, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9d978c';
  ctx.font = '500 26px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(`#${String(order).padStart(4, '0')}`, 40, 60);
  ctx.fillStyle = '#f3efe6';
  ctx.font = '600 40px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText(COPY[locale].title, 40, 112);
  ctx.fillStyle = '#9d978c';
  ctx.font = '400 24px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(COPY[locale].detail, 40, 148);
}

/**
 * GSS choreography: every few seconds a "new order" notification pops next
 * to the phone, like the push the orders app sends after a REST call. One
 * draw call (canvas texture); it follows the ambient clock, so pausing
 * ambient motion freezes it.
 */
export function GssNotification({ position }: { position: [number, number, number] }) {
  const locale = usePortfolioStore((s) => s.locale);
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const state = useRef({ time: 1.5, order: 418 });

  const surface = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 170;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return { canvas, ctx: canvas.getContext('2d'), texture };
  }, []);

  useEffect(() => {
    if (surface.ctx) drawCard(surface.ctx, state.current.order, locale);
    surface.texture.needsUpdate = true;
  }, [locale, surface]);

  useEffect(() => () => surface.texture.dispose(), [surface]);

  useFrame(() => {
    const s = state.current;
    const dt = studioClock.delta;
    const previous = s.time;
    s.time = (s.time + dt) % CYCLE_S;
    if (s.time < previous && surface.ctx) {
      // A new cycle is a new order
      s.order += 1;
      drawCard(surface.ctx, s.order, usePortfolioStore.getState().locale);
      surface.texture.needsUpdate = true;
    }
    const t = s.time;
    const inK = THREE.MathUtils.smoothstep(t, 0, IN_S);
    const outK = 1 - THREE.MathUtils.smoothstep(t, HOLD_END_S, HOLD_END_S + OUT_S);
    const visible = Math.min(inK, outK);
    if (materialRef.current) materialRef.current.opacity = visible;
    if (groupRef.current) {
      groupRef.current.visible = visible > 0.01;
      groupRef.current.position.y = position[1] + (1 - inK) * -0.08;
    }
  });

  return (
    <group ref={groupRef} position={position} name="gss-notification">
      <Billboard lockX lockZ>
        <mesh>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <meshBasicMaterial ref={materialRef} map={surface.texture} transparent depthWrite={false} opacity={0} />
        </mesh>
      </Billboard>
    </group>
  );
}
