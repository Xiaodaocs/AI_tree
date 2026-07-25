'use client';

import { useMemo } from 'react';
import { Color } from 'three';

import {
  computeTrunkDisplayColor,
  TRUNK_COLORS,
} from '@/lib/colors';
import {
  computeBranchBuds,
  type BranchBudDescriptor,
} from '@/lib/treeLayout';
import { useUIStore } from '@/store/uiStore';
import type { Event } from '@/types/event';
import type { TreeDetailLevel, TreeLayout } from '@/types/tree';

import BranchBud from './BranchBud';
import BranchLabel from './BranchLabel';
import TaperedBranch, {
  FloatingBranchGlowClock,
} from './TaperedBranch';
import TreeTrunk from './TreeTrunk';

interface TreeSkeletonProps {
  layout: TreeLayout;
  nodes: readonly Event[];
  visibleProductIds: ReadonlySet<string>;
  candidateEventIds: ReadonlySet<string>;
  detailLevel: TreeDetailLevel;
  isDarkMode: boolean;
  isDynamicTree?: boolean;
}

function branchColor(
  trunk: keyof typeof TRUNK_COLORS,
  depth: number,
  isDarkMode: boolean,
): string {
  const color = new Color(computeTrunkDisplayColor(trunk, isDarkMode));
  if (depth === 2) color.offsetHSL(0, -0.06, isDarkMode ? -0.07 : -0.12);
  if (depth >= 3) color.offsetHSL(0, -0.12, isDarkMode ? -0.12 : -0.18);
  return `#${color.getHexString()}`;
}

export default function TreeSkeleton({
  layout,
  nodes,
  visibleProductIds,
  candidateEventIds,
  detailLevel,
  isDarkMode,
  isDynamicTree = false,
}: TreeSkeletonProps) {
  const labelsVisible = useUIStore((state) => state.labelsVisible);
  const branchById = useMemo(
    () => new Map(layout.branches.map((branch) => [branch.id, branch])),
    [layout.branches],
  );
  const eventsById = useMemo(
    () => new Map(nodes.map((event) => [event.id, event])),
    [nodes],
  );
  const visibleAncestors = useMemo(() => {
    const result = new Set<string>(['root']);
    layout.placements.forEach((placement) => {
      if (!visibleProductIds.has(placement.event_id)) return;
      let branchId: string | undefined = placement.branch_id;
      while (branchId) {
        result.add(branchId);
        branchId = branchById.get(branchId)?.parent_id;
      }
    });
    return result;
  }, [branchById, layout.placements, visibleProductIds]);

  const buds = useMemo<BranchBudDescriptor[]>(
    () =>
      isDynamicTree
        ? []
        : computeBranchBuds({
            layout,
            candidateEventIds,
            visibleProductIds,
            detailLevel,
            eventsById,
          }),
    [candidateEventIds, detailLevel, eventsById, isDynamicTree, layout, visibleProductIds],
  );
  const budBranchIds = useMemo(
    () => new Set(buds.map((bud) => bud.branch_id)),
    [buds],
  );

  const structuralBranches = layout.branches.filter(
    (branch) => branch.kind !== 'twig',
  );
  const twigs = layout.branches.filter(
    (branch) =>
      branch.kind === 'twig' &&
      branch.descendant_event_ids.some((id) => visibleProductIds.has(id)),
  );

  return (
    <group>
      <FloatingBranchGlowClock />
      <group>
        {structuralBranches.map((branch) => {
          const isRoot = branch.kind === 'root';
          const isModality = branch.kind === 'modality';
          const isConcept = branch.kind === 'concept';
          const hasCandidate =
            isRoot ||
            isModality ||
            branch.descendant_event_ids.some((id) =>
              candidateEventIds.has(id),
            );
          const isVisibleAncestor = visibleAncestors.has(branch.id);
          const hasBud = budBranchIds.has(branch.id);

          // overview 下概念分支完全隐藏；branch/detail 下有候选事件或 bud 时渲染
          if (
            isConcept &&
            !isVisibleAncestor &&
            !hasBud
          ) {
            return null;
          }
          if (branch.kind === 'group' && !hasCandidate) return null;

          const color = branch.visual_color ?? (isRoot
            ? isDarkMode
              ? '#36A468'
              : '#467A5B'
            : branch.trunk
              ? branchColor(branch.trunk, branch.depth, isDarkMode)
              : '#4CC97A');
          const opacity = isRoot
            ? isDarkMode
              ? 0.86
              : 0.74
            : isModality
              ? isDarkMode
                ? 0.82
                : 0.72
              : isVisibleAncestor
                ? isDarkMode
                  ? 0.8
                  : 0.78
                : detailLevel === 'overview'
                  ? 0.16
                  : 0.26;

          return (
            <group key={branch.id}>
              {isRoot || isModality ? (
                <TreeTrunk
                  branch={branch}
                  color={color}
                  opacity={opacity}
                  isDarkMode={isDarkMode}
                />
              ) : (
                <TaperedBranch
                  branch={branch}
                  color={color}
                  opacity={opacity}
                  isDarkMode={isDarkMode}
                />
              )}
              {labelsVisible &&
              branch.label &&
              (isRoot ||
                isModality ||
                ((isVisibleAncestor || hasBud) &&
                  (branch.kind === 'group' ||
                    branch.kind === 'concept'))) ? (
                <BranchLabel
                  text={branch.label}
                  position={branch.label_position}
                  color={color}
                  level={
                    isRoot || isModality
                      ? 'modality'
                      : branch.kind === 'group'
                        ? 'group'
                        : 'concept'
                  }
                  isDarkMode={isDarkMode}
                />
              ) : null}
            </group>
          );
        })}
      </group>

      {twigs.map((branch) => {
        const color = branch.trunk
          ? branchColor(branch.trunk, branch.depth, isDarkMode)
          : '#4CC97A';
        return (
          <TaperedBranch
            key={branch.id}
            branch={branch}
            color={color}
            opacity={isDarkMode ? 0.74 : 0.7}
            isDarkMode={isDarkMode}
          />
        );
      })}

      {buds.map((bud) => (
        <BranchBud key={bud.branch_id} bud={bud} />
      ))}
    </group>
  );
}
