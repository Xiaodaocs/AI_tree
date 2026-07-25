'use client';

import { animated, useSpring } from '@react-spring/three';
import { Edges, Html } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { memo, useRef } from 'react';
import { MeshStandardMaterial } from 'three';

import EventCardMini from '@/components/cards/EventCardMini';
import { useNodeInteraction } from '@/hooks/useNodeInteraction';
import { useDistanceLOD } from '@/hooks/useDistanceLOD';
import {
  computeNodeColor,
  computeNodeSize,
  MILESTONE_STYLES,
} from '@/lib/colors';
import { firstSafeExternalUrl } from '@/lib/utils';
import { useThemeStore } from '@/store/themeStore';
import { useUIStore } from '@/store/uiStore';
import type { Event, NodeShape } from '@/types/event';
import type { TreePoint } from '@/types/tree';

import { useSceneLOD } from './LODManager';

interface BranchNodeProps {
  event: Event;
  position: TreePoint;
  colorOverride?: string;
}

interface NodeGeometryProps {
  shape: NodeShape;
  radius: number;
  segments: number;
}

function NodeGeometry({ shape, radius, segments }: NodeGeometryProps) {
  const radialSegments = Math.max(6, Math.min(16, segments));
  switch (shape) {
    case 'diamond':
    case 'octahedron':
      return <octahedronGeometry args={[radius, 0]} />;
    case 'cube':
      return (
        <boxGeometry
          args={[radius * 1.45, radius * 1.45, radius * 1.45]}
        />
      );
    case 'cylinder':
      return (
        <cylinderGeometry
          args={[radius * 0.72, radius, radius * 1.65, radialSegments, 1]}
        />
      );
    case 'torus':
      return (
        <torusGeometry
          args={[
            radius * 0.66,
            radius * 0.25,
            6,
            radialSegments,
          ]}
        />
      );
    case 'icosahedron':
      return <icosahedronGeometry args={[radius, 1]} />;
    case 'sphere':
    default:
      return (
        <sphereGeometry
          args={[radius, radialSegments, Math.max(6, radialSegments - 3)]}
        />
      );
  }
}

function BranchNode({ event, position, colorOverride }: BranchNodeProps) {
  const theme = useThemeStore((state) => state.theme);
  const labelsVisible = useUIStore((state) => state.labelsVisible);
  const isDarkMode = theme === 'dark';
  const { nodeSegments, reducedMotion } = useSceneLOD();
  const distanceLevel = useDistanceLOD(position);
  const effectiveNodeSegments =
    distanceLevel === 'near'
      ? nodeSegments
      : distanceLevel === 'middle'
        ? Math.max(8, Math.round(nodeSegments * 0.7))
        : 6;
  const isCompactViewport = useThree((state) => state.size.width < 768);
  const {
    hovered,
    selected,
    onPointerEnter,
    onPointerLeave,
    onSelect,
  } = useNodeInteraction(event.id);
  const color = colorOverride ?? computeNodeColor(
    event.trunk,
    event.category,
    event.milestone_level,
    isDarkMode,
  );
  // 产品叶端只使用一个低面数几何；大小与透明度足以表达 S-D 等级。
  const radius = Math.min(
    1.7,
    Math.max(
      0.28,
      computeNodeSize(event.importance, event.milestone_level) * 0.62,
    ),
  );
  const style = MILESTONE_STYLES[event.milestone_level];
  const sourceUrl = firstSafeExternalUrl(event.source_url, event.url);
  const emphasis = hovered ? 1.16 : selected ? 1.1 : 1;
  const { animatedScale } = useSpring({
    animatedScale: emphasis,
    config: { mass: 0.7, tension: 240, friction: 20 },
    immediate: reducedMotion,
  });
  const emissiveIntensity: Record<Event['milestone_level'], number> = {
    S: isDarkMode ? 0.42 : 0.12,
    A: isDarkMode ? 0.22 : 0.07,
    B: isDarkMode ? 0.07 : 0.025,
    C: 0.015,
    D: 0,
  };

  // 呼吸效果：emissive 强度随时间轻微脉动
  const materialRef = useRef<MeshStandardMaterial>(null);
  const baseEmissive = emissiveIntensity[event.milestone_level];

  useFrame((state) => {
    if (!materialRef.current || reducedMotion || baseEmissive === 0) return;

    const time = state.clock.elapsedTime;
    // 使用 event.id 的哈希作为相位偏移，让不同节点呼吸不同步
    const phase = event.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 100;
    // 呼吸幅度：S 级节点更明显（0.15），其他级别较弱（0.08）
    const amplitude = event.milestone_level === 'S' ? 0.15 : 0.08;
    // 周期约 4 秒
    const breath = Math.sin(time * 0.25 + phase * 0.1) * amplitude;
    materialRef.current.emissiveIntensity = Math.max(0, baseEmissive + breath);
  });

  const handlePointerOver = (pointerEvent: ThreeEvent<PointerEvent>) => {
    pointerEvent.stopPropagation();
    onPointerEnter();
  };
  const handlePointerOut = (pointerEvent: ThreeEvent<PointerEvent>) => {
    pointerEvent.stopPropagation();
    onPointerLeave();
  };
  const handleClick = (pointerEvent: ThreeEvent<MouseEvent>) => {
    pointerEvent.stopPropagation();
    // OrbitControls 拖拽结束时也可能落在节点上；移动超过 4px 不算点击。
    if (pointerEvent.delta > 4) return;
    onSelect();
    if (sourceUrl) {
      window.open(sourceUrl, '_blank', 'noopener,noreferrer');
    }
  };
  const showLabel =
    labelsVisible &&
    // 小屏幕不够容纳树冠两侧的产品名；触摸选中后再展示详情标签。
    (hovered ||
      selected ||
      (!isCompactViewport &&
        (distanceLevel !== 'far' ||
          event.milestone_level === 'S' ||
          event.milestone_level === 'A')));

  return (
    <group position={position}>
      <animated.group
        scale={animatedScale}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <mesh
          castShadow={distanceLevel !== 'far'}
          receiveShadow={distanceLevel !== 'far'}
        >
          <NodeGeometry
            shape={event.shape}
            radius={radius}
            segments={effectiveNodeSegments}
          />
          <meshStandardMaterial
            ref={materialRef}
            color={color}
            emissive={color}
            emissiveIntensity={emissiveIntensity[event.milestone_level]}
            roughness={event.milestone_level === 'S' ? 0.24 : 0.38}
            metalness={event.milestone_level === 'S' ? 0.18 : 0.04}
            transparent={style.opacity < 1}
            opacity={style.opacity}
            depthWrite={style.opacity >= 0.72}
          />
          <Edges
            scale={1.085}
            threshold={12}
            color="#FFD700"
            lineWidth={isDarkMode ? 1.25 : 1}
            transparent
            opacity={isDarkMode ? 0.94 : 0.82}
          />
        </mesh>
      </animated.group>

      {showLabel ? (
        <Html
          center
          sprite
          position={[0, 0, radius + 0.9]}
          zIndexRange={[12, 0]}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {hovered || selected ? (
            <EventCardMini event={event} accentColor={color} />
          ) : (
            <div
              data-product-node-label={event.id}
              className="whitespace-nowrap text-[11px] font-medium"
              style={{
                color: event.milestone_level === 'S' ? '#FFD700' : color,
                textShadow: isDarkMode
                  ? '0 0 4px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.7)'
                  : '0 0 3px rgba(255,255,255,0.9), 0 0 6px rgba(255,255,255,0.7)',
              }}
            >
              {event.title}
              {event.version ? ` · ${event.version}` : ''}
            </div>
          )}
        </Html>
      ) : null}
    </group>
  );
}

export default memo(BranchNode);
