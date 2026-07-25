'use client';

import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import { Group } from 'three';

import { useSceneLOD } from './LODManager';

interface FloatingTreeGroupProps {
  children: ReactNode;
}

/**
 * 浮动生命感效果：整棵树轻微上下浮动 + 缓慢旋转，营造有机生命体的呼吸感。
 * 使用 useFrame 实现平滑动画，尊重 reduced motion 设置。
 */
export default function FloatingTreeGroup({
  children,
}: FloatingTreeGroupProps) {
  const groupRef = useRef<Group>(null);
  const { reducedMotion } = useSceneLOD();

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;

    const time = state.clock.elapsedTime;

    // 垂直浮动：幅度 0.15，周期 6 秒
    const floatY = Math.sin(time * 0.167) * 0.15;

    // 缓慢旋转：幅度 0.003 弧度，周期 20 秒
    const rotateY = Math.sin(time * 0.05) * 0.003;

    // 轻微缩放呼吸：幅度 0.002，周期 8 秒
    const breatheScale = 1 + Math.sin(time * 0.125) * 0.002;

    groupRef.current.position.y = floatY;
    groupRef.current.rotation.y = rotateY;
    groupRef.current.scale.setScalar(breatheScale);
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {children}
    </group>
  );
}
