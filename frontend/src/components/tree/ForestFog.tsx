'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, Mesh } from 'three';

import { useSceneLOD } from './LODManager';

interface ForestFogProps {
  isDarkMode: boolean;
}

interface FogWisp {
  position: [number, number, number];
  scale: [number, number, number];
  speed: number;
  phase: number;
}

function FogWispMesh({
  wisp,
  index,
  isDarkMode,
}: {
  wisp: FogWisp;
  index: number;
  isDarkMode: boolean;
}) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const time = clock.elapsedTime * wisp.speed + wisp.phase;
    meshRef.current.position.x =
      wisp.position[0] + Math.sin(time * 0.47) * 4.2;
    meshRef.current.position.y =
      wisp.position[1] + Math.cos(time * 0.38) * 2.6;
    meshRef.current.position.z =
      wisp.position[2] + Math.sin(time * 0.31) * 0.8;
    meshRef.current.rotation.z = time * (index % 2 === 0 ? 0.025 : -0.018);
  });

  return (
    <mesh
      ref={meshRef}
      position={wisp.position}
      scale={wisp.scale}
      renderOrder={-1}
    >
      <sphereGeometry args={[1, 16, 8]} />
      <meshBasicMaterial
        color={isDarkMode ? '#70D99A' : '#D9F6DA'}
        transparent
        opacity={isDarkMode ? 0.026 : 0.04}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function ForestFog({ isDarkMode }: ForestFogProps) {
  const groupRef = useRef<Group>(null);
  const { showAmbientMist, level } = useSceneLOD();
  const wisps = useMemo<FogWisp[]>(
    () => [
      {
        position: [-24, -10, -8],
        scale: [20, 8, 3.2],
        speed: 0.34,
        phase: 0,
      },
      {
        position: [1, 9, -5],
        scale: [28, 9, 4],
        speed: 0.27,
        phase: 1.7,
      },
      {
        position: [25, -7, -7],
        scale: [22, 7, 2.8],
        speed: 0.3,
        phase: 3.2,
      },
      {
        position: [5, 12, 16],
        scale: [22, 9, 3.4],
        speed: 0.24,
        phase: 5.1,
      },
    ],
    [],
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.z =
      Math.sin(clock.elapsedTime * 0.13) * 0.28;
  });

  return (
    <>
      <fogExp2
        attach="fog"
        args={[
          isDarkMode ? '#071714' : '#E9EDE8',
          level === 'low' ? 0.0092 : isDarkMode ? 0.0078 : 0.0062,
        ]}
      />
      {showAmbientMist ? (
        <group ref={groupRef}>
          {wisps.map((wisp, index) => (
            <FogWispMesh
              key={`${wisp.position.join('-')}-${index}`}
              wisp={wisp}
              index={index}
              isDarkMode={isDarkMode}
            />
          ))}
        </group>
      ) : null}
    </>
  );
}
