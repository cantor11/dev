import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { studioClock } from '@/shaders/studioSurface';
import { beaconFlash, beaconTowers, buildSkyline, linkPoint, skylineLinks } from '@/utils/skyline';

const PACKETS_PER_LINK = 3;
const ARC_SEGMENTS = 28;

/**
 * Life on the data-center skyline:
 * - aviation lights on the tallest rooftops, each blinking on its own phase;
 * - rooftop-to-rooftop data links (faint arcs) with packets travelling along
 *   them, shrinking to nothing at both ends so they appear and land cleanly.
 * Three draw calls (one with `network` off), built-in materials so the scene
 * fog applies, and everything advances on the ambient clock: pausing
 * "Movimiento ambiental" freezes it.
 */
export function SkylineLife({ isDark, network }: { isDark: boolean; network: boolean }) {
  const towers = useMemo(() => buildSkyline(), []);
  const beacons = useMemo(() => beaconTowers(towers), [towers]);
  const links = useMemo(() => skylineLinks(towers), [towers]);
  const phases = useMemo(() => beacons.map((_, i) => (i * 0.731) % 2.4), [beacons]);

  const beaconRef = useRef<THREE.InstancedMesh>(null);
  const packetRef = useRef<THREE.InstancedMesh>(null);
  const time = useRef(0);

  const beaconGeometry = useMemo(() => new THREE.IcosahedronGeometry(0.32, 0), []);
  const packetGeometry = useMemo(() => new THREE.BoxGeometry(0.42, 0.18, 0.18), []);
  const arcGeometry = useMemo(() => {
    const points: number[] = [];
    const a: [number, number, number] = [0, 0, 0];
    const b: [number, number, number] = [0, 0, 0];
    for (const link of links) {
      for (let s = 0; s < ARC_SEGMENTS; s++) {
        linkPoint(link, s / ARC_SEGMENTS, a);
        linkPoint(link, (s + 1) / ARC_SEGMENTS, b);
        points.push(...a, ...b);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, [links]);

  useEffect(
    () => () => {
      beaconGeometry.dispose();
      packetGeometry.dispose();
      arcGeometry.dispose();
    },
    [beaconGeometry, packetGeometry, arcGeometry],
  );

  const beaconBase = useMemo(() => new THREE.Color(isDark ? '#ff6a3d' : '#c2410c'), [isDark]);
  const beaconIdle = useMemo(() => new THREE.Color(isDark ? '#3a1a10' : '#7c2d12'), [isDark]);

  useLayoutEffect(() => {
    const mesh = beaconRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    beacons.forEach((tower, i) => {
      dummy.position.set(tower.x, tower.height + 0.35, tower.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, beaconIdle);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [beacons, beaconIdle]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const point = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  const ahead = useMemo<[number, number, number]>(() => [0, 0, 0], []);

  useFrame(() => {
    const dt = studioClock.delta;
    if (dt === 0 && time.current > 0) return;
    time.current += dt;
    const t = time.current;

    const beaconsMesh = beaconRef.current;
    if (beaconsMesh) {
      for (let i = 0; i < beacons.length; i++) {
        color.copy(beaconIdle).lerp(beaconBase, beaconFlash(t, phases[i]));
        beaconsMesh.setColorAt(i, color);
      }
      if (beaconsMesh.instanceColor) beaconsMesh.instanceColor.needsUpdate = true;
    }

    const packets = packetRef.current;
    if (!packets || !network) return;
    let index = 0;
    links.forEach((link, li) => {
      for (let p = 0; p < PACKETS_PER_LINK; p++) {
        const progress = (t * (0.08 + (li % 4) * 0.015) + p / PACKETS_PER_LINK + li * 0.137) % 1;
        linkPoint(link, progress, point);
        linkPoint(link, Math.min(1, progress + 0.01), ahead);
        dummy.position.set(point[0], point[1], point[2]);
        dummy.lookAt(ahead[0], ahead[1], ahead[2]);
        dummy.rotateY(Math.PI / 2);
        // Grow from nothing at the sending roof and shrink into the receiving one
        dummy.scale.setScalar(Math.sin(progress * Math.PI));
        dummy.updateMatrix();
        packets.setMatrixAt(index, dummy.matrix);
        index += 1;
      }
    });
    packets.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="skyline-life">
      <instancedMesh ref={beaconRef} args={[beaconGeometry, undefined, beacons.length]} frustumCulled={false}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {network && (
        <>
          <lineSegments geometry={arcGeometry} frustumCulled={false}>
            <lineBasicMaterial color={isDark ? '#eb8647' : '#a3410f'} transparent opacity={isDark ? 0.16 : 0.22} depthWrite={false} />
          </lineSegments>
          <instancedMesh
            ref={packetRef}
            args={[packetGeometry, undefined, links.length * PACKETS_PER_LINK]}
            frustumCulled={false}
          >
            <meshBasicMaterial color={isDark ? '#ffb27a' : '#b84a14'} toneMapped={false} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}
