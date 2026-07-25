'use client';

import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CatmullRomCurve3,
  Mesh,
  Quaternion,
  Vector3,
} from 'three';

import { RELATION_COLORS } from '@/lib/colors';
import { useUIStore } from '@/store/uiStore';
import type { Event } from '@/types/event';
import type { Connection, RelationType } from '@/types/tree';

import { useSceneLOD } from './LODManager';

interface CrossLinksProps {
  connections: Connection[];
  nodes: Event[];
}

interface ConnectionPathProps {
  connection: Connection;
  source: Event;
  target: Event;
  highlighted: boolean;
  dimmed: boolean;
}

const Y_AXIS = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);

function stablePhase(value: string): number {
  let hash = 17;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return ((Math.abs(hash) % 1000) / 1000) * Math.PI * 2;
}

function buildCurve(
  connection: Connection,
  source: Vector3,
  target: Vector3,
): CatmullRomCurve3 {
  const relation = connection.relation_type;
  const direction = target.clone().sub(source);
  const distance = Math.max(direction.length(), 0.001);
  const normal = direction.clone().cross(Z_AXIS).normalize();
  if (normal.lengthSq() < 0.01) normal.set(0, 1, 0);
  const phase = stablePhase(connection.id);
  // 竞争关系用高频波形；其余关系主要依靠线型、箭头和双线区分。
  const sampleCount = relation === 'competition' ? 17 : 7;
  const points = Array.from({ length: sampleCount }, (_, index) => {
    const t = index / (sampleCount - 1);
    const point = source.clone().lerp(target, t);
    const arch = Math.sin(t * Math.PI) * Math.min(5.4, 1.4 + distance * 0.065);
    point.z += arch;

    if (relation === 'competition') {
      const wave =
        Math.sin(t * Math.PI * 7 + phase) *
        Math.sin(t * Math.PI) *
        Math.min(1.05, distance * 0.026);
      point.addScaledVector(normal, wave);
    } else if (relation === 'co_evolution') {
      point.addScaledVector(
        normal,
        Math.sin(t * Math.PI * 2 + phase) * 0.32,
      );
    } else if (relation === 'demand_driven') {
      point.addScaledVector(normal, Math.sin(t * Math.PI) * 0.45);
    }
    return point;
  });

  return new CatmullRomCurve3(points, false, 'centripetal', 0.35);
}

function lineDashProps(relationType: RelationType) {
  switch (relationType) {
    case 'demand_driven':
      return { dashed: true, dashSize: 0.72, gapSize: 0.38 };
    case 'derivation':
      return { dashed: true, dashSize: 0.085, gapSize: 0.24 };
    default:
      return { dashed: false, dashSize: 0, gapSize: 0 };
  }
}

function offsetPoints(
  points: Vector3[],
  source: Vector3,
  target: Vector3,
  amount: number,
): Vector3[] {
  const normal = target.clone().sub(source).cross(Z_AXIS).normalize();
  if (normal.lengthSq() < 0.01) normal.set(0, 1, 0);
  return points.map((point) => point.clone().addScaledVector(normal, amount));
}

function ConnectionPath({
  connection,
  source,
  target,
  highlighted,
  dimmed,
}: ConnectionPathProps) {
  const markerRef = useRef<Mesh>(null);
  const { connectionSamples, level } = useSceneLOD();
  const style = RELATION_COLORS[connection.relation_type];
  const sourcePosition = useMemo(
    () => new Vector3(...source.position),
    [source.position],
  );
  const targetPosition = useMemo(
    () => new Vector3(...target.position),
    [target.position],
  );
  const curve = useMemo(
    () => buildCurve(connection, sourcePosition, targetPosition),
    [connection, sourcePosition, targetPosition],
  );
  const sampledPoints = useMemo(
    () => curve.getPoints(connectionSamples),
    [connectionSamples, curve],
  );
  const parallelPoints = useMemo(
    () =>
      connection.relation_type === 'co_evolution'
        ? offsetPoints(
            sampledPoints,
            sourcePosition,
            targetPosition,
            -0.32,
          )
        : null,
    [
      connection.relation_type,
      sampledPoints,
      sourcePosition,
      targetPosition,
    ],
  );
  const arrow = useMemo(() => {
    const tangent = curve.getTangent(0.985).normalize();
    return {
      position: curve.getPoint(0.965),
      quaternion: new Quaternion().setFromUnitVectors(Y_AXIS, tangent),
    };
  }, [curve]);
  const dashProps = lineDashProps(connection.relation_type);
  const strength = Math.min(1, Math.max(0.15, connection.strength));
  const color = connection.color ?? style.color;
  const opacity = dimmed ? 0.055 : highlighted ? 0.95 : 0.2 + strength * 0.32;
  const lineWidth =
    (highlighted ? 2.35 : 0.7 + strength * 0.9) *
    (level === 'low' ? 0.72 : 1);
  const phase = stablePhase(connection.id) / (Math.PI * 2);

  useFrame(({ clock }) => {
    if (!markerRef.current || level === 'low') return;
    const progress =
      (clock.elapsedTime * (0.07 + strength * 0.055) + phase) % 1;
    curve.getPoint(progress, markerRef.current.position);
  });

  return (
    <group>
      <Line
        points={sampledPoints}
        color={color}
        lineWidth={lineWidth}
        dashed={dashProps.dashed}
        dashSize={dashProps.dashSize}
        gapSize={dashProps.gapSize}
        transparent
        opacity={opacity}
        depthWrite={false}
      />

      {parallelPoints ? (
        <Line
          points={parallelPoints}
          color={color}
          lineWidth={Math.max(0.6, lineWidth * 0.7)}
          transparent
          opacity={opacity * 0.72}
          depthWrite={false}
        />
      ) : null}

      {style.hasArrow || connection.has_arrow ? (
        <mesh
          position={arrow.position}
          quaternion={arrow.quaternion}
          scale={0.52 + strength * 0.38}
        >
          <coneGeometry args={[0.28, 0.76, 8]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={opacity}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ) : null}

      <mesh ref={markerRef} visible={level !== 'low'}>
        <sphereGeometry args={[highlighted ? 0.18 : 0.11, 8, 6]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={dimmed ? 0 : 0.82}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function CrossLinks({
  connections,
  nodes,
}: CrossLinksProps) {
  const hoveredEventId = useUIStore((state) => state.hoveredEventId);
  const selectedEventId = useUIStore((state) => state.selectedEventId);
  // 与详情卡保持一致：临时悬停应覆盖固定选择，移开后再恢复选择态。
  const activeEventId = hoveredEventId ?? selectedEventId;
  const nodeMap = useMemo(
    () => new Map(nodes.map((event) => [event.id, event])),
    [nodes],
  );

  // 关联线只在用户聚焦产品时出现，避免远距离连线破坏树枝轮廓。
  if (!activeEventId) return null;

  return (
    <group renderOrder={1}>
      {connections.map((connection) => {
        const source = nodeMap.get(connection.source_id);
        const target = nodeMap.get(connection.target_id);
        if (!source || !target) return null;

        const highlighted =
          activeEventId === source.id || activeEventId === target.id;
        if (!highlighted) return null;

        return (
          <ConnectionPath
            key={connection.id}
            connection={connection}
            source={source}
            target={target}
            highlighted
            dimmed={false}
          />
        );
      })}
    </group>
  );
}
