'use client';

import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useRef } from 'react';
import { MeshStandardMaterial } from 'three';

import { TRUNK_COLORS, computeNodeColor } from '@/lib/colors';
import type { BranchBudDescriptor } from '@/lib/treeLayout';
import { useUIStore } from '@/store/uiStore';
import { useThemeStore } from '@/store/themeStore';

interface BranchBudProps {
  bud: BranchBudDescriptor;
}

/**
 * 枝干末端聚合节点：当产品叶端因距离被隐藏时，用这个 bud 代替显示。
 * 颜色和发光由最高里程碑等级决定，尺寸由隐藏事件数量决定。
 */
function BranchBud({ bud }: BranchBudProps) {
  const theme = useThemeStore((state) => state.theme);
  const labelsVisible = useUIStore((state) => state.labelsVisible);
  const isDarkMode = theme === 'dark';

  // 根据最高里程碑等级计算颜色
  const color = computeNodeColor(
    bud.trunk,
    bud.trunk, // category 用 trunk 代替
    bud.best_milestone,
    isDarkMode,
  );

  // 尺寸：基础半径 0.4，每 4 个隐藏事件增加 0.1，上限 0.9
  const radius = Math.min(0.9, 0.4 + Math.log2(bud.hidden_count + 1) * 0.15);

  // 发光强度：根据里程碑等级
  const baseEmissive =
    bud.best_milestone === 'S'
      ? 0.6
      : bud.best_milestone === 'A'
        ? 0.4
        : bud.best_milestone === 'B'
          ? 0.2
          : 0.1;

  // 呼吸效果：emissive 强度随时间轻微脉动
  const materialRef = useRef<MeshStandardMaterial>(null);

  useFrame((state) => {
    if (!materialRef.current) return;
    const time = state.clock.elapsedTime;
    // 使用 bud.branch_id 的哈希作为相位偏移
    const phase = bud.branch_id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 100;
    const breath = Math.sin(time * 0.3 + phase * 0.1) * 0.1;
    materialRef.current.emissiveIntensity = Math.max(0, baseEmissive + breath);
  });

  return (
    <group position={bud.position}>
      <mesh>
        <sphereGeometry args={[radius, 16, 12]} />
        <meshStandardMaterial
          ref={materialRef}
          color={color}
          emissive={color}
          emissiveIntensity={baseEmissive}
          roughness={0.4}
          metalness={0.1}
          transparent
          opacity={0.85}
        />
      </mesh>
      {labelsVisible && (
        <Html
          center
          position={[0, radius + 0.8, 0]}
          style={{
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          <div
            className="whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-md backdrop-blur-md"
            style={{
              color: isDarkMode ? '#f3faf6' : '#14532d',
              backgroundColor: isDarkMode
                ? 'rgba(7, 19, 24, 0.88)'
                : 'rgba(247, 249, 245, 0.94)',
              borderColor: TRUNK_COLORS[bud.trunk].base,
              boxShadow: `0 0 8px ${TRUNK_COLORS[bud.trunk].base}40`,
            }}
          >
            {bud.bud_type === 'branches'
              ? `${bud.hidden_count} 个具体分支`
              : `${bud.hidden_count} 个产品`}
          </div>
        </Html>
      )}
    </group>
  );
}

export default memo(BranchBud);
