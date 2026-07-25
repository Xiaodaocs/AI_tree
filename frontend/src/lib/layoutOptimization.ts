import type { TreeBranchDescriptor, TreeLayout, TreePoint } from '@/types/tree';

/**
 * 布局优化配置
 */
export interface LayoutOptimizationConfig {
  /** 一级主干最大长度 */
  maxPrimaryLength: number;
  /** 二级枝干最大长度 */
  maxSecondaryLength: number;
  /** 三级枝干最大长度 */
  maxTertiaryLength: number;
  /** 最小枝干间距（3D距离） */
  minBranchDistance: number;
  /** 重叠检测迭代次数 */
  maxIterations: number;
  /** 每次调整的旋转角度（弧度） */
  rotationStep: number;
  /** 每次调整的平移距离 */
  translationStep: number;
}

export const DEFAULT_OPTIMIZATION_CONFIG: LayoutOptimizationConfig = {
  maxPrimaryLength: 30,
  maxSecondaryLength: 18,
  maxTertiaryLength: 12,
  minBranchDistance: 3.5,
  maxIterations: 50,
  rotationStep: 0.1,
  translationStep: 0.5,
};

/**
 * 计算枝干长度
 */
function calculateBranchLength(branch: TreeBranchDescriptor): number {
  const start = branch.points[0];
  const end = branch.points[branch.points.length - 1];
  return Math.sqrt(
    (end[0] - start[0]) ** 2 +
    (end[1] - start[1]) ** 2 +
    (end[2] - start[2]) ** 2
  );
}

/**
 * 获取枝干末端点
 */
function getBranchEndPoint(branch: TreeBranchDescriptor): TreePoint {
  return branch.points[branch.points.length - 1];
}

/**
 * 检测两个枝干是否重叠
 */
function areBranchesOverlapping(
  branch1: TreeBranchDescriptor,
  branch2: TreeBranchDescriptor,
  minDistance: number
): boolean {
  const end1 = getBranchEndPoint(branch1);
  const end2 = getBranchEndPoint(branch2);
  const distance = Math.sqrt(
    (end1[0] - end2[0]) ** 2 +
    (end1[1] - end2[1]) ** 2 +
    (end1[2] - end2[2]) ** 2
  );
  return distance < minDistance;
}

/**
 * 缩放枝干长度
 */
function scaleBranchLength(
  branch: TreeBranchDescriptor,
  maxLength: number
): TreeBranchDescriptor {
  const currentLength = calculateBranchLength(branch);
  if (currentLength <= maxLength) return branch;

  const scale = maxLength / currentLength;
  const start = branch.points[0];
  const end = branch.points[branch.points.length - 1];

  const newEnd: TreePoint = [
    start[0] + (end[0] - start[0]) * scale,
    start[1] + (end[1] - start[1]) * scale,
    start[2] + (end[2] - start[2]) * scale,
  ];

  // 更新所有控制点
  const newPoints = branch.points.map((point, index) => {
    if (index === 0) return start;
    if (index === branch.points.length - 1) return newEnd;
    return [
      start[0] + (point[0] - start[0]) * scale,
      start[1] + (point[1] - start[1]) * scale,
      start[2] + (point[2] - start[2]) * scale,
    ] as TreePoint;
  });

  return {
    ...branch,
    points: newPoints,
  };
}

/**
 * 旋转枝干（绕起点旋转）
 */
function rotateBranch(
  branch: TreeBranchDescriptor,
  angle: number,
  axis: 'x' | 'y' | 'z'
): TreeBranchDescriptor {
  const start = branch.points[0];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  const newPoints = branch.points.map((point) => {
    const dx = point[0] - start[0];
    const dy = point[1] - start[1];
    const dz = point[2] - start[2];

    let newX = dx;
    let newY = dy;
    let newZ = dz;

    if (axis === 'z') {
      newX = dx * cos - dy * sin;
      newY = dx * sin + dy * cos;
    } else if (axis === 'y') {
      newX = dx * cos + dz * sin;
      newZ = -dx * sin + dz * cos;
    } else if (axis === 'x') {
      newY = dy * cos - dz * sin;
      newZ = dy * sin + dz * cos;
    }

    return [start[0] + newX, start[1] + newY, start[2] + newZ] as TreePoint;
  });

  return {
    ...branch,
    points: newPoints,
  };
}

/**
 * 限制枝干最大长度
 */
function constrainBranchLengths(
  branches: TreeBranchDescriptor[],
  config: LayoutOptimizationConfig
): TreeBranchDescriptor[] {
  return branches.map((branch) => {
    let maxLength = config.maxTertiaryLength;
    if (branch.depth === 1) maxLength = config.maxPrimaryLength;
    else if (branch.depth === 2) maxLength = config.maxSecondaryLength;

    return scaleBranchLength(branch, maxLength);
  });
}

/**
 * 解决枝干重叠问题
 */
function resolveOverlaps(
  branches: TreeBranchDescriptor[],
  config: LayoutOptimizationConfig
): TreeBranchDescriptor[] {
  const result = [...branches];
  let iterations = 0;

  while (iterations < config.maxIterations) {
    let hasOverlap = false;

    for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        const branch1 = result[i];
        const branch2 = result[j];

        // 只检查同级别的枝干
        if (branch1.depth !== branch2.depth) continue;
        // 不检查 root 和 modality
        if (branch1.kind === 'root' || branch1.kind === 'modality') continue;

        if (areBranchesOverlapping(branch1, branch2, config.minBranchDistance)) {
          hasOverlap = true;

          // 旋转枝干2
          const rotated = rotateBranch(branch2, config.rotationStep, 'z');
          result[j] = rotated;
        }
      }
    }

    if (!hasOverlap) break;
    iterations++;
  }

  return result;
}

/**
 * 优化树布局
 */
export function optimizeTreeLayout(
  layout: TreeLayout,
  config: LayoutOptimizationConfig = DEFAULT_OPTIMIZATION_CONFIG
): TreeLayout {
  let optimizedBranches = [...layout.branches];

  // 1. 限制枝干最大长度
  optimizedBranches = constrainBranchLengths(optimizedBranches, config);

  // 2. 解决重叠问题
  optimizedBranches = resolveOverlaps(optimizedBranches, config);

  return {
    ...layout,
    branches: optimizedBranches,
  };
}
