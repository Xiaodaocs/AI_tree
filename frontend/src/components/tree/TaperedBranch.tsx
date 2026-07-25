'use client';

import { useFrame } from '@react-three/fiber';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import {
  BufferGeometry,
  Color,
  CubicBezierCurve3,
  Float32BufferAttribute,
  FrontSide,
  MeshPhysicalMaterial,
  Uniform,
  Vector3,
} from 'three';

import { useDistanceLOD } from '@/hooks/useDistanceLOD';
import type {
  TreeBranchDescriptor,
  TreePoint,
} from '@/types/tree';

import { useSceneLOD } from './LODManager';

interface TaperedBranchProps {
  branch: TreeBranchDescriptor;
  color: string;
  opacity?: number;
  isDarkMode: boolean;
  radiusScale?: number;
}

const SHARED_BRANCH_TIME = new Uniform(0);
const FLOATING_BRANCH_PROGRAM_KEY = () => 'floating-branch-surface-v1';

export function FloatingBranchGlowClock() {
  useFrame(({ clock }) => {
    SHARED_BRANCH_TIME.value = clock.elapsedTime;
  });
  return null;
}

type PhysicalShader = Parameters<
  MeshPhysicalMaterial['onBeforeCompile']
>[0];

function FloatingBranchMaterial({
  branchId,
  color,
  opacity,
  isDarkMode,
}: {
  branchId: string;
  color: string;
  opacity: number;
  isDarkMode: boolean;
}) {
  const materialRef = useRef<MeshPhysicalMaterial>(null);
  const phase = useMemo(
    () =>
      [...branchId].reduce(
        (total, character) => total + character.charCodeAt(0),
        0,
      ) % 17,
    [branchId],
  );
  const glowColor = useMemo(() => new Color(color), [color]);
  const configureShader = useCallback(
    (shader: PhysicalShader) => {
      shader.uniforms.uBranchTime = SHARED_BRANCH_TIME;
      shader.uniforms.uBranchGlowColor = { value: glowColor };
      shader.uniforms.uBranchGlowStrength = {
        value: isDarkMode ? 1.05 : 0.62,
      };
      shader.uniforms.uBranchPhase = { value: phase / 17 };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec2 vBranchUv;`,
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
vBranchUv = uv;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec2 vBranchUv;
uniform float uBranchTime;
uniform float uBranchPhase;
uniform vec3 uBranchGlowColor;
uniform float uBranchGlowStrength;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
float branchFlow = sin(
  (vBranchUv.x * 1.65 - uBranchTime * 0.16 + uBranchPhase) * 6.28318530718
) * 0.5 + 0.5;
float branchRibbon = pow(
  max(
    0.0,
    sin(
      (vBranchUv.y + vBranchUv.x * 0.22 + uBranchTime * 0.025) *
      6.28318530718
    )
  ),
  7.0
);
float floatingGlow =
  smoothstep(0.7, 0.98, branchFlow) *
  (0.28 + branchRibbon * 0.92);
totalEmissiveRadiance +=
  uBranchGlowColor * floatingGlow * uBranchGlowStrength;`,
        );
    },
    [glowColor, isDarkMode, phase],
  );

  return (
    <meshPhysicalMaterial
      ref={materialRef}
      color={color}
      emissive={color}
      emissiveIntensity={isDarkMode ? 0.11 : 0.045}
      transmission={isDarkMode ? 0.42 : 0.28}
      thickness={2.1}
      ior={1.45}
      clearcoat={0.92}
      clearcoatRoughness={0.16}
      roughness={0.27}
      metalness={0.05}
      attenuationColor={color}
      attenuationDistance={3.6}
      transparent
      opacity={opacity}
      depthWrite={opacity >= 0.52}
      side={FrontSide}
      onBeforeCompile={configureShader}
      customProgramCacheKey={FLOATING_BRANCH_PROGRAM_KEY}
    />
  );
}

function smoothStep(value: number): number {
  const safe = Math.min(1, Math.max(0, value));
  return safe * safe * (3 - 2 * safe);
}

/**
 * Three.js 的 TubeGeometry 半径固定。这里按曲线 Frenet frame 逐圈生成顶点，
 * 让主干、二级枝和三级枝都拥有清楚且真实的粗细递减。
 */
export function createTaperedTubeGeometry(
  points: TreeBranchDescriptor['points'],
  startRadius: number,
  endRadius: number,
  tubularSegments: number,
  radialSegments: number,
): BufferGeometry {
  const [start, controlOne, controlTwo, end] = points.map(
    (point) => new Vector3(...point),
  );
  const curve = new CubicBezierCurve3(
    start,
    controlOne,
    controlTwo,
    end,
  );
  const segments = Math.max(4, Math.round(tubularSegments));
  const radial = Math.max(5, Math.round(radialSegments));
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = new Vector3();
  const normal = new Vector3();

  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    curve.getPointAt(t, point);
    const taper = smoothStep(t);
    // 分叉根部略微膨大，随后自然收细。
    const rootFlare = 1 + Math.max(0, 1 - t * 8) * 0.08;
    const radius =
      (startRadius + (endRadius - startRadius) * taper) * rootFlare;

    for (let side = 0; side <= radial; side += 1) {
      const angle = (side / radial) * Math.PI * 2;
      normal
        .copy(frames.normals[index])
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(frames.binormals[index], Math.sin(angle))
        .normalize();
      positions.push(
        point.x + normal.x * radius,
        point.y + normal.y * radius,
        point.z + normal.z * radius,
      );
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(t, side / radial);
    }
  }

  for (let index = 0; index < segments; index += 1) {
    for (let side = 0; side < radial; side += 1) {
      const row = radial + 1;
      const a = row * index + side;
      const b = row * (index + 1) + side;
      const c = row * (index + 1) + side + 1;
      const d = row * index + side + 1;
      // 当前圆环顶点按 +cos(N)+sin(B) 排列，需使用此外绕序。
      indices.push(a, d, b, b, d, c);
    }
  }

  // 封住外露的枝端，避免较粗的二、三级枝看起来像空心管。
  const endCenterIndex = positions.length / 3;
  curve.getPointAt(1, point);
  curve.getTangentAt(1, normal).normalize();
  positions.push(point.x, point.y, point.z);
  normals.push(normal.x, normal.y, normal.z);
  uvs.push(1, 0.5);
  const endRingOffset = segments * (radial + 1);
  for (let side = 0; side < radial; side += 1) {
    indices.push(
      endCenterIndex,
      endRingOffset + side,
      endRingOffset + side + 1,
    );
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export default function TaperedBranch({
  branch,
  color,
  opacity = 1,
  isDarkMode,
  radiusScale = 1,
}: TaperedBranchProps) {
  const { tubeSegments, tubeRadialSegments, level } = useSceneLOD();
  const distancePosition = useMemo<TreePoint>(() => {
    const start = branch.points[0];
    const end = branch.points[branch.points.length - 1];
    return [
      (start[0] + end[0]) / 2,
      (start[1] + end[1]) / 2,
      (start[2] + end[2]) / 2,
    ];
  }, [branch.points]);
  const distanceLevel = useDistanceLOD(distancePosition);
  const distanceScale =
    distanceLevel === 'near'
      ? 1
      : distanceLevel === 'middle'
        ? 0.64
        : 0.34;
  const segmentScale =
    branch.depth <= 1 ? 0.82 : branch.depth === 2 ? 0.55 : 0.38;
  const radialScale =
    branch.depth <= 1 ? 1 : branch.depth === 2 ? 0.72 : 0.55;
  const geometry = useMemo(
    () =>
      createTaperedTubeGeometry(
        branch.points,
        branch.start_radius * radiusScale,
        branch.end_radius * radiusScale,
        Math.max(
          branch.depth <= 1 ? 14 : branch.depth === 2 ? 10 : 6,
          Math.round(
            tubeSegments * segmentScale * distanceScale,
          ),
        ),
        Math.max(
          5,
          Math.round(
            tubeRadialSegments * radialScale * distanceScale,
          ),
        ),
      ),
    [
      branch.depth,
      branch.end_radius,
      branch.points,
      branch.start_radius,
      distanceScale,
      radialScale,
      radiusScale,
      segmentScale,
      tubeRadialSegments,
      tubeSegments,
    ],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh
      geometry={geometry}
      castShadow={
        branch.depth <= 2 &&
        level !== 'low' &&
        distanceLevel !== 'far'
      }
      receiveShadow={
        branch.depth <= 2 && distanceLevel !== 'far'
      }
      renderOrder={branch.depth <= 1 ? 3 : 2}
    >
      <FloatingBranchMaterial
        branchId={branch.id}
        color={color}
        opacity={opacity}
        isDarkMode={isDarkMode}
      />
    </mesh>
  );
}
