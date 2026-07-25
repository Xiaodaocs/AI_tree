import { describe, expect, it } from 'vitest';

import { DEMO_EVENTS } from './mockData';
import {
  PRODUCT_LIMITS,
  buildTreeLayout,
  computeBranchBuds,
  detailLevelForDistance,
  productPlacementMap,
  selectVisibleProducts,
  stableHash32,
  stableUnit,
} from './treeLayout';

describe('vertical deterministic tree layout', () => {
  it('哈希稳定且单位值始终位于 [0, 1)', () => {
    expect(stableHash32('same')).toBe(stableHash32('same'));
    expect(stableHash32('same')).not.toBe(stableHash32('different'));
    ['a', '文本', 'concept:video'].forEach((seed) => {
      expect(stableUnit(seed)).toBeGreaterThanOrEqual(0);
      expect(stableUnit(seed)).toBeLessThan(1);
    });
  });

  it('建立竖直五级粗细层次，所有树枝都向上生长', () => {
    const layout = buildTreeLayout(DEMO_EVENTS);
    const root = layout.branches.find((branch) => branch.kind === 'root');
    const primary = layout.branches.find(
      (branch) => branch.kind === 'modality',
    );
    const group = layout.branches.find((branch) => branch.kind === 'group');
    const concept = layout.branches.find(
      (branch) => branch.kind === 'concept',
    );
    const twig = layout.branches.find((branch) => branch.kind === 'twig');

    expect(root).toBeDefined();
    expect(primary).toBeDefined();
    expect(group).toBeDefined();
    expect(concept).toBeDefined();
    expect(twig).toBeDefined();
    expect(root!.start_radius).toBeGreaterThan(primary!.start_radius);
    expect(primary!.start_radius).toBeGreaterThan(group!.start_radius);
    expect(group!.start_radius).toBeGreaterThan(concept!.start_radius);
    expect(concept!.start_radius).toBeGreaterThan(twig!.start_radius);
    layout.branches.forEach((branch) => {
      const start = branch.points[0];
      const end = branch.points[branch.points.length - 1];
      expect(end[2]).toBeGreaterThan(start[2]);
      branch.points.flat().forEach((coordinate) =>
        expect(Number.isFinite(coordinate)).toBe(true),
      );
    });
  });

  it('四条一级主干在俯视图呈正方形四角分布，分支朝各自象限生长', () => {
    const layout = buildTreeLayout(DEMO_EVENTS);
    const modalityBranches = layout.branches.filter(
      (branch) => branch.kind === 'modality',
    );
    expect(modalityBranches).toHaveLength(4);

    const tips = modalityBranches.map((branch) => ({
      trunk: branch.trunk,
      end: branch.points[branch.points.length - 1],
    }));

    // 四个末端分别占据俯视平面的四个象限。
    const quadrants = new Set(
      tips.map(({ end }) => `${Math.sign(end[0])},${Math.sign(end[1])}`),
    );
    expect(quadrants).toEqual(new Set(['-1,-1', '-1,1', '1,1', '1,-1']));

    // |x| = |y| 且四末端到树心的俯视径向距离相等：标准正方形。
    tips.forEach(({ end }) => {
      expect(Math.abs(end[0])).toBeCloseTo(Math.abs(end[1]), 5);
    });
    const radialDistances = tips.map(({ end }) => Math.hypot(end[0], end[1]));
    radialDistances.forEach((distance) => {
      expect(distance).toBeCloseTo(radialDistances[0], 5);
      expect(distance).toBeGreaterThan(20);
    });

    // 每条二、三级枝都沿所属主干的径向向外生长（与径向点积恒正），
    // 不会折回树心或其他主干的扇区。
    const tipByTrunk = new Map(tips.map(({ trunk, end }) => [trunk, end]));
    layout.branches
      .filter(
        (branch) => branch.kind === 'group' || branch.kind === 'concept',
      )
      .forEach((branch) => {
        const tip = tipByTrunk.get(branch.trunk)!;
        const tipLength = Math.hypot(tip[0], tip[1]);
        const dirX = tip[0] / tipLength;
        const dirY = tip[1] / tipLength;
        const start = branch.points[0];
        const end = branch.points[branch.points.length - 1];
        const outward =
          (end[0] - start[0]) * dirX + (end[1] - start[1]) * dirY;
        expect(outward, `${branch.id} grows inward`).toBeGreaterThan(0);
      });
  });

  it('输入顺序变化不会改变任何产品的固定坐标', () => {
    const forward = productPlacementMap(buildTreeLayout(DEMO_EVENTS));
    const reversed = productPlacementMap(
      buildTreeLayout([...DEMO_EVENTS].reverse()),
    );

    expect(reversed.size).toBe(forward.size);
    forward.forEach((placement, id) => {
      expect(reversed.get(id)?.position).toEqual(placement.position);
      expect(reversed.get(id)?.branch_id).toBe(placement.branch_id);
    });
  });

  it('二、三级分支标签使用自适应角度且投影预留区不重叠', () => {
    const layout = buildTreeLayout(DEMO_EVENTS);
    const labeledBranches = layout.branches.filter(
      (branch) =>
        branch.kind === 'group' || branch.kind === 'concept',
    );
    // 与布局保持一致的 Y 近距门限：前后主干（ΔY ≫ 7）的标签在透视下
    // 已被深度拉开，不参与 X/Z 判冲。
    const LABEL_Y_GATE = 7;

    for (let leftIndex = 0; leftIndex < labeledBranches.length; leftIndex += 1) {
      const left = labeledBranches[leftIndex];
      const leftWidth = left.kind === 'group' ? 8.9 : 7.8;
      const leftHeight = left.kind === 'group' ? 2.55 : 2.15;
      for (
        let rightIndex = leftIndex + 1;
        rightIndex < labeledBranches.length;
        rightIndex += 1
      ) {
        const right = labeledBranches[rightIndex];
        const rightWidth = right.kind === 'group' ? 8.9 : 7.8;
        const rightHeight = right.kind === 'group' ? 2.55 : 2.15;
        const yClose =
          Math.abs(left.label_position[1] - right.label_position[1]) <
          LABEL_Y_GATE;
        const separated =
          !yClose ||
          Math.abs(left.label_position[0] - right.label_position[0]) >
            (leftWidth + rightWidth) / 2 + 0.72 ||
          Math.abs(left.label_position[2] - right.label_position[2]) >
            (leftHeight + rightHeight) / 2 + 0.52;
        expect(
          separated,
          `${left.id} overlaps ${right.id}`,
        ).toBe(true);
      }
    }
  });

  it('产品叶端在 3D 空间保持可辨间距', () => {
    const placements = buildTreeLayout(DEMO_EVENTS).placements;
    for (let leftIndex = 0; leftIndex < placements.length; leftIndex += 1) {
      for (
        let rightIndex = leftIndex + 1;
        rightIndex < placements.length;
        rightIndex += 1
      ) {
        const left = placements[leftIndex].position;
        const right = placements[rightIndex].position;
        const distanceSquared =
          (left[0] - right[0]) ** 2 +
          (left[1] - right[1]) ** 2 +
          (left[2] - right[2]) ** 2;
        expect(distanceSquared).toBeGreaterThanOrEqual(31);
      }
    }
  });

  it('三档严格渲染 8/18/32 个产品，远景覆盖四模态并固定选中项', () => {
    const layout = buildTreeLayout(DEMO_EVENTS);
    const focus = layout.center;
    const overview = selectVisibleProducts({
      events: DEMO_EVENTS,
      layout,
      detailLevel: 'overview',
      focus,
      maxNodes: 8,
    });
    const branch = selectVisibleProducts({
      events: DEMO_EVENTS,
      layout,
      detailLevel: 'branch',
      focus,
      maxNodes: 18,
    });
    const selectedId = DEMO_EVENTS.at(-1)!.id;
    const detail = selectVisibleProducts({
      events: DEMO_EVENTS,
      layout,
      detailLevel: 'detail',
      focus,
      selectedEventId: selectedId,
      maxNodes: 32,
    });

    expect(overview).toHaveLength(PRODUCT_LIMITS.overview);
    expect(branch).toHaveLength(PRODUCT_LIMITS.branch);
    expect(detail).toHaveLength(PRODUCT_LIMITS.detail);
    expect(new Set(overview.map((event) => event.trunk))).toEqual(
      new Set(['text', 'image', 'video', 'other']),
    );
    expect(detail.some((event) => event.id === selectedId)).toBe(true);
    expect(new Set(detail.map((event) => event.id)).size).toBe(detail.length);
  });

  it('缩放阈值具有迟滞，不会在边界来回闪烁', () => {
    expect(detailLevelForDistance(100)).toBe('overview');
    expect(detailLevelForDistance(70)).toBe('branch');
    expect(detailLevelForDistance(40)).toBe('detail');
    expect(detailLevelForDistance(82, 'overview')).toBe('overview');
    expect(detailLevelForDistance(81.9, 'overview')).toBe('branch');
    expect(detailLevelForDistance(92, 'branch')).toBe('branch');
    expect(detailLevelForDistance(92.1, 'branch')).toBe('overview');
    expect(detailLevelForDistance(46, 'branch')).toBe('branch');
    expect(detailLevelForDistance(45.9, 'branch')).toBe('detail');
    expect(detailLevelForDistance(56, 'detail')).toBe('detail');
    expect(detailLevelForDistance(56.1, 'detail')).toBe('branch');
  });
});

describe('branch bud LOD 降级', () => {
  const layout = buildTreeLayout(DEMO_EVENTS);
  const eventsById = new Map(DEMO_EVENTS.map((event) => [event.id, event]));
  const candidateEventIds = new Set(DEMO_EVENTS.map((event) => event.id));
  const focus = layout.center;

  it('overview 下为没有可见产品的 group 生成 products 类型 bud', () => {
    const overviewProducts = selectVisibleProducts({
      events: DEMO_EVENTS,
      layout,
      detailLevel: 'overview',
      focus,
      maxNodes: 8, // 限制为 8 个产品，确保有隐藏产品
    });
    const visibleProductIds = new Set(overviewProducts.map((e) => e.id));

    const buds = computeBranchBuds({
      layout,
      candidateEventIds,
      visibleProductIds,
      detailLevel: 'overview',
      eventsById,
    });

    // overview 只产生 group 级别的 bud，类型为 products
    expect(buds.length).toBeGreaterThan(0);
    expect(buds.every((bud) => bud.branch_kind === 'group')).toBe(true);
    expect(buds.every((bud) => bud.bud_type === 'products')).toBe(true);

    // 每个 bud 至少有 1 个隐藏产品
    buds.forEach((bud) => {
      expect(bud.hidden_count).toBeGreaterThanOrEqual(1);
      // bud 所在 group 没有任何可见产品
      const branch = layout.branches.find((b) => b.id === bud.branch_id);
      expect(branch).toBeDefined();
      expect(
        branch!.descendant_event_ids.some((id) => visibleProductIds.has(id)),
      ).toBe(false);
    });
  });

  it('branch 下为没有可见产品的 concept 生成 products 类型 bud', () => {
    const branchProducts = selectVisibleProducts({
      events: DEMO_EVENTS,
      layout,
      detailLevel: 'branch',
      focus,
      maxNodes: 18, // 限制为 18 个产品，确保有隐藏产品
    });
    const visibleProductIds = new Set(branchProducts.map((e) => e.id));

    const buds = computeBranchBuds({
      layout,
      candidateEventIds,
      visibleProductIds,
      detailLevel: 'branch',
      eventsById,
    });

    // branch 级别至少有一些 concept bud（类型为 products）
    const conceptBuds = buds.filter((b) => b.branch_kind === 'concept');
    expect(conceptBuds.length).toBeGreaterThan(0);
    expect(conceptBuds.every((bud) => bud.bud_type === 'products')).toBe(true);

    conceptBuds.forEach((bud) => {
      expect(bud.hidden_count).toBeGreaterThanOrEqual(1);
    });
  });

  it('branch 下当所有子 concept 都隐藏时，group 末端生成 branches 类型 bud', () => {
    // 使用空可见产品集合，确保所有分支都被隐藏
    const visibleProductIds = new Set<string>();

    const buds = computeBranchBuds({
      layout,
      candidateEventIds,
      visibleProductIds,
      detailLevel: 'branch',
      eventsById,
    });

    // 应该有 branches 类型的 bud（group 层级）
    const branchBuds = buds.filter((b) => b.bud_type === 'branches');
    expect(branchBuds.length).toBeGreaterThan(0);
    expect(branchBuds.every((bud) => bud.branch_kind === 'group')).toBe(true);

    // 每个 branches bud 的 hidden_count 应该是隐藏的子 concept 数量
    branchBuds.forEach((bud) => {
      expect(bud.hidden_count).toBeGreaterThanOrEqual(1);
      const branch = layout.branches.find((b) => b.id === bud.branch_id);
      expect(branch).toBeDefined();
      // 验证 hidden_count 确实是子 concept 数量
      const childConcepts = layout.branches.filter(
        (b) => b.kind === 'concept' && b.parent_id === bud.branch_id,
      );
      expect(bud.hidden_count).toBe(childConcepts.length);
    });
  });

  it('有可见产品的分支不生成 bud', () => {
    const detailProducts = selectVisibleProducts({
      events: DEMO_EVENTS,
      layout,
      detailLevel: 'detail',
      focus,
      maxNodes: 0, // 无限制，显示所有产品
    });
    const visibleProductIds = new Set(detailProducts.map((e) => e.id));

    const buds = computeBranchBuds({
      layout,
      candidateEventIds,
      visibleProductIds,
      detailLevel: 'detail',
      eventsById,
    });

    buds.forEach((bud) => {
      const branch = layout.branches.find((b) => b.id === bud.branch_id);
      expect(branch).toBeDefined();
      // bud 所在分支没有任何可见产品（可见产品分支不需要 bud）
      expect(
        branch!.descendant_event_ids.some((id) => visibleProductIds.has(id)),
      ).toBe(false);
    });
  });

  it('bud 聚合最高里程碑和 top 事件得分正确', () => {
    // 取一个没有可见产品的 group bud 检查聚合
    const visibleProductIds = new Set<string>();
    const buds = computeBranchBuds({
      layout,
      candidateEventIds,
      visibleProductIds,
      detailLevel: 'overview',
      eventsById,
    });

    const bud = buds.find((b) => b.hidden_count >= 3);
    if (!bud) return; // 如果 demo 数据不够丰富则跳过

    const branch = layout.branches.find((b) => b.id === bud.branch_id)!;
    const hiddenEvents = branch.descendant_event_ids
      .filter((id) => candidateEventIds.has(id))
      .map((id) => eventsById.get(id)!)
      .filter(Boolean);

    // best_milestone 是隐藏事件中的最高级
    const MILESTONE_SCORE = { S: 50, A: 40, B: 30, C: 20, D: 10 } as const;
    const bestScore = Math.max(
      ...hiddenEvents.map((e) => MILESTONE_SCORE[e.milestone_level]),
    );
    expect(MILESTONE_SCORE[bud.best_milestone]).toBe(bestScore);

    // top_event_id 是得分最高的事件
    const topEvent = hiddenEvents.reduce((best, event) =>
      MILESTONE_SCORE[event.milestone_level] + event.importance >
      MILESTONE_SCORE[best.milestone_level] + best.importance
        ? event
        : best,
    );
    expect(bud.top_event_id).toBe(topEvent.id);
  });
});
