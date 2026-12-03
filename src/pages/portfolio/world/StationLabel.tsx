import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Billboard, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { studioUniforms } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { withBase } from '@/utils/assetUrl';

// Same family as the HUD; troika reads WOFF (not WOFF2), latin subset
export const STATION_LABEL_FONT = withBase('fonts/IBMPlexSans-SemiBold.woff');

type TroikaText = THREE.Mesh & { fillOpacity: number; outlineOpacity: number };

interface StationLabelProps {
  position: [number, number, number];
  text: string;
  fontSize?: number;
}

/**
 * Labels fade with their distance to the orbit target, so only the station in
 * focus is captioned and far captions never stack over it (zoom independent).
 */
const LABEL_FADE_NEAR = 7;
const LABEL_FADE_FAR = 11;

/** 3D station caption that fades in once the construction reveal reaches the top. */
export function StationLabel({ position, text, fontSize = 0.15 }: StationLabelProps) {
  const textRef = useRef<TroikaText>(null);
  const worldPosition = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, controls }) => {
    const label = textRef.current;
    if (!label) return;
    const focus = (controls as { target?: THREE.Vector3 } | null)?.target ?? camera.position;
    const distance = label.getWorldPosition(worldPosition).distanceTo(focus);
    const reveal = THREE.MathUtils.smoothstep(studioUniforms.uStudioReveal.value, 0.55, 0.95);
    const nearness = 1 - THREE.MathUtils.smoothstep(distance, LABEL_FADE_NEAR, LABEL_FADE_FAR);
    // The arcade close-up sits right under the desk caption: hide captions while playing
    const playing = usePortfolioStore.getState().arcadeActive ? 0 : 1;
    const opacity = Math.round(reveal * nearness * playing * 100) / 100;
    if (label.fillOpacity !== opacity) {
      label.fillOpacity = opacity;
      label.outlineOpacity = opacity * 0.85;
      label.visible = opacity > 0.001;
    }
  });

  // Yaw-only billboard: readable from any orbit angle, never mirrored
  return (
    <Billboard position={position} lockX lockZ>
      <Text
        ref={textRef}
        font={STATION_LABEL_FONT}
        fontSize={fontSize}
        color="#faf5ea"
        outlineWidth="5%"
        outlineColor="#211d17"
        outlineOpacity={0}
        anchorX="center"
        anchorY="middle"
        fillOpacity={0}
      >
        {text}
      </Text>
    </Billboard>
  );
}
