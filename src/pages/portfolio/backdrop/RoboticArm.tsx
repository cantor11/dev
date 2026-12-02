import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { studioClock } from '@/shaders/studioSurface';
import { planStackTransfers, solveTwoLinkIK } from '@/utils/robotArm';

const UPPER = 1.9;
const FORE = 1.7;
const SHOULDER_HEIGHT = 1.15;
/** Distance from the wrist joint down to the centre of a held block. */
const GRIP_DEPTH = 0.5;
const BLOCK = 0.5;
const PAD_TOP = 0.1;
const PAD_REACH = 2.92;
const PAD_YAWS: readonly [number, number] = [0.55, -0.55];
const TRAVEL_WRIST = 2.55;
const BLOCK_COUNT = 3;
const GRIP_OPEN = 0.38;
const GRIP_CLOSED = BLOCK / 2 + 0.03;
const FINGER_SIDES: readonly [number, number] = [-1, 1];
const BLOCK_COLORS = ['#e6dfd1', '#5c9c7e', '#7d756a'];

type Phase = 'toSource' | 'descendPick' | 'close' | 'liftPick' | 'toTarget' | 'descendPlace' | 'open' | 'liftPlace' | 'rest';

const PHASE_SECONDS: Record<Phase, number> = {
  toSource: 1.1,
  descendPick: 0.6,
  close: 0.3,
  liftPick: 0.6,
  toTarget: 1.2,
  descendPlace: 0.6,
  open: 0.3,
  liftPlace: 0.5,
  rest: 1.4,
};

const NEXT_PHASE: Record<Phase, Phase> = {
  toSource: 'descendPick',
  descendPick: 'close',
  close: 'liftPick',
  liftPick: 'toTarget',
  toTarget: 'descendPlace',
  descendPlace: 'open',
  open: 'liftPlace',
  liftPlace: 'toSource',
  rest: 'toSource',
};

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function wristHeightForLevel(level: number): number {
  return PAD_TOP + BLOCK / 2 + level * BLOCK + GRIP_DEPTH;
}

function buildGeometries() {
  const plinth = new THREE.BoxGeometry(1.9, 0.18, 1.9);
  plinth.translate(0, 0.09, 0);
  const base = new THREE.CylinderGeometry(0.62, 0.72, 0.36, 16);
  base.translate(0, 0.36, 0);
  const pads = PAD_YAWS.map((yaw) => {
    const pad = new THREE.BoxGeometry(0.9, PAD_TOP, 0.9);
    pad.rotateY(yaw);
    pad.translate(PAD_REACH * Math.cos(yaw), PAD_TOP / 2, -PAD_REACH * Math.sin(yaw));
    return pad;
  });
  const staticGeo = mergeGeometries([plinth, base, ...pads]);

  const turret = new THREE.CylinderGeometry(0.44, 0.5, 0.62, 14);
  turret.translate(0, 0.85, 0);

  const upperBeam = new THREE.BoxGeometry(UPPER, 0.3, 0.32);
  upperBeam.translate(UPPER / 2, 0, 0);
  const shoulderHub = new THREE.CylinderGeometry(0.3, 0.3, 0.62, 14);
  shoulderHub.rotateX(Math.PI / 2);
  const upperGeo = mergeGeometries([upperBeam, shoulderHub]);

  const foreBeam = new THREE.BoxGeometry(FORE, 0.22, 0.24);
  foreBeam.translate(FORE / 2, 0, 0);
  const elbowHub = new THREE.CylinderGeometry(0.22, 0.22, 0.46, 12);
  elbowHub.rotateX(Math.PI / 2);
  const foreGeo = mergeGeometries([foreBeam, elbowHub]);

  const wristHub = new THREE.CylinderGeometry(0.15, 0.15, 0.34, 10);
  wristHub.rotateX(Math.PI / 2);
  const palm = new THREE.BoxGeometry(0.16, 0.2, 0.9);
  palm.translate(0.15, 0, 0);
  const wristGeo = mergeGeometries([wristHub, palm]);

  const finger = new THREE.BoxGeometry(0.46, 0.14, 0.06);
  const block = new THREE.BoxGeometry(BLOCK * 0.98, BLOCK * 0.98, BLOCK * 0.98);

  [plinth, base, ...pads, upperBeam, shoulderHub, foreBeam, elbowHub, wristHub, palm].forEach((g) => g.dispose());
  return {
    staticGeo: staticGeo ?? new THREE.BoxGeometry(),
    turret,
    upperGeo: upperGeo ?? new THREE.BoxGeometry(),
    foreGeo: foreGeo ?? new THREE.BoxGeometry(),
    wristGeo: wristGeo ?? new THREE.BoxGeometry(),
    finger,
    block,
  };
}

interface RoboticArmProps {
  isDark: boolean;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  /** Seconds to wait before the first move (keeps several arms out of sync). */
  delay?: number;
}

/**
 * Industrial pick-and-place arm at mid distance. Hierarchy: base, turret
 * (yaw), shoulder, elbow, wrist and gripper. Each frame the gripper target is
 * interpolated in task space and solved with two-link IK, so the block moves
 * between two pads in an endless stack and unstack cycle (seven draw calls).
 */
export function RoboticArm({ isDark, position = [-25, 0, -40], rotationY = 3.36, scale = 1.6, delay = 0 }: RoboticArmProps) {
  const turretRef = useRef<THREE.Group>(null);
  const shoulderRef = useRef<THREE.Group>(null);
  const elbowRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);
  const fingersRef = useRef<THREE.InstancedMesh>(null);
  const blocksRef = useRef<THREE.InstancedMesh>(null);

  const geo = useMemo(buildGeometries, []);
  const plan = useMemo(() => planStackTransfers(BLOCK_COUNT), []);

  const sim = useRef({
    phase: 'rest' as Phase,
    elapsed: -delay,
    step: 0,
    stacks: [[0, 1, 2], []] as number[][],
    carried: -1,
    yaw: PAD_YAWS[0],
    wrist: TRAVEL_WRIST,
    grip: GRIP_OPEN,
    from: { yaw: PAD_YAWS[0], wrist: TRAVEL_WRIST, grip: GRIP_OPEN },
  });
  const scratch = useMemo(
    () => ({ dummy: new THREE.Object3D() }),
    [],
  );

  useLayoutEffect(() => {
    const blocks = blocksRef.current;
    if (!blocks) return;
    const color = new THREE.Color();
    BLOCK_COLORS.forEach((hex, i) => blocks.setColorAt(i, color.set(hex)));
    if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  }, []);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
    },
    [geo],
  );

  useFrame(() => {
    const s = sim.current;
    const dt = studioClock.delta;
    const [source, target] = plan[s.step];

    // Advance the phase machine
    s.elapsed += dt;
    const duration = PHASE_SECONDS[s.phase];
    if (s.elapsed >= duration) {
      s.elapsed = 0;
      s.from.yaw = s.yaw;
      s.from.wrist = s.wrist;
      s.from.grip = s.grip;
      if (s.phase === 'close') {
        s.carried = s.stacks[source].pop() ?? -1;
      } else if (s.phase === 'open' && s.carried >= 0) {
        s.stacks[target].push(s.carried);
        s.carried = -1;
      }
      if (s.phase === 'liftPlace') {
        s.step = (s.step + 1) % plan.length;
        s.phase = s.step % BLOCK_COUNT === 0 ? 'rest' : 'toSource';
      } else {
        s.phase = NEXT_PHASE[s.phase];
      }
    }

    // Goal of the current phase in task space (turret yaw, wrist height, grip)
    const [src, dst] = plan[s.step];
    let goalYaw = s.from.yaw;
    let goalWrist = s.from.wrist;
    let goalGrip = s.from.grip;
    switch (s.phase) {
      case 'toSource':
        goalYaw = PAD_YAWS[src];
        goalWrist = TRAVEL_WRIST;
        goalGrip = GRIP_OPEN;
        break;
      case 'descendPick':
        goalWrist = wristHeightForLevel(Math.max(0, s.stacks[src].length - 1));
        break;
      case 'close':
        goalGrip = GRIP_CLOSED;
        break;
      case 'liftPick':
      case 'liftPlace':
        goalWrist = TRAVEL_WRIST;
        break;
      case 'toTarget':
        goalYaw = PAD_YAWS[dst];
        break;
      case 'descendPlace':
        goalWrist = wristHeightForLevel(s.stacks[dst].length);
        break;
      case 'open':
        goalGrip = GRIP_OPEN;
        break;
      case 'rest':
        break;
    }
    const k = easeInOut(Math.min(1, s.elapsed / PHASE_SECONDS[s.phase]));
    s.yaw = THREE.MathUtils.lerp(s.from.yaw, goalYaw, k);
    s.wrist = THREE.MathUtils.lerp(s.from.wrist, goalWrist, k);
    s.grip = THREE.MathUtils.lerp(s.from.grip, goalGrip, k);

    // Pose the hierarchy
    const joints = solveTwoLinkIK(PAD_REACH, s.wrist - SHOULDER_HEIGHT, UPPER, FORE);
    if (turretRef.current) turretRef.current.rotation.y = s.yaw;
    if (shoulderRef.current) shoulderRef.current.rotation.z = joints.shoulder;
    if (elbowRef.current) elbowRef.current.rotation.z = -joints.elbow;
    if (wristRef.current) wristRef.current.rotation.z = -Math.PI / 2 - (joints.shoulder - joints.elbow);

    const { dummy } = scratch;
    const fingers = fingersRef.current;
    if (fingers) {
      for (let i = 0; i < FINGER_SIDES.length; i++) {
        dummy.position.set(0.5, 0, FINGER_SIDES[i] * s.grip);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        fingers.setMatrixAt(i, dummy.matrix);
      }
      fingers.instanceMatrix.needsUpdate = true;
    }

    const blocks = blocksRef.current;
    if (blocks) {
      s.stacks.forEach((stack, pad) => {
        const yaw = PAD_YAWS[pad];
        stack.forEach((blockId, level) => {
          dummy.position.set(
            PAD_REACH * Math.cos(yaw),
            PAD_TOP + BLOCK / 2 + level * BLOCK,
            -PAD_REACH * Math.sin(yaw),
          );
          dummy.rotation.set(0, yaw, 0);
          dummy.updateMatrix();
          blocks.setMatrixAt(blockId, dummy.matrix);
        });
      });
      if (s.carried >= 0) {
        dummy.position.set(
          PAD_REACH * Math.cos(s.yaw),
          s.wrist - GRIP_DEPTH,
          -PAD_REACH * Math.sin(s.yaw),
        );
        dummy.rotation.set(0, s.yaw, 0);
        dummy.updateMatrix();
        blocks.setMatrixAt(s.carried, dummy.matrix);
      }
      blocks.instanceMatrix.needsUpdate = true;
    }
  });

  const copper = isDark ? '#b8683a' : '#a65a2e';
  const graphite = isDark ? '#2a2825' : '#4a4640';

  return (
    <group position={position} rotation-y={rotationY} scale={scale} name="backdrop-robot-arm">
      <mesh geometry={geo.staticGeo}>
        <meshStandardMaterial color={graphite} metalness={0.4} roughness={0.55} />
      </mesh>
      <group ref={turretRef}>
        <mesh geometry={geo.turret}>
          <meshStandardMaterial color={graphite} metalness={0.5} roughness={0.45} />
        </mesh>
        <group ref={shoulderRef} position={[0, SHOULDER_HEIGHT, 0]}>
          <mesh geometry={geo.upperGeo}>
            <meshStandardMaterial color={copper} metalness={0.45} roughness={0.42} />
          </mesh>
          <group ref={elbowRef} position={[UPPER, 0, 0]}>
            <mesh geometry={geo.foreGeo}>
              <meshStandardMaterial color={copper} metalness={0.45} roughness={0.42} />
            </mesh>
            <group ref={wristRef} position={[FORE, 0, 0]}>
              <mesh geometry={geo.wristGeo}>
                <meshStandardMaterial color={graphite} metalness={0.55} roughness={0.4} />
              </mesh>
              <instancedMesh ref={fingersRef} args={[geo.finger, undefined, 2]} frustumCulled={false}>
                <meshStandardMaterial color={graphite} metalness={0.6} roughness={0.38} />
              </instancedMesh>
            </group>
          </group>
        </group>
      </group>
      <instancedMesh ref={blocksRef} args={[geo.block, undefined, BLOCK_COUNT]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.6} metalness={0.05} />
      </instancedMesh>
    </group>
  );
}
