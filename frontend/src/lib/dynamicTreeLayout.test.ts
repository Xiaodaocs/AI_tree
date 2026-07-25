import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseProjectFile } from './projectFile';
import {
  buildDynamicTreeLayout,
  dynamicProductPlacementMap,
  selectVisibleDynamicProducts,
} from './dynamicTreeLayout';

const importFixture = readFileSync(
  resolve(process.cwd(), '..', 'ai-tree-3d(1).aitree.json'),
  'utf8',
);
const imported = parseProjectFile(importFixture);

describe('dynamic imported tree layout', () => {
  it('保留导入文件的三条一级主干和 187 个节点', () => {
    expect(imported.trunks?.map((trunk) => trunk.name)).toEqual([
      'AI大模型',
      'Agent',
      '智能硬件',
    ]);
    expect(imported.nodes).toHaveLength(187);

    const layout = buildDynamicTreeLayout(imported.nodes, imported.trunks ?? []);
    const trunks = layout.branches.filter((branch) => branch.kind === 'modality');
    expect(trunks).toHaveLength(3);
    expect(trunks.map((branch) => branch.label)).toEqual([
      'AI大模型',
      'Agent',
      '智能硬件',
    ]);
  });

  it('每个导入节点都有且只有一条从所属分类伸出的 twig，末端就是节点位置', () => {
    const layout = buildDynamicTreeLayout(imported.nodes, imported.trunks ?? []);
    const placementById = dynamicProductPlacementMap(layout);
    const branchById = new Map(layout.branches.map((branch) => [branch.id, branch]));

    expect(placementById.size).toBe(imported.nodes.length);
    imported.nodes.forEach((event) => {
      const placement = placementById.get(event.id);
      const twig = placement ? branchById.get(placement.branch_id) : undefined;
      expect(placement, event.id).toBeDefined();
      expect(twig?.kind, event.id).toBe('twig');
      expect(twig?.parent_id?.startsWith('group:'), event.id).toBe(true);
      expect(twig?.descendant_event_ids, event.id).toEqual([event.id]);
      expect(twig?.points.at(-1), event.id).toEqual(placement?.position);
      expect(twig?.points.at(-1)?.[2], event.id).toBeGreaterThan(
        twig?.points[0][2] ?? Number.POSITIVE_INFINITY,
      );
    });
  });

  it('输入顺序变化不会改变任何节点的位置，并且 8 节点视图覆盖三条导入主干', () => {
    const forward = buildDynamicTreeLayout(imported.nodes, imported.trunks ?? []);
    const reversed = buildDynamicTreeLayout(
      [...imported.nodes].reverse(),
      imported.trunks ?? [],
    );
    const forwardPlacements = dynamicProductPlacementMap(forward);
    const reversedPlacements = dynamicProductPlacementMap(reversed);
    forwardPlacements.forEach((placement, eventId) => {
      expect(reversedPlacements.get(eventId)?.position).toEqual(placement.position);
    });

    const selected = selectVisibleDynamicProducts({
      events: imported.nodes,
      layout: forward,
      detailLevel: 'overview',
      focus: forward.center,
      maxNodes: 8,
    });
    const trunkIds = new Set(
      selected.map((event) => forwardPlacements.get(event.id)?.trunk_id),
    );
    expect(selected).toHaveLength(8);
    expect(trunkIds).toEqual(new Set(['trunk-0', 'trunk-1', 'trunk-2']));
  });
});
