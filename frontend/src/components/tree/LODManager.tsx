'use client';

import {
  AdaptiveDpr,
  PerformanceMonitor,
  type PerformanceMonitorApi,
} from '@react-three/drei';
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useTreeStore } from '@/store/treeStore';
import type { RenderQuality } from '@/types/tree';

export interface SceneLODConfig {
  level: RenderQuality;
  tubeSegments: number;
  tubeRadialSegments: number;
  nodeSegments: number;
  particleCount: number;
  starCount: number;
  connectionSamples: number;
  showAmbientMist: boolean;
  reducedMotion: boolean;
}

const QUALITY_CONFIG: Record<RenderQuality, SceneLODConfig> = {
  high: {
    level: 'high',
    tubeSegments: 76,
    tubeRadialSegments: 12,
    nodeSegments: 16,
    particleCount: 280,
    starCount: 220,
    connectionSamples: 30,
    showAmbientMist: true,
    reducedMotion: false,
  },
  medium: {
    level: 'medium',
    tubeSegments: 56,
    tubeRadialSegments: 9,
    nodeSegments: 12,
    particleCount: 180,
    starCount: 140,
    connectionSamples: 22,
    showAmbientMist: true,
    reducedMotion: false,
  },
  low: {
    level: 'low',
    tubeSegments: 36,
    tubeRadialSegments: 7,
    nodeSegments: 8,
    particleCount: 100,
    starCount: 80,
    connectionSamples: 16,
    showAmbientMist: false,
    reducedMotion: false,
  },
};

const LODContext = createContext<SceneLODConfig>(QUALITY_CONFIG.high);

export function useSceneLOD(): SceneLODConfig {
  return useContext(LODContext);
}

interface LODManagerProps {
  children: ReactNode;
  reducedMotion?: boolean;
}

function qualityFromFactor(factor: number): RenderQuality {
  if (factor < 0.38) return 'low';
  if (factor < 0.72) return 'medium';
  return 'high';
}

/**
 * Keeps expensive scene details on one shared budget. The explicit quality
 * setting is an upper bound; automatic performance sampling may only lower it.
 */
export default function LODManager({
  children,
  reducedMotion = false,
}: LODManagerProps) {
  const preferredQuality = useTreeStore((state) => state.quality);
  const [automaticQuality, setAutomaticQuality] =
    useState<RenderQuality>('high');

  const effectiveQuality = useMemo<RenderQuality>(() => {
    const rank: Record<RenderQuality, number> = {
      low: 0,
      medium: 1,
      high: 2,
    };
    return rank[preferredQuality] <= rank[automaticQuality]
      ? preferredQuality
      : automaticQuality;
  }, [automaticQuality, preferredQuality]);

  const handlePerformanceChange = (api: PerformanceMonitorApi) => {
    setAutomaticQuality(qualityFromFactor(api.factor));
  };
  const contextValue = useMemo(
    () => ({
      ...QUALITY_CONFIG[effectiveQuality],
      reducedMotion,
    }),
    [effectiveQuality, reducedMotion],
  );

  return (
    <LODContext.Provider value={contextValue}>
      <PerformanceMonitor
        bounds={(refreshRate) => [refreshRate * 0.48, refreshRate * 0.82]}
        flipflops={3}
        onChange={handlePerformanceChange}
        onFallback={() => setAutomaticQuality('low')}
      />
      <AdaptiveDpr pixelated />
      {children}
    </LODContext.Provider>
  );
}
