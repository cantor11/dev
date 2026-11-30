import { useRef } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { studioUniforms } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { withBase } from '@/utils/assetUrl';

export const STATION_LABEL_FONT = withBase('fonts/Roboto-Bold.ttf');

type TroikaText = THREE.Mesh & { fillOpacity: number };

interface StationLabelProps {
  position: [number, number, number];
  text: string;
  fontSize?: number;
}

/** 3D station caption that fades in once the construction reveal reaches the top. */
export function StationLabel({ position, text, fontSize = 0.15 }: StationLabelProps) {
  const isDark = usePortfolioStore((s) => s.theme === 'dark');
  const textRef = useRef<TroikaText>(null);

  useFrame(() => {
    const label = textRef.current;
    if (!label) return;
    const opacity = THREE.MathUtils.smoothstep(studioUniforms.uStudioReveal.value, 0.55, 0.95);
    if (label.fillOpacity !== opacity) {
      label.fillOpacity = opacity;
      label.visible = opacity > 0.001;
    }
  });

  return (
    <Text
      ref={textRef}
      position={position}
      font={STATION_LABEL_FONT}
      fontSize={fontSize}
      color={isDark ? '#f3efe6' : '#161513'}
      anchorX="center"
      anchorY="middle"
      fillOpacity={0}
    >
      {text}
    </Text>
  );
}
