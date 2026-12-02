import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import {
  CuboidCollider,
  CylinderCollider,
  InstancedRigidBodies,
  type InstancedRigidBodyProps,
  Physics,
  type RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { playSfx } from '@/audio/sfx';
import { INTERACTIVE_LAYER } from '@/hooks/useInteractiveLayer';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { createChamferBoxGeometry } from '@/utils/chamferGeometry';
import {
  MAX_PARCELS,
  PARCEL_SIZE,
  TRAY,
  dropPosition,
  dropRotation,
  orderRandom,
  restingPosition,
  slotForOrder,
} from './orderDropPlan';

const WALL = 0.04;
const WALL_HEIGHT = 0.22;
/** GSS diorama in the Experiencia station frame (plinth radius 1.52). */
const GSS_CENTER: [number, number, number] = [2.15, 0, 0.35];
const PARCEL_COLORS = ['#e6dfd1', '#c79a6b', '#d8cfbf'];

function buildTrayGeometry(): THREE.BufferGeometry {
  const { width, depth, floor } = TRAY;
  const parts = [
    new THREE.BoxGeometry(width + WALL * 2, floor, depth + WALL * 2).translate(0, floor / 2, 0),
    new THREE.BoxGeometry(width + WALL * 2, WALL_HEIGHT, WALL).translate(0, WALL_HEIGHT / 2, depth / 2 + WALL / 2),
    new THREE.BoxGeometry(width + WALL * 2, WALL_HEIGHT, WALL).translate(0, WALL_HEIGHT / 2, -depth / 2 - WALL / 2),
    new THREE.BoxGeometry(WALL, WALL_HEIGHT, depth).translate(width / 2 + WALL / 2, WALL_HEIGHT / 2, 0),
    new THREE.BoxGeometry(WALL, WALL_HEIGHT, depth).translate(-width / 2 - WALL / 2, WALL_HEIGHT / 2, 0),
  ];
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged ?? new THREE.BoxGeometry();
}

function Parcels() {
  const ordersPlaced = usePortfolioStore((s) => s.ordersPlaced);
  const bodies = useRef<(RapierRigidBody | null)[] | null>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const handled = useRef(0);
  const reduced = useMemo(() => readPrefersReducedMotion(), []);
  const [instances, setInstances] = useState<InstancedRigidBodyProps[]>([]);

  const geometry = useMemo(() => createChamferBoxGeometry(...PARCEL_SIZE, 0.012), []);
  useEffect(
    () => () => {
      geometry.dispose();
      document.body.style.cursor = 'auto';
    },
    [geometry],
  );

  // One new parcel per registered order; past twelve the oldest body is reused
  useEffect(() => {
    const fresh: InstancedRigidBodyProps[] = [];
    while (handled.current < ordersPlaced) {
      handled.current += 1;
      const order = handled.current;
      const slot = slotForOrder(order);
      const position = reduced ? restingPosition(slot) : dropPosition(order);
      const rotation = reduced ? ([0, 0, 0] as [number, number, number]) : dropRotation(order);
      if (order <= MAX_PARCELS) {
        fresh.push({ key: `parcel-${order}`, position, rotation });
      } else {
        const body = bodies.current?.[slot];
        if (body) {
          body.setTranslation({ x: position[0], y: position[1], z: position[2] }, true);
          body.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)), true);
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
      }
    }
    if (fresh.length > 0) setInstances((list) => [...list, ...fresh].slice(0, MAX_PARCELS));
  }, [ordersPlaced, reduced]);

  // Parcels take R3F events on the interactive layer (the raycaster only tests it)
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.layers.enable(INTERACTIVE_LAYER);
    const color = new THREE.Color();
    for (let i = 0; i < MAX_PARCELS; i++) mesh.setColorAt(i, color.set(PARCEL_COLORS[i % PARCEL_COLORS.length]));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  // The raycaster tests the bounding sphere first; with moving bodies it must
  // follow them or clicks miss once the parcels have fallen (12 instances, cheap)
  useFrame(() => {
    const mesh = meshRef.current;
    if (mesh && mesh.count > 0) mesh.computeBoundingSphere();
  });

  const kick = (body: RapierRigidBody, seed: number) => {
    const mass = body.mass();
    // Impulse = mass x velocity change, so the kick does not depend on density
    body.applyImpulse(
      { x: mass * (orderRandom(seed, 1) - 0.5) * 1.6, y: mass * 3.4, z: mass * (orderRandom(seed, 2) - 0.2) * 1.4 },
      true,
    );
    body.applyTorqueImpulse({ x: mass * 0.02, y: mass * 0.015, z: -mass * 0.02 }, true);
  };

  const nudge = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const id = event.instanceId;
    const body = id === undefined ? null : bodies.current?.[id];
    if (!body) return;
    kick(body, performance.now());
    playSfx('select');
  };

  // Keyboard and screen reader path: "Empujar paquetes" in the HUD kicks them all
  const parcelPushes = usePortfolioStore((s) => s.parcelPushes);
  const pushesHandled = useRef(parcelPushes);
  useEffect(() => {
    if (parcelPushes === pushesHandled.current) return;
    pushesHandled.current = parcelPushes;
    const seed = performance.now();
    bodies.current?.forEach((body, index) => {
      if (body) kick(body, seed + index * 17);
    });
    playSfx('select');
  }, [parcelPushes]);

  return (
    <InstancedRigidBodies
      ref={bodies}
      instances={instances}
      colliders="cuboid"
      restitution={0.18}
      friction={0.8}
      onCollisionEnter={({ target }) => {
        const v = target.rigidBody?.linvel();
        if (!v) return;
        const speed = Math.hypot(v.x, v.y, v.z);
        if (speed > 0.7) playSfx('thud', { intensity: Math.min(1, speed / 5) });
      }}
    >
      <instancedMesh
        ref={meshRef}
        args={[geometry, undefined, MAX_PARCELS]}
        count={instances.length}
        castShadow
        frustumCulled={false}
        name="gss-parcels"
        onPointerDown={nudge}
        // Over and move stop here so the GSS model behind is not hovered too
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerMove={(event) => event.stopPropagation()}
        onPointerLeave={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <meshStandardMaterial roughness={0.82} metalness={0.02} />
      </instancedMesh>
    </InstancedRigidBodies>
  );
}

/**
 * GSS order drop (week 7, physics): each "Registrar pedido" drops a parcel
 * into a tray in front of the orders app; a click kicks it with an impulse.
 * Loaded on demand (Rapier ships its WASM), mounted only at this station.
 */
export default function OrderDrop() {
  const isDark = usePortfolioStore((s) => s.theme === 'dark');
  const trayGeometry = useMemo(buildTrayGeometry, []);
  useEffect(() => () => trayGeometry.dispose(), [trayGeometry]);
  const { width, depth, floor } = TRAY;
  const [cx, , cz] = TRAY.center;

  return (
    <Physics gravity={[0, -9.81, 0]}>
      <mesh geometry={trayGeometry} position={TRAY.center} receiveShadow castShadow>
        <meshStandardMaterial color={isDark ? '#2a2825' : '#5a554d'} metalness={0.45} roughness={0.5} />
      </mesh>

      <RigidBody type="fixed" colliders={false}>
        {/* Plaza floor, tray floor and walls */}
        <CuboidCollider args={[5, 0.05, 5]} position={[cx, -0.05, cz]} />
        <CuboidCollider args={[width / 2 + WALL, floor / 2, depth / 2 + WALL]} position={[cx, floor / 2, cz]} />
        <CuboidCollider args={[width / 2 + WALL, WALL_HEIGHT / 2, WALL / 2]} position={[cx, WALL_HEIGHT / 2, cz + depth / 2 + WALL / 2]} />
        <CuboidCollider args={[width / 2 + WALL, WALL_HEIGHT / 2, WALL / 2]} position={[cx, WALL_HEIGHT / 2, cz - depth / 2 - WALL / 2]} />
        <CuboidCollider args={[WALL / 2, WALL_HEIGHT / 2, depth / 2]} position={[cx + width / 2 + WALL / 2, WALL_HEIGHT / 2, cz]} />
        <CuboidCollider args={[WALL / 2, WALL_HEIGHT / 2, depth / 2]} position={[cx - width / 2 - WALL / 2, WALL_HEIGHT / 2, cz]} />
        {/* GSS plinth, so a kicked parcel lands on it instead of sinking through */}
        <CylinderCollider args={[0.1, 1.52]} position={[GSS_CENTER[0], 0.1, GSS_CENTER[2]]} />
      </RigidBody>

      <Parcels />
    </Physics>
  );
}
