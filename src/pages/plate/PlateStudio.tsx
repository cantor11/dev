import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, useGLTF } from '@react-three/drei';
import { DRACO_DECODER_PATH } from '@/components/canvas/modelPreload';
import { withBase } from '@/utils/assetUrl';

/**
 * Development-only product shot of the workstation for the landing plate
 * (open /?plate with `npm run dev`). Transparent background, no plinth,
 * dramatic but on-palette lighting. The capture is exported to
 * public/images/landing/ as WebP with alpha, so the 2D cover can show the
 * setup without a container.
 */

const PLINTH_CUT = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.183);

function Workstation() {
  const gltf = useGLTF(withBase('models-3d/workstation.glb'), DRACO_DECODER_PATH);
  const scene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [gltf.scene]);
  return <primitive object={scene} />;
}

function StudioRenderer() {
  const { gl, camera } = useThree();
  useEffect(() => {
    gl.setClearColor(0x000000, 0);
    gl.localClippingEnabled = true;
    gl.clippingPlanes = [PLINTH_CUT];
    camera.lookAt(-0.02, 0.98, -0.05);
  }, [gl, camera]);
  return null;
}

export function PlateStudio() {
  useEffect(() => {
    for (const el of [document.documentElement, document.body, document.getElementById('root')]) {
      if (el) el.style.background = 'transparent';
    }
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 28, near: 0.1, far: 50, position: [2.95, 2.15, 4.1] }}
        gl={{
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
      >
        <StudioRenderer />
        <Environment
          files={['px.png', 'nx.png', 'py.png', 'ny.png', 'pz.png', 'nz.png']}
          path={withBase('cubemap/studio/')}
          background={false}
          environmentIntensity={0.55}
        />
        <ambientLight intensity={0.08} color="#f5f0e6" />

        {/* Warm key with a soft contact shadow */}
        <directionalLight
          position={[-2.6, 5.2, 4.2]}
          intensity={2.1}
          color="#fff1df"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-2.2}
          shadow-camera-right={2.2}
          shadow-camera-top={2.2}
          shadow-camera-bottom={-2.2}
          shadow-radius={4}
        />
        {/* Copper rim from behind: draws every chamfer edge */}
        <directionalLight position={[2.8, 2.6, -4.2]} intensity={1.9} color="#eb8647" />
        <directionalLight position={[-3.6, 1.6, -2.4]} intensity={0.55} color="#e07a3e" />
        {/* Cool low fill so the shadow side keeps detail */}
        <directionalLight position={[4.2, 1.1, 2.6]} intensity={0.35} color="#b3c2d1" />
        {/* Neutral fill from the camera side keeps aluminium reading as aluminium */}
        <directionalLight position={[3.6, 2.2, 3.2]} intensity={0.95} color="#e6e9ec" />

        {/* The architect lamp actually lights the desk */}
        <spotLight
          position={[0.58, 1.27, 0.3]}
          angle={0.75}
          penumbra={0.85}
          distance={2.4}
          decay={1.6}
          intensity={5.5}
          color="#ffd7a3"
          castShadow
          shadow-mapSize={[1024, 1024]}
          onUpdate={(light) => {
            light.target.position.set(0.35, 0.9, 0.22);
            light.target.updateMatrixWorld();
          }}
        />

        <Workstation />

        {/* Soft contact shadow only: the cutout sits on the page without a floor plane */}
        <ContactShadows position={[0, 0.184, 0]} scale={4.2} blur={2.6} far={1.1} opacity={0.6} resolution={1024} color="#161513" />
      </Canvas>
    </div>
  );
}
