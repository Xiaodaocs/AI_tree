'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  Group,
  Points,
} from 'three';

import { TRUNK_COLORS } from '@/lib/colors';
import type { Trunk } from '@/types/event';

import { useSceneLOD } from './LODManager';

interface ParticleFieldProps {
  isDarkMode: boolean;
  compact?: boolean;
}

function seededRandom(seed: number): () => number {
  let current = seed >>> 0;
  return () => {
    current = (current * 1664525 + 1013904223) >>> 0;
    return current / 4294967296;
  };
}

export default function ParticleField({
  isDarkMode,
  compact = false,
}: ParticleFieldProps) {
  const pointsRef = useRef<Points>(null);
  const groupRef = useRef<Group>(null);
  const { particleCount } = useSceneLOD();
  const effectiveParticleCount = compact
    ? Math.min(240, particleCount)
    : particleCount;
  const { positions, colors, sizes } = useMemo(() => {
    const random = seededRandom(0xa17e2026);
    const trunks: Trunk[] = ['text', 'image', 'video', 'other'];
    const positionArray = new Float32Array(effectiveParticleCount * 3);
    const colorArray = new Float32Array(effectiveParticleCount * 3);
    const sizeArray = new Float32Array(effectiveParticleCount);

    for (let index = 0; index < effectiveParticleCount; index += 1) {
      const positionOffset = index * 3;
      positionArray[positionOffset] = -52 + random() * 104;
      positionArray[positionOffset + 1] = -24 + random() * 48;
      positionArray[positionOffset + 2] = -10 + random() * 68;

      const trunk = trunks[Math.floor(random() * trunks.length)] ?? 'other';
      const particleColor = new Color(TRUNK_COLORS[trunk].glow);
      particleColor.offsetHSL((random() - 0.5) * 0.035, 0, random() * 0.13);
      colorArray[positionOffset] = particleColor.r;
      colorArray[positionOffset + 1] = particleColor.g;
      colorArray[positionOffset + 2] = particleColor.b;
      sizeArray[index] = 0.55 + random() * 0.9;
    }

    return {
      positions: positionArray,
      colors: colorArray,
      sizes: sizeArray,
    };
  }, [effectiveParticleCount]);

  useFrame(({ clock }, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.z += delta * 0.0022;
      groupRef.current.position.z =
        Math.sin(clock.elapsedTime * 0.18) * 0.42;
    }
    if (pointsRef.current) {
      pointsRef.current.rotation.x =
        Math.sin(clock.elapsedTime * 0.11) * 0.007;
    }
  });

  return (
    <group ref={groupRef} renderOrder={0}>
      <points ref={pointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
          <bufferAttribute attach="attributes-size" args={[sizes, 1]} />
        </bufferGeometry>
        <pointsMaterial
          size={isDarkMode ? 0.22 : 0.16}
          sizeAttenuation
          vertexColors
          transparent
          opacity={isDarkMode ? 0.72 : 0.43}
          alphaTest={0.015}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
