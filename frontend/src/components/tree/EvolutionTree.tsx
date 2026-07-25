'use client';

import {
  Environment,
  Lightformer,
  Stars,
} from '@react-three/drei';
import {
  Canvas,
  useThree,
} from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useReducedMotion } from 'framer-motion';
import {
  Suspense,
  memo,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  PCFSoftShadowMap,
  SRGBColorSpace,
} from 'three';

import { TRUNK_COLORS } from '@/lib/colors';
import {
  buildDynamicTreeLayout,
  dynamicProductPlacementMap,
  selectVisibleDynamicProducts,
} from '@/lib/dynamicTreeLayout';
import {
  buildTreeLayout,
  productPlacementMap,
  selectVisibleProducts,
} from '@/lib/treeLayout';
import { useThemeStore } from '@/store/themeStore';
import { useTreeStore } from '@/store/treeStore';
import { useUIStore } from '@/store/uiStore';
import type { Event } from '@/types/event';
import type { Connection } from '@/types/tree';
import type { DynamicTrunkInfo } from '@/lib/treeFile';

import BranchNode from './BranchNode';
import CameraController from './CameraController';
import CrossLinks from './CrossLinks';
import FloatingTreeGroup from './FloatingTreeGroup';
import ForestFog from './ForestFog';
import LODManager, { useSceneLOD } from './LODManager';
import ParticleField from './ParticleField';
import TreeSkeleton from './TreeSkeleton';

export interface EvolutionTreeProps {
  nodes: Event[];
  layoutNodes: Event[];
  connections: Connection[];
  trunks?: DynamicTrunkInfo[];
}

function RendererSettings({ isDarkMode }: { isDarkMode: boolean }) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    gl.outputColorSpace = SRGBColorSpace;
    gl.toneMapping = ACESFilmicToneMapping;
    gl.toneMappingExposure = isDarkMode ? 1.03 : 0.9;
  }, [gl, isDarkMode]);

  return null;
}

function SacredGround({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <group position={[0, 0, -14.35]}>
      <mesh receiveShadow>
        <circleGeometry args={[66, 96]} />
        <meshStandardMaterial
          color={isDarkMode ? '#071D19' : '#E4E9E2'}
          roughness={0.96}
          metalness={0}
          transparent
          opacity={isDarkMode ? 0.9 : 0.86}
        />
      </mesh>
      {[9, 17, 27, 39].map((radius, index) => (
        <mesh key={radius} position={[0, 0, 0.025 + index * 0.006]}>
          <ringGeometry args={[radius - 0.05, radius, 96]} />
          <meshBasicMaterial
            color={index === 0 ? '#D8B85E' : '#4D9B72'}
            transparent
            opacity={isDarkMode ? 0.11 - index * 0.016 : 0.075 - index * 0.01}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function SceneLighting({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <>
      <ambientLight
        color={isDarkMode ? '#78998D' : '#D5DED8'}
        intensity={isDarkMode ? 0.48 : 0.86}
      />
      <hemisphereLight
        args={[
          isDarkMode ? '#9FC2B3' : '#F9FBF7',
          isDarkMode ? '#03110F' : '#C9D1CB',
          isDarkMode ? 0.72 : 0.94,
        ]}
        position={[0, 0, 60]}
      />
      <directionalLight
        color="#F2D58D"
        intensity={isDarkMode ? 2.2 : 1.65}
        position={[-18, -28, 68]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={150}
        shadow-camera-left={-58}
        shadow-camera-right={58}
        shadow-camera-top={62}
        shadow-camera-bottom={-42}
      />
      {/* 全场只保留一个内部补光，避免每根枝干各自创建 PointLight。 */}
      <pointLight
        color={isDarkMode ? '#55C987' : '#6B9D7D'}
        intensity={isDarkMode ? 5.2 : 2}
        distance={48}
        decay={1.85}
        position={[0, -2, 9]}
      />
    </>
  );
}

const LocalEnvironment = memo(function LocalEnvironment({
  isDarkMode,
}: {
  isDarkMode: boolean;
}) {
  return (
    <Environment resolution={64} frames={1}>
      <Lightformer
        form="rect"
        intensity={isDarkMode ? 1.8 : 2.1}
        color={isDarkMode ? '#75B895' : '#FFFFFF'}
        position={[-18, -26, 42]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[30, 12, 1]}
      />
      <Lightformer
        form="ring"
        intensity={isDarkMode ? 2.4 : 1.3}
        color="#D9BE76"
        position={[2, 8, 38]}
        rotation={[0, Math.PI / 2, 0]}
        scale={17}
      />
      <Lightformer
        form="rect"
        intensity={isDarkMode ? 1.4 : 1.7}
        color="#A9C7D9"
        position={[36, 16, 34]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[24, 8, 1]}
      />
    </Environment>
  );
});

function SceneContents({
  nodes,
  layoutNodes,
  connections,
  trunks,
  isDarkMode,
}: EvolutionTreeProps & { isDarkMode: boolean }) {
  const { starCount, level } = useSceneLOD();
  const canvasWidth = useThree((state) => state.size.width);
  const isCompactViewport = canvasWidth < 768;
  const detailLevel = useTreeStore((state) => state.detailLevel);
  const cameraFocus = useTreeStore((state) => state.cameraFocus);
  const selectedEventId = useUIStore((state) => state.selectedEventId);
  const isDynamicTree = Boolean(trunks && trunks.length > 0);
  const stableLayoutNodes = layoutNodes.length > 0 ? layoutNodes : nodes;
  const layout = useMemo(
    () =>
      isDynamicTree
        ? buildDynamicTreeLayout(stableLayoutNodes, trunks ?? [])
        : buildTreeLayout(stableLayoutNodes),
    [isDynamicTree, stableLayoutNodes, trunks],
  );
  const maxNodes = useUIStore((state) => state.maxNodes);
  const visibleNodes = useMemo(
    () =>
      isDynamicTree
        ? selectVisibleDynamicProducts({
            events: nodes,
            layout,
            detailLevel,
            focus: cameraFocus,
            selectedEventId,
            maxNodes,
          })
        : selectVisibleProducts({
            events: nodes,
            layout,
            detailLevel,
            focus: cameraFocus,
            selectedEventId,
            maxNodes,
          }),
    [cameraFocus, detailLevel, isDynamicTree, layout, maxNodes, nodes, selectedEventId],
  );
  const placements = useMemo(
    () =>
      isDynamicTree
        ? dynamicProductPlacementMap(layout)
        : productPlacementMap(layout),
    [isDynamicTree, layout],
  );
  const visibleProductIds = useMemo(
    () => new Set(visibleNodes.map((event) => event.id)),
    [visibleNodes],
  );
  const candidateEventIds = useMemo(
    () => new Set(nodes.map((event) => event.id)),
    [nodes],
  );
  const positionedNodes = useMemo(
    () =>
      visibleNodes.flatMap((event) => {
        const placement = placements.get(event.id);
        return placement
          ? [{ ...event, position: placement.position }]
          : [];
      }),
    [placements, visibleNodes],
  );
  const visibleConnections = useMemo(
    () =>
      connections.filter(
        (connection) =>
          visibleProductIds.has(connection.source_id) &&
          visibleProductIds.has(connection.target_id),
      ),
    [connections, visibleProductIds],
  );

  return (
    <>
      <color
        attach="background"
        args={[isDarkMode ? '#071714' : '#E9EDE8']}
      />
      <ForestFog isDarkMode={isDarkMode} />
      <RendererSettings isDarkMode={isDarkMode} />
      <SceneLighting isDarkMode={isDarkMode} />
      <LocalEnvironment isDarkMode={isDarkMode} />
      <SacredGround isDarkMode={isDarkMode} />

      <Stars
        radius={130}
        depth={90}
        count={isCompactViewport ? Math.min(starCount, 80) : starCount}
        factor={isDarkMode ? 2 : 1.15}
        saturation={0.58}
        fade
        speed={0.12}
      />
      <ParticleField
        isDarkMode={isDarkMode}
        compact={isCompactViewport}
      />

      <FloatingTreeGroup>
        <TreeSkeleton
          layout={layout}
          nodes={nodes}
          visibleProductIds={visibleProductIds}
          candidateEventIds={candidateEventIds}
          detailLevel={detailLevel}
          isDarkMode={isDarkMode}
          isDynamicTree={isDynamicTree}
        />
        {detailLevel !== 'overview' || selectedEventId ? (
          <CrossLinks
            nodes={positionedNodes}
            connections={visibleConnections}
          />
        ) : null}
        {visibleNodes.map((event) => {
          const placement = placements.get(event.id);
          return placement ? (
            <BranchNode
              key={event.id}
              event={event}
              position={placement.position}
              colorOverride={placement.visual_color}
            />
          ) : null;
        })}
      </FloatingTreeGroup>

      <CameraController layout={layout} />

      {isDarkMode && !isCompactViewport ? (
        <EffectComposer
          enableNormalPass={false}
          multisampling={level === 'high' ? 2 : 0}
        >
          <Bloom
            mipmapBlur
            intensity={0.34}
            luminanceThreshold={0.9}
            luminanceSmoothing={0.16}
          />
        </EffectComposer>
      ) : null}
    </>
  );
}

export default function EvolutionTree({
  nodes,
  layoutNodes,
  connections,
  trunks,
}: EvolutionTreeProps) {
  const reduceMotion = useReducedMotion();
  const theme = useThemeStore((state) => state.theme);
  const isDarkMode = theme === 'dark';

  const clearSelection = useCallback(() => {
    const { selectedEventId, setSelectedEventId } = useUIStore.getState();
    if (selectedEventId) setSelectedEventId(null);
  }, []);

  return (
    <div
      className="h-full min-h-[360px] w-full overflow-hidden"
      style={{
        background: isDarkMode
          ? 'radial-gradient(circle at 50% 38%, #13352D 0%, #071714 48%, #030B0A 100%)'
          : 'radial-gradient(circle at 50% 34%, #F7F9F5 0%, #E9EDE8 54%, #DDE4DF 100%)',
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop={reduceMotion ? 'demand' : 'always'}
        camera={{
          position: [0, -108, 36],
          fov: 40,
          near: 0.1,
          far: 360,
          up: [0, 0, 1],
        }}
        gl={{
          alpha: false,
          antialias: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ camera, gl }) => {
          camera.up.set(0, 0, 1);
          camera.updateProjectionMatrix();
          gl.outputColorSpace = SRGBColorSpace;
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = isDarkMode ? 1.03 : 0.9;
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = PCFSoftShadowMap;
        }}
        onPointerMissed={clearSelection}
      >
        <Suspense fallback={null}>
          <LODManager reducedMotion={Boolean(reduceMotion)}>
            <SceneContents
              nodes={nodes}
              layoutNodes={layoutNodes}
              connections={connections}
              trunks={trunks}
              isDarkMode={isDarkMode}
            />
          </LODManager>
        </Suspense>
      </Canvas>
    </div>
  );
}

export { TRUNK_COLORS };
