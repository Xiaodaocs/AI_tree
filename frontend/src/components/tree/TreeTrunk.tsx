'use client';

import type { TreeBranchDescriptor } from '@/types/tree';

import TaperedBranch from './TaperedBranch';

interface TreeTrunkProps {
  branch: TreeBranchDescriptor;
  color: string;
  opacity: number;
  isDarkMode: boolean;
}

/**
 * 中央主干与四根一级主干只保留一个外壳网格。
 */
export default function TreeTrunk({
  branch,
  color,
  opacity,
  isDarkMode,
}: TreeTrunkProps) {
  return (
    <TaperedBranch
      branch={branch}
      color={color}
      opacity={opacity}
      isDarkMode={isDarkMode}
    />
  );
}
