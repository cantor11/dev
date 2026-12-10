import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useCubeTexture, useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { StaticInstances, type InstanceTransform } from '@/components/canvas/StaticInstances';
import { STATIONS, getPlazaLayout } from '@/data/portfolioData';
import blueprintVert from '@/shaders/blueprintGrid.vert';
import blueprintFrag from '@/shaders/blueprintGrid.frag';
import { studioClock } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { CampusLights } from '@/pages/portfolio/staging/CampusLights';
import { withBase } from '@/utils/assetUrl';

const CAMPUS_HUB: [number, number, number] = [0, 0.012, 0];
const CUBE_FACES = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
// Full URLs keep the cache keys distinct and let the cube loads share an empty loader path.
const STUDIO_CUBE_FILES = CUBE_FACES.map((face) => withBase(`cubemap/studio/${face}.png`));
const SKY_DARK_FILES = CUBE_FACES.map((face) => withBase(`cubemap/sky-dark/${face}.webp`));
const SKY_LIGHT_FILES = CUBE_FACES.map((face) => withBase(`cubemap/sky-light/${face}.webp`));
const STONE_TEXTURE_FILES = {
  map: withBase('textures/pbr/stone-albedo.webp'),
  normalMap: withBase('textures/pbr/stone-normal.webp'),
  roughnessMap: withBase('textures/pbr/stone-roughness.webp'),
  aoMap: withBase('textures/pbr/stone-ao.webp'),
};
/** Fog matches the sky horizon tone so distant set pieces melt into it. */
const FOG = { dark: '#23170f', light: '#676865', near: 70, far: 138 } as const;

function freezeMatrix(obj: THREE.Object3D) {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

interface ConnectorSegment {
  length: number;
  midX: number;
  midZ: number;
  angle: number;
  markers: [number, number, number][];
}

function buildConnectorSegments(): ConnectorSegment[] {
  return STATIONS.slice(1).map((station) => {
    const dx = station.position[0] - CAMPUS_HUB[0];
    const dz = station.position[2] - CAMPUS_HUB[2];
    const length = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const markerCount = 12;
    const markers: [number, number, number][] = [];

    for (let i = 1; i < markerCount; i++) {
      const t = i / markerCount;
      markers.push([CAMPUS_HUB[0] + dx * t, 0.02, CAMPUS_HUB[2] + dz * t]);
    }

    return {
      length,
      midX: CAMPUS_HUB[0] + dx * 0.5,
      midZ: CAMPUS_HUB[2] + dz * 0.5,
      angle,
      markers,
    };
  });
}

const STONE_PAD_NORMAL_SCALE = new THREE.Vector2(0.35, 0.35);
const STONE_WALK_NORMAL_SCALE = new THREE.Vector2(0.3, 0.3);
const CONNECTORS = buildConnectorSegments();
const PLAZAS_BY_RADIUS = new Map<number, InstanceTransform[]>();
const PLAZA_RINGS = new Map<number, InstanceTransform[]>();
for (const station of STATIONS) {
  const { x, z, radius } = getPlazaLayout(station.id);
  const pads = PLAZAS_BY_RADIUS.get(radius) ?? [];
  pads.push({ position: [x, 0.006, z] });
  PLAZAS_BY_RADIUS.set(radius, pads);
  const rings = PLAZA_RINGS.get(radius) ?? [];
  rings.push({ position: [x, 0.013, z], rotation: [-Math.PI / 2, 0, 0] });
  PLAZA_RINGS.set(radius, rings);
}
const WALKWAYS: InstanceTransform[] = CONNECTORS.map((segment) => ({
  position: [segment.midX, 0.005, segment.midZ], rotation: [0, segment.angle, 0], scale: [1, 1, segment.length],
}));
const INLAYS: InstanceTransform[] = CONNECTORS.map((segment) => ({
  position: [segment.midX, 0.012, segment.midZ], rotation: [0, segment.angle, 0], scale: [1, 1, segment.length],
}));

const BRASS_PINS: InstanceTransform[] = CONNECTORS.flatMap((segment) =>
  segment.markers.map((position) => ({ position, scale: [0.1, 0.016, 0.1] } satisfies InstanceTransform)),
);
const STONE_BOLLARDS: InstanceTransform[] = [];
for (let index = 0; index < 32; index++) {
  const angle = (index / 32) * Math.PI * 2;
  const x = Math.cos(angle) * 24.5;
  const z = Math.sin(angle) * 24.5 - 5;
  if (index % 4 === 0) {
    BRASS_PINS.push({ position: [x, 0.22, z], scale: [0.18, 0.44, 0.18] });
  } else {
    STONE_BOLLARDS.push({ position: [x, 0.12, z], scale: [0.18, 0.22, 0.18] });
  }
}

export function PortfolioStaging() {
  const theme = usePortfolioStore((s) => s.theme);
  const currentSection = usePortfolioStore((s) => s.currentSection);
  const isAssetReady = usePortfolioStore((s) => s.isAssetReady);
  const qualityPreset = usePortfolioStore((s) => s.qualityPreset);

  const isDark = theme === 'dark';
  const fogColor = isDark ? FOG.dark : FOG.light;

  const skyDark = useCubeTexture(SKY_DARK_FILES, { path: '' });
  const skyLight = useCubeTexture(SKY_LIGHT_FILES, { path: '' });
  const studioEnvironment = useCubeTexture(STUDIO_CUBE_FILES, { path: '' });
  const scene = useThree((s) => s.scene);

  useLayoutEffect(() => {
    skyDark.colorSpace = THREE.SRGBColorSpace;
    skyLight.colorSpace = THREE.SRGBColorSpace;
    studioEnvironment.colorSpace = THREE.SRGBColorSpace;
    const previousBackground = scene.background;
    const previousEnvironment = scene.environment;
    const previousIntensity = scene.environmentIntensity;
    scene.environment = studioEnvironment;
    return () => {
      scene.background = previousBackground;
      scene.environment = previousEnvironment;
      scene.environmentIntensity = previousIntensity;
    };
  }, [scene, skyDark, skyLight, studioEnvironment]);

  useLayoutEffect(() => {
    scene.background = isDark ? skyDark : skyLight;
    scene.environmentIntensity = isDark ? 0.92 : 0.98;
  }, [scene, isDark, skyDark, skyLight]);

  const stoneTextures = useTexture(STONE_TEXTURE_FILES);

  useLayoutEffect(() => {
    stoneTextures.map.colorSpace = THREE.SRGBColorSpace;
    const maps = [
      stoneTextures.map,
      stoneTextures.normalMap,
      stoneTextures.roughnessMap,
      stoneTextures.aoMap,
    ];
    for (const tex of maps) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      tex.needsUpdate = true;
    }
  }, [stoneTextures]);

  const gridUniforms = useMemo(
    () => ({
      uGridColor: { value: new THREE.Color('#23201b') },
      uMajorColor: { value: new THREE.Color('#423c33') },
      uBackgroundColor: { value: new THREE.Color('#11100e') },
      uCellSize: { value: 1.0 },
      uMajorStep: { value: 4.0 },
      uFadeDistance: { value: 42.0 },
      uPulseOrigin: { value: new THREE.Vector2(0, 0) },
      uPulseAge: { value: -1 },
      uPulseColor: { value: new THREE.Color('#eb8647') },
      uFogColor: { value: new THREE.Color(FOG.dark) },
      uFogNear: { value: FOG.near },
      uFogFar: { value: FOG.far },
    }),
    [],
  );

  // Emit a datum pulse each time the camera settles on a station (and once on reveal)
  useEffect(() => {
    if (!isAssetReady) return;
    const { x, z } = getPlazaLayout(currentSection);
    gridUniforms.uPulseOrigin.value.set(x, z);
    gridUniforms.uPulseAge.value = usePortfolioStore.getState().ambientMotion ? 0 : -1;
  }, [currentSection, isAssetReady, gridUniforms]);

  useFrame(() => {
    const age = gridUniforms.uPulseAge;
    if (age.value < 0) return;
    if (studioClock.delta === 0) {
      age.value = -1;
      return;
    }
    age.value += studioClock.delta;
    if (age.value > 4) age.value = -1;
  });

  useEffect(() => {
    gridUniforms.uBackgroundColor.value.set(isDark ? '#23180f' : '#50514e');
    gridUniforms.uGridColor.value.set(isDark ? '#30251c' : '#686861');
    gridUniforms.uMajorColor.value.set(isDark ? '#484138' : '#817b70');
    gridUniforms.uPulseColor.value.set(isDark ? '#eb8647' : '#b84a14');
    gridUniforms.uFogColor.value.set(isDark ? FOG.dark : FOG.light);
  }, [isDark, gridUniforms]);

  const copperTrackColor = isDark ? '#9a5833' : '#b67345';
  const brassPinColor = isDark ? '#c47b49' : '#8c4f2b';
  const stoneTintColor = isDark ? '#3a3630' : '#a0998d';
  const stoneBollardColor = isDark ? '#24221e' : '#8f897d';

  return (
    <>
      <fog attach="fog" args={[fogColor, FOG.near, FOG.far]} />

      {/* Architectural Matte Drafting Floor (Layer 0) */}
      <mesh
        position={[0, 0, -5]}
        rotation-x={-Math.PI / 2}
        onUpdate={freezeMatrix}
      >
        <planeGeometry args={[400, 400]} />
        <shaderMaterial
          vertexShader={blueprintVert}
          fragmentShader={blueprintFrag}
          uniforms={gridUniforms}
        />
      </mesh>

      {/* Transparent Shadow Catcher */}
      {qualityPreset !== 'performance' && (
        <mesh
          position={[0, 0.004, -5]}
          rotation-x={-Math.PI / 2}
          receiveShadow
          onUpdate={freezeMatrix}
        >
          <planeGeometry args={[90, 90]} />
          <shadowMaterial transparent opacity={isDark ? 0.56 : 0.34} />
        </mesh>
      )}

      {/* Honed Stone PBR Walkways, Station Plazas, Copper Datum Rings & Instanced Markers (Layer 0) */}
      <group name="campus-architecture-layer0">
        {Array.from(PLAZAS_BY_RADIUS, ([radius, instances]) => (
          <StaticInstances key={`pad-${radius}`} instances={instances} receiveShadow={qualityPreset !== 'performance'}>
            <cylinderGeometry args={[radius, radius + 0.08, 0.012, 32]} />
            <meshStandardMaterial
              map={stoneTextures.map}
              normalMap={stoneTextures.normalMap}
              normalScale={STONE_PAD_NORMAL_SCALE}
              roughnessMap={stoneTextures.roughnessMap}
              aoMap={stoneTextures.aoMap}
              aoMapIntensity={0.65}
              color={stoneTintColor}
              roughness={0.86}
              metalness={0.08}
            />
          </StaticInstances>
        ))}
        {Array.from(PLAZA_RINGS, ([radius, instances]) => (
          <StaticInstances key={`ring-${radius}`} instances={instances}>
            <ringGeometry args={[radius + 0.14, radius + 0.2, 48]} />
            <meshStandardMaterial color={copperTrackColor} metalness={0.8} roughness={0.32} />
          </StaticInstances>
        ))}
        <StaticInstances instances={WALKWAYS} receiveShadow={qualityPreset !== 'performance'}>
          <boxGeometry args={[0.78, 0.01, 1]} />
          <meshStandardMaterial
            map={stoneTextures.map}
            normalMap={stoneTextures.normalMap}
            normalScale={STONE_WALK_NORMAL_SCALE}
            roughnessMap={stoneTextures.roughnessMap}
            aoMap={stoneTextures.aoMap}
            color={stoneTintColor}
            roughness={0.88}
            metalness={0.08}
          />
        </StaticInstances>
        <StaticInstances instances={INLAYS}>
          <boxGeometry args={[0.06, 0.008, 1]} />
          <meshStandardMaterial color={copperTrackColor} metalness={0.8} roughness={0.34} />
        </StaticInstances>

        {/* Outer Architectural Datum Ring */}
        <mesh
          position={[0, 0.008, -5]}
          rotation-x={-Math.PI / 2}
          onUpdate={freezeMatrix}
        >
          <ringGeometry args={[24.42, 24.58, 64]} />
          <meshStandardMaterial
            color={copperTrackColor}
            metalness={0.76}
            roughness={0.38}
          />
        </mesh>

        {/* GPU-Instanced Brass Survey Pins & Major Perimeter Bollards (52 instances -> 1 draw call) */}
        <StaticInstances instances={BRASS_PINS}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={brassPinColor}
            metalness={0.72}
            roughness={0.36}
          />
        </StaticInstances>

        {/* Guide lamps along the walkways and LED rings around the plazas (not on Rendimiento) */}
        {qualityPreset !== 'performance' && <CampusLights />}

        {/* GPU-Instanced Stone Perimeter Bollards (24 instances -> 1 draw call) */}
        <StaticInstances instances={STONE_BOLLARDS}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={stoneBollardColor}
            metalness={0.14}
            roughness={0.85}
          />
        </StaticInstances>
      </group>
    </>
  );
}

// Use the same batch cache keys as the scene so these requests can run before it suspends.
useTexture.preload(Object.values(STONE_TEXTURE_FILES));
useCubeTexture.preload(SKY_DARK_FILES, { path: '' });
useCubeTexture.preload(SKY_LIGHT_FILES, { path: '' });
useCubeTexture.preload(STUDIO_CUBE_FILES, { path: '' });
