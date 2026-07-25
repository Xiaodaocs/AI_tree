'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import { Vector3 } from 'three';

import type { TreePoint } from '@/types/tree';

export type DistanceLODLevel = 'near' | 'middle' | 'far';

const CHECK_INTERVAL_SECONDS = 0.34;

/**
 * 按对象到相机的真实距离分档，并使用滞回区间避免缩放临界点反复重建几何。
 */
export function useDistanceLOD(position: TreePoint): DistanceLODLevel {
  const [positionX, positionY, positionZ] = position;
  const objectPosition = useMemo(
    () => new Vector3(positionX, positionY, positionZ),
    [positionX, positionY, positionZ],
  );
  const [level, setLevel] = useState<DistanceLODLevel>('far');
  const levelRef = useRef<DistanceLODLevel>('far');
  const lastCheckRef = useRef(-CHECK_INTERVAL_SECONDS);

  useFrame(({ camera, clock }) => {
    if (
      clock.elapsedTime - lastCheckRef.current <
      CHECK_INTERVAL_SECONDS
    ) {
      return;
    }
    lastCheckRef.current = clock.elapsedTime;
    const distance = camera.position.distanceTo(objectPosition);
    const current = levelRef.current;
    let next = current;

    if (current === 'near') {
      if (distance > 68) next = 'middle';
    } else if (current === 'middle') {
      if (distance < 56) next = 'near';
      else if (distance > 116) next = 'far';
    } else if (distance < 100) {
      next = 'middle';
    }

    if (next !== current) {
      levelRef.current = next;
      setLevel(next);
    }
  });

  return level;
}
