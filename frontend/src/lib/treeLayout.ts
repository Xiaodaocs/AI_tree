import type {
  Event,
  MilestoneLevel,
  TaxonomyGroupId,
  Trunk,
} from '@/types/event';
import type {
  ProductPlacement,
  TreeBranchDescriptor,
  TreeDetailLevel,
  TreeLayout,
  TreePoint,
} from '@/types/tree';

import {
  resolveEventTaxonomy,
  TECHNOLOGY_TAXONOMY,
  taxonomyGroupLabel,
} from './referenceTaxonomy';

export const PRODUCT_LIMITS: Record<TreeDetailLevel, 8 | 18 | 32> = {
  overview: 8,
  branch: 18,
  detail: 32,
};

const TRUNK_ORDER: readonly Trunk[] = ['text', 'image', 'video', 'other'];
const TRUNK_LABEL: Record<Trunk, string> = {
  text: '文本模型',
  image: '图片模型',
  video: '视频模型',
  other: '其他专业模型',
};

interface PrimarySpec {
  start: TreePoint;
  end: TreePoint;
}

/**
 * 四条一级主干在俯视（X/Y 平面）呈正方形四角分布：
 * text=前左、image=后左、video=后右、other=前右（前方 = -Y，默认相机一侧）。
 * 径向距离均为 18·√2 ≈ 25.5，每个主干独占 90° 扇区，
 * 上层二、三级枝与产品叶端因此在前后、左右两个方向都有展开空间。
 *
 * 前、后两对主干分别落在不同 Z 高度带（前 20 / 后 36）：
 * 同 X 半侧的前后两根（如 text 与 image 都在 x=-18）在默认相机投影里
 * 依靠 Z 差自然分层，避免标签在 X/Z 投影上互相挤压而触发远距离逃逸。
 * 俯视图只看 X/Y，因此 Z 分层不影响“正方形”外观。
 */
const PRIMARY_SPECS: Record<Trunk, PrimarySpec> = {
  text: { start: [-0.5, -0.5, 2.2], end: [-18, -18, 20] },
  image: { start: [-0.5, 0.5, 4.5], end: [-18, 18, 36] },
  video: { start: [0.5, 0.5, 6.7], end: [18, 18, 36] },
  other: { start: [0.5, -0.5, 8.8], end: [18, -18, 20] },
};

/**
 * 主干在 X/Y 平面的单位径向伸展方向（从树根指向主干末端）。
 * 二、三级枝与产品叶端都沿这个方向向外扇形展开。
 */
function trunkRadialDirection(trunk: Trunk): readonly [number, number] {
  const end = PRIMARY_SPECS[trunk].end;
  const length = Math.hypot(end[0], end[1]) || 1;
  return [end[0] / length, end[1] / length];
}

const GROUP_ORDINAL = new Map<TaxonomyGroupId, number>(
  TECHNOLOGY_TAXONOMY.map((group, index) => [group.id, index]),
);

type VectorTuple = TreePoint;

function add(a: VectorTuple, b: VectorTuple): VectorTuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function subtract(a: VectorTuple, b: VectorTuple): VectorTuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale(point: VectorTuple, amount: number): VectorTuple {
  return [point[0] * amount, point[1] * amount, point[2] * amount];
}

function lerp(a: VectorTuple, b: VectorTuple, amount: number): VectorTuple {
  return add(a, scale(subtract(b, a), amount));
}

function distanceSquared(a: VectorTuple, b: VectorTuple): number {
  const delta = subtract(a, b);
  return delta[0] ** 2 + delta[1] ** 2 + delta[2] ** 2;
}

export function stableHash32(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}

export function stableUnit(value: string): number {
  return stableHash32(value) / 0x1_0000_0000;
}

function cubicPoint(points: readonly TreePoint[], amount: number): TreePoint {
  const [p0, p1, p2, p3] = points;
  const t = Math.min(1, Math.max(0, amount));
  const inverse = 1 - t;
  const a = inverse ** 3;
  const b = 3 * inverse ** 2 * t;
  const c = 3 * inverse * t ** 2;
  const d = t ** 3;
  return [
    p0[0] * a + p1[0] * b + p2[0] * c + p3[0] * d,
    p0[1] * a + p1[1] * b + p2[1] * c + p3[1] * d,
    p0[2] * a + p1[2] * b + p2[2] * c + p3[2] * d,
  ];
}

function organicCurve(
  start: TreePoint,
  end: TreePoint,
  seed: string,
  bendScale = 1,
): [TreePoint, TreePoint, TreePoint, TreePoint] {
  const side = (stableUnit(`${seed}:side`) - 0.5) * 3.8 * bendScale;
  const depth = (stableUnit(`${seed}:depth`) - 0.5) * 3 * bendScale;
  const controlOne = add(lerp(start, end, 0.31), [side, depth, 0.6]);
  const controlTwo = add(
    lerp(start, end, 0.69),
    [-side * 0.52, -depth * 0.42, 0.85],
  );
  // 控制点 Z 始终夹在起终点之间，避免树枝向下折返。
  controlOne[2] = Math.min(end[2] - 0.6, Math.max(start[2] + 0.5, controlOne[2]));
  controlTwo[2] = Math.min(end[2] - 0.35, Math.max(controlOne[2] + 0.25, controlTwo[2]));
  return [start, controlOne, controlTwo, end];
}

function uniqueEvents(events: readonly Event[]): Event[] {
  const byId = new Map<string, Event>();
  events.forEach((event) => byId.set(event.id, event));
  return [...byId.values()].sort((left, right) =>
    left.id.localeCompare(right.id),
  );
}

interface ResolvedEvent {
  event: Event;
  primaryGroup: TaxonomyGroupId;
  primaryConcept: string;
  paths: Array<{ groupId: TaxonomyGroupId; concept: string }>;
}

function resolveLayoutEvents(events: readonly Event[]): ResolvedEvent[] {
  return uniqueEvents(events).flatMap((event) => {
    const taxonomy = resolveEventTaxonomy(event);
    const primary = taxonomy.primary_path;
    if (!primary) return [];
    return [
      {
        event,
        primaryGroup: primary.group_id,
        primaryConcept: primary.concept,
        paths: taxonomy.paths.map((path) => ({
          groupId: path.group_id,
          concept: path.concept,
        })),
      },
    ];
  });
}

function groupBranchId(trunk: Trunk, groupId: TaxonomyGroupId): string {
  return `group:${trunk}:${groupId}`;
}

function conceptBranchId(
  trunk: Trunk,
  groupId: TaxonomyGroupId,
  concept: string,
): string {
  return `concept:${trunk}:${groupId}:${concept}`;
}

function conceptOrdinal(groupId: TaxonomyGroupId, concept: string): number {
  const definition = TECHNOLOGY_TAXONOMY.find(
    (group) => group.id === groupId,
  );
  const concepts = definition?.concepts as readonly string[] | undefined;
  const index = concepts?.indexOf(concept) ?? -1;
  return index >= 0 ? index : (definition?.concepts.length ?? 0) + 1;
}

type AdaptiveBranchKind = 'group' | 'concept';

interface LabelReservation {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

interface AdaptiveBranchResult {
  curve: [TreePoint, TreePoint, TreePoint, TreePoint];
  labelPosition: TreePoint;
}

/**
 * 同一主干扇区内相邻标签的 Y 差很小（横向偏移约 ±2/枝），
 * 仍需在 X/Z 投影上互不重叠；而分处前后不同主干（前 left/后 right，
 * ΔY ≈ 36）的标签在透视投影下已被深度拉开，不应再互相挤占。
 * 因此只有 Y 距离小于该门限的两个标签才按 X/Z 矩形判冲。
 */
const LABEL_Y_GATE = 7;

function labelReservation(
  position: TreePoint,
  kind: AdaptiveBranchKind,
): LabelReservation {
  // BranchLabel 的世界尺寸固定；这里按实际 sprite 尺寸预留屏幕主平面空间。
  const width = kind === 'group' ? 8.9 : 7.8;
  const height = kind === 'group' ? 2.55 : 2.15;
  return {
    minX: position[0] - width / 2,
    maxX: position[0] + width / 2,
    minZ: position[2] - height / 2,
    maxZ: position[2] + height / 2,
    y: position[1],
  };
}

function reservationsOverlap(
  left: LabelReservation,
  right: LabelReservation,
): boolean {
  const marginX = 0.72;
  const marginZ = 0.52;
  // 前后主干的标签在 Y 方向分离（ΔY ≈ 36），透视投影下已被深度拉开，
  // 不再互相挤占 X/Z 投影空间；只有 Y 接近（同主干扇区）的标签才按
  // X/Z 矩形判冲。
  if (Math.abs(left.y - right.y) >= LABEL_Y_GATE) return false;
  return !(
    left.maxX + marginX < right.minX ||
    left.minX - marginX > right.maxX ||
    left.maxZ + marginZ < right.minZ ||
    left.minZ - marginZ > right.maxZ
  );
}

function alternatingAttemptOffset(attempt: number): number {
  if (attempt === 0) return 0;
  const magnitude = Math.ceil(attempt / 2);
  return (attempt % 2 === 1 ? 1 : -1) * magnitude;
}

/**
 * 二、三级枝先按同层数量分配扇区；若标签投影框仍相交，就逐步改变
 * 仰角、长度和景深，直到获得空位。这样数据量变化时角度会自动重排。
 */
function createAdaptiveBranch({
  start,
  trunk,
  seed,
  kind,
  slotIndex,
  slotCount,
  reservations,
}: {
  start: TreePoint;
  trunk: Trunk;
  seed: string;
  kind: AdaptiveBranchKind;
  slotIndex: number;
  slotCount: number;
  reservations: LabelReservation[];
}): AdaptiveBranchResult {
  const [dirX, dirY] = trunkRadialDirection(trunk);
  // X/Y 平面内与主干径向垂直的横向轴；同层枝沿该轴错位排布。
  const perpX = -dirY;
  const perpY = dirX;
  const ratio = slotCount <= 1 ? 0.5 : slotIndex / (slotCount - 1);
  const baseElevation =
    kind === 'group' ? 0.42 + ratio * 0.5 : 0.34 + ratio * 0.72;
  const baseLength =
    kind === 'group' ? 13.5 + slotCount * 0.7 : 8.6 + slotCount * 0.38;
  let fallback: AdaptiveBranchResult | null = null;

  // A dense taxonomy can require considerably more than a handful of angle
  // changes. Keep searching deterministically instead of accepting an
  // overlapping fallback.
  for (let attempt = 0; attempt < 160; attempt += 1) {
    const offset = alternatingAttemptOffset(attempt);
    const elevation = Math.min(
      1.3,
      Math.max(0.24, baseElevation + offset * 0.075),
    );
    const length = baseLength + Math.floor(attempt / 5) * 2.2;
    const lateral =
      (slotIndex - (slotCount - 1) / 2) *
        (kind === 'group' ? 2.2 : 1.35) +
      offset * 0.48 +
      (stableUnit(`${seed}:depth`) - 0.5) * 1.4;
    const radial = Math.cos(elevation) * length;
    const end: TreePoint = [
      start[0] + dirX * radial + perpX * lateral,
      start[1] + dirY * radial + perpY * lateral,
      start[2] + Math.sin(elevation) * length,
    ];
    const curve = organicCurve(
      start,
      end,
      `${seed}:attempt:${attempt}`,
      kind === 'group' ? 0.58 : 0.42,
    );
    const labelPosition = add(
      cubicPoint(curve, kind === 'group' ? 0.64 : 0.68),
      [0, -0.45, kind === 'group' ? 0.68 : 0.5],
    );
    const reservation = labelReservation(labelPosition, kind);
    const result = { curve, labelPosition };
    fallback = result;
    if (
      reservations.every(
        (existing) => !reservationsOverlap(existing, reservation),
      )
    ) {
      reservations.push(reservation);
      return result;
    }
  }

  // The ordinary fan search should already have found a slot. This final
  // escape lane is a strict guarantee for unexpectedly large future data
  // sets: it moves only upward/outward, so a branch can never fold downward.
  for (let escape = 0; escape < 128; escape += 1) {
    const length = baseLength + 44 + escape * 6;
    const radial = Math.cos(0.9) * length;
    const end: TreePoint = [
      start[0] + dirX * radial,
      start[1] + dirY * radial,
      start[2] + Math.sin(0.9) * length,
    ];
    const curve = organicCurve(start, end, `${seed}:escape:${escape}`, 0.28);
    const labelPosition = add(
      cubicPoint(curve, kind === 'group' ? 0.64 : 0.68),
      [0, -0.45, kind === 'group' ? 0.68 : 0.5],
    );
    const reservation = labelReservation(labelPosition, kind);
    if (
      reservations.every(
        (existing) => !reservationsOverlap(existing, reservation),
      )
    ) {
      reservations.push(reservation);
      return { curve, labelPosition };
    }
  }

  // This is unreachable for the bounded source data, but keeps the function
  // total for TypeScript and preserves a finite deterministic result.
  const result = fallback ?? {
    curve: organicCurve(
      start,
      add(start, [dirX * 10, dirY * 10, 8]),
      seed,
    ),
    labelPosition: add(start, [dirX * 6, dirY * 6 - 0.45, 5]),
  };
  reservations.push(labelReservation(result.labelPosition, kind));
  return result;
}

function makeProductEndpoint(
  eventId: string,
  start: TreePoint,
  trunk: Trunk,
  siblingIndex: number,
  siblingCount: number,
  reservations: Array<{ x: number; y: number; z: number }>,
): TreePoint {
  const [dirX, dirY] = trunkRadialDirection(trunk);
  const perpX = -dirY;
  const perpY = dirX;
  const centeredIndex = siblingIndex - (siblingCount - 1) / 2;
  const ratio =
    siblingCount <= 1 ? 0.5 : siblingIndex / (siblingCount - 1);
  const arc = Math.sin(ratio * Math.PI);
  let fallback: TreePoint = start;

  for (let attempt = 0; attempt < 256; attempt += 1) {
    const offset = alternatingAttemptOffset(attempt);
    const proposedZ =
      start[2] +
      3.6 +
      arc * 5.4 +
      (siblingIndex % 2) * 0.9 +
      offset * 1.55;
    const radial =
      3.8 +
      stableUnit(`${eventId}:x`) * 1.4 +
      centeredIndex * 2.35 +
      Math.floor(attempt / 6) * 1.1;
    const lateral =
      centeredIndex * 1.45 +
      (stableUnit(`${eventId}:y`) - 0.5) * 2.4 +
      offset * 0.7;
    const position: TreePoint = [
      start[0] + dirX * radial + perpX * lateral,
      start[1] + dirY * radial + perpY * lateral,
      Math.max(start[2] + 3.2, proposedZ),
    ];
    fallback = position;
    const collides = reservations.some((reserved) => {
      const deltaX = position[0] - reserved.x;
      const deltaY = position[1] - reserved.y;
      const deltaZ = position[2] - reserved.z;
      return deltaX ** 2 + deltaY ** 2 + deltaZ ** 2 < 31;
    });
    if (!collides) {
      reservations.push({ x: position[0], y: position[1], z: position[2] });
      return position;
    }
  }

  // Deterministic upward escape lane. Unlike the former fallback this never
  // accepts a collision and therefore also guarantees an upward twig.
  for (let escape = 0; escape < 256; escape += 1) {
    const radial = 8 + (escape % 5) * 6;
    const position: TreePoint = [
      start[0] + dirX * radial,
      start[1] + dirY * radial + ((escape % 3) - 1) * 1.8,
      start[2] + 8 + Math.floor(escape / 5) * 6,
    ];
    const collides = reservations.some((reserved) => {
      const deltaX = position[0] - reserved.x;
      const deltaY = position[1] - reserved.y;
      const deltaZ = position[2] - reserved.z;
      return deltaX ** 2 + deltaY ** 2 + deltaZ ** 2 < 31;
    });
    if (!collides) {
      reservations.push({ x: position[0], y: position[1], z: position[2] });
      return position;
    }
  }

  reservations.push({ x: fallback[0], y: fallback[1], z: fallback[2] });
  return fallback;
}

/**
 * 建立固定的竖直骨架。调用方必须传 allNodes，而不是筛选后的 nodes。
 */
export function buildTreeLayout(events: readonly Event[]): TreeLayout {
  const resolvedEvents = resolveLayoutEvents(events);
  const allIds = resolvedEvents.map(({ event }) => event.id);
  const branches: TreeBranchDescriptor[] = [];
  const placements: ProductPlacement[] = [];
  const labelReservations: LabelReservation[] = [];

  const rootPoints: [TreePoint, TreePoint, TreePoint, TreePoint] = [
    [0, 0, -14],
    [-0.75, -0.2, -7],
    [0.65, 0.25, 2],
    [0, 0, 11],
  ];
  branches.push({
    id: 'root',
    kind: 'root',
    depth: 0,
    label: 'AI 大模型',
    points: rootPoints,
    start_radius: 3.9,
    end_radius: 2.8,
    label_position: [0, -2.8, 0.5],
    descendant_event_ids: allIds,
  });

  const primaryCurves = new Map<Trunk, TreePoint[]>();
  TRUNK_ORDER.forEach((trunk) => {
    const spec = PRIMARY_SPECS[trunk];
    const curve = organicCurve(spec.start, spec.end, `primary:${trunk}`, 0.6);
    const primaryLabelPosition = add(
      cubicPoint(curve, 0.58),
      [0, -1.1, 1],
    );
    primaryCurves.set(trunk, curve);
    labelReservations.push(
      labelReservation(primaryLabelPosition, 'group'),
    );
    branches.push({
      id: `trunk:${trunk}`,
      parent_id: 'root',
      kind: 'modality',
      depth: 1,
      label: TRUNK_LABEL[trunk],
      trunk,
      points: curve,
      start_radius: 2.5,
      end_radius: 1.55,
      label_position: primaryLabelPosition,
      descendant_event_ids: resolvedEvents
        .filter(({ event }) => event.trunk === trunk)
        .map(({ event }) => event.id),
    });
  });

  const groupCurves = new Map<string, TreePoint[]>();
  const conceptCurves = new Map<string, TreePoint[]>();

  TRUNK_ORDER.forEach((trunk) => {
    const trunkEvents = resolvedEvents.filter(
      ({ event }) => event.trunk === trunk,
    );
    const primaryCurve = primaryCurves.get(trunk);
    if (!primaryCurve) return;

    // 每个产品只在 RAW 的第一个有效概念路径上生成一次树枝。
    // 其余原始概念仍保留在详情卡中，不复制产品节点。
    const activeGroups = TECHNOLOGY_TAXONOMY.flatMap((group) => {
      const groupEvents = trunkEvents.filter(
        ({ primaryGroup }) => primaryGroup === group.id,
      );
      return groupEvents.length > 0 ? [{ group, groupEvents }] : [];
    });

    activeGroups.forEach(
      ({ group, groupEvents }, activeGroupIndex) => {
      const groupRatio =
        activeGroups.length <= 1
          ? 0.5
          : activeGroupIndex / (activeGroups.length - 1);
      const join = 0.37 + groupRatio * 0.5;
      const groupStart = cubicPoint(primaryCurve, join);
      const id = groupBranchId(trunk, group.id);
      const groupLayout = createAdaptiveBranch({
        start: groupStart,
        trunk,
        seed: id,
        kind: 'group',
        slotIndex: activeGroupIndex,
        slotCount: activeGroups.length,
        reservations: labelReservations,
      });
      const curve = groupLayout.curve;
      groupCurves.set(id, curve);
      branches.push({
        id,
        parent_id: `trunk:${trunk}`,
        kind: 'group',
        depth: 2,
        label: taxonomyGroupLabel(group.id),
        trunk,
        group_id: group.id,
        points: curve,
        start_radius: 1.18,
        end_radius: 0.72,
        label_position: groupLayout.labelPosition,
        descendant_event_ids: groupEvents.map(({ event }) => event.id),
      });

      const usedConcepts = [
        ...new Set(groupEvents.map(({ primaryConcept }) => primaryConcept)),
      ].sort((left, right) => {
        const ordinalDelta =
          conceptOrdinal(group.id, left) - conceptOrdinal(group.id, right);
        return ordinalDelta || left.localeCompare(right);
      });

      usedConcepts.forEach((concept, conceptIndex) => {
        const conceptEvents = groupEvents.filter(
          ({ primaryConcept }) => primaryConcept === concept,
        );
        const seed = `${trunk}|${group.id}|${concept}`;
        const conceptRatio =
          usedConcepts.length <= 1
            ? 0.5
            : conceptIndex / (usedConcepts.length - 1);
        const joinAmount =
          0.34 +
          conceptRatio * 0.54 +
          (stableUnit(`${seed}:join`) - 0.5) * 0.025;
        const conceptStart = cubicPoint(curve, joinAmount);
        const conceptId = conceptBranchId(
          trunk,
          group.id,
          concept,
        );
        const conceptLayout = createAdaptiveBranch({
          start: conceptStart,
          trunk,
          seed: conceptId,
          kind: 'concept',
          slotIndex: conceptIndex,
          slotCount: usedConcepts.length,
          reservations: labelReservations,
        });
        const conceptCurve = conceptLayout.curve;
        conceptCurves.set(conceptId, conceptCurve);
        branches.push({
          id: conceptId,
          parent_id: id,
          kind: 'concept',
          depth: 3,
          label: concept,
          trunk,
          group_id: group.id,
          concept,
          points: conceptCurve,
          start_radius: 0.62,
          end_radius: 0.34,
          label_position: conceptLayout.labelPosition,
          descendant_event_ids: conceptEvents.map(({ event }) => event.id),
        });
      });
    });
  });

  const productsByPrimaryConcept = new Map<string, ResolvedEvent[]>();
  const productReservations: Array<{ x: number; y: number; z: number }> = [];
  resolvedEvents.forEach((resolved) => {
    const conceptId = conceptBranchId(
      resolved.event.trunk,
      resolved.primaryGroup,
      resolved.primaryConcept,
    );
    const siblings = productsByPrimaryConcept.get(conceptId) ?? [];
    siblings.push(resolved);
    productsByPrimaryConcept.set(conceptId, siblings);
  });

  productsByPrimaryConcept.forEach((siblings, conceptId) => {
    const conceptCurve = conceptCurves.get(conceptId);
    if (!conceptCurve) return;
    siblings.sort((left, right) =>
      left.event.id.localeCompare(right.event.id),
    );
    siblings.forEach((resolved, index) => {
      const anchor = cubicPoint(
        conceptCurve,
        0.78 + stableUnit(`${resolved.event.id}:join`) * 0.14,
      );
      const position = makeProductEndpoint(
        resolved.event.id,
        anchor,
        resolved.event.trunk,
        index,
        siblings.length,
        productReservations,
      );
      const twigId = `product:${resolved.event.id}`;
      const twigCurve = organicCurve(anchor, position, twigId, 0.35);
      branches.push({
        id: twigId,
        parent_id: conceptId,
        kind: 'twig',
        depth: 4,
        label: '',
        trunk: resolved.event.trunk,
        group_id: resolved.primaryGroup,
        concept: resolved.primaryConcept,
        points: twigCurve,
        start_radius: 0.24,
        end_radius: 0.08,
        label_position: cubicPoint(twigCurve, 0.5),
        descendant_event_ids: [resolved.event.id],
      });
      placements.push({
        event_id: resolved.event.id,
        branch_id: twigId,
        trunk: resolved.event.trunk,
        position,
        anchor,
        rank: index,
      });
    });
  });

  return {
    branches,
    placements,
    center: [0, 0, 17],
    root_top: rootPoints[3],
  };
}

/**
 * 8/18/32 三档带迟滞。临界区继续保持当前层级，防止滚轮轻微抖动时
 * 产品叶节点反复挂载和卸载。
 */
export function detailLevelForDistance(
  distance: number,
  current?: TreeDetailLevel,
): TreeDetailLevel {
  if (!current) {
    if (distance >= 88) return 'overview';
    if (distance >= 50) return 'branch';
    return 'detail';
  }
  if (current === 'overview') return distance < 82 ? 'branch' : 'overview';
  if (current === 'branch') {
    if (distance > 92) return 'overview';
    if (distance < 46) return 'detail';
    return 'branch';
  }
  return distance > 56 ? 'branch' : 'detail';
}

const MILESTONE_SCORE: Record<Event['milestone_level'], number> = {
  S: 50,
  A: 40,
  B: 30,
  C: 20,
  D: 10,
};

export interface ProductSelectionOptions {
  events: readonly Event[];
  layout: TreeLayout;
  detailLevel: TreeDetailLevel;
  focus: TreePoint;
  selectedEventId?: string | null;
  maxNodes?: number; // 0 means no limit
}

/**
 * 产品选择：根据 maxNodes 限制返回的产品数量。
 * 如果 maxNodes === 0，返回所有产品（无限制）。
 * 输出严格去重。
 */
export function selectVisibleProducts({
  events,
  layout,
  focus,
  selectedEventId,
  maxNodes = 0,
}: ProductSelectionOptions): Event[] {
  const eventById = new Map(uniqueEvents(events).map((event) => [event.id, event]));
  const placementById = new Map(
    layout.placements.map((placement) => [placement.event_id, placement]),
  );
  const candidates = [...eventById.values()].filter((event) =>
    placementById.has(event.id),
  );

  // If maxNodes is 0, return all candidates (no limit)
  if (maxNodes === 0) {
    return candidates.sort((left, right) => {
      const trunkOrdinal = (trunk: Trunk) => TRUNK_ORDER.indexOf(trunk);
      const trunkDelta = trunkOrdinal(left.trunk) - trunkOrdinal(right.trunk);
      if (trunkDelta) return trunkDelta;
      const leftTaxonomy = resolveEventTaxonomy(left).primary_path;
      const rightTaxonomy = resolveEventTaxonomy(right).primary_path;
      const groupDelta =
        (GROUP_ORDINAL.get(leftTaxonomy?.group_id ?? 'architecture') ?? 0) -
        (GROUP_ORDINAL.get(rightTaxonomy?.group_id ?? 'architecture') ?? 0);
      if (groupDelta) return groupDelta;
      return left.id.localeCompare(right.id);
    });
  }

  // Otherwise, apply limit based on importance
  const semanticScore = (event: Event) =>
    MILESTONE_SCORE[event.milestone_level] + event.importance;
  const landmarkOrder = [...candidates].sort((left, right) => {
    const scoreDelta = semanticScore(right) - semanticScore(left);
    return (
      scoreDelta ||
      stableHash32(left.id) - stableHash32(right.id) ||
      left.id.localeCompare(right.id)
    );
  });

  const selected: Event[] = [];
  const selectedIds = new Set<string>();
  const addEvent = (event?: Event) => {
    if (!event || selectedIds.has(event.id) || selected.length >= maxNodes) return;
    selectedIds.add(event.id);
    selected.push(event);
  };

  addEvent(selectedEventId ? eventById.get(selectedEventId) : undefined);
  TRUNK_ORDER.forEach((trunk) =>
    addEvent(landmarkOrder.find((event) => event.trunk === trunk)),
  );
  landmarkOrder.forEach((event) => {
    if (selected.length >= Math.min(8, maxNodes)) return;
    const placement = placementById.get(event.id);
    if (!placement) return;
    const isSeparated = selected.every((chosen) => {
      const chosenPlacement = placementById.get(chosen.id);
      return (
        !chosenPlacement ||
        distanceSquared(placement.position, chosenPlacement.position) > 42
      );
    });
    if (isSeparated) addEvent(event);
  });
  landmarkOrder.forEach((event) => {
    if (selected.length < Math.min(8, maxNodes)) addEvent(event);
  });

  if (selected.length < maxNodes) {
    const localOrder = [...candidates].sort((left, right) => {
      const leftPlacement = placementById.get(left.id);
      const rightPlacement = placementById.get(right.id);
      const leftScore =
        semanticScore(left) * 0.35 -
        Math.sqrt(
          distanceSquared(leftPlacement?.position ?? focus, focus),
        ) *
          0.65;
      const rightScore =
        semanticScore(right) * 0.35 -
        Math.sqrt(
          distanceSquared(rightPlacement?.position ?? focus, focus),
        ) *
          0.65;
      return (
        rightScore - leftScore ||
        stableHash32(left.id) - stableHash32(right.id) ||
        left.id.localeCompare(right.id)
      );
    });
    localOrder.forEach(addEvent);
  }

  const trunkOrdinal = (trunk: Trunk) => TRUNK_ORDER.indexOf(trunk);
  return selected.slice(0, maxNodes).sort((left, right) => {
    const trunkDelta = trunkOrdinal(left.trunk) - trunkOrdinal(right.trunk);
    if (trunkDelta) return trunkDelta;
    const leftTaxonomy = resolveEventTaxonomy(left).primary_path;
    const rightTaxonomy = resolveEventTaxonomy(right).primary_path;
    const groupDelta =
      (GROUP_ORDINAL.get(leftTaxonomy?.group_id ?? 'architecture') ?? 0) -
      (GROUP_ORDINAL.get(rightTaxonomy?.group_id ?? 'architecture') ?? 0);
    if (groupDelta) return groupDelta;
    return left.id.localeCompare(right.id);
  });
}

export function productPlacementMap(
  layout: TreeLayout,
): Map<string, ProductPlacement> {
  return new Map(
    layout.placements.map((placement) => [placement.event_id, placement]),
  );
}

/**
 * 枝干末端聚合节点（bud）：当产品叶端因距离被隐藏时，用枝干末端的 bud
 * 代替显示。overview 级别在 group 末端显示，branch/detail 级别在 concept
 * 末端显示。bud 的尺寸和颜色由其下所有隐藏事件的最高里程碑决定。
 *
 * 多层级聚合：
 * - overview: group 末端显示 "...个产品"
 * - branch/detail: concept 末端显示 "...个产品"；当所有子 concept 都被隐藏时，
 *   group 末端显示 "...个具体分支"
 */
export type BranchBudType = 'products' | 'branches';

export interface BranchBudDescriptor {
  branch_id: string;
  branch_kind: 'group' | 'concept';
  position: TreePoint;
  trunk: Trunk;
  /** 该 bud 代表的隐藏事件/分支数量（≥ 1） */
  hidden_count: number;
  /** 隐藏事件中最高里程碑等级 */
  best_milestone: MilestoneLevel;
  /** 隐藏事件中得分最高的事件 id（用于点击聚焦） */
  top_event_id: string;
  /** 分支上的所有后代事件 id（含可见的） */
  descendant_event_ids: string[];
  /** bud 类型：products 显示 "...个产品"，branches 显示 "...个具体分支" */
  bud_type: BranchBudType;
}

export interface ComputeBudsOptions {
  layout: TreeLayout;
  candidateEventIds: ReadonlySet<string>;
  visibleProductIds: ReadonlySet<string>;
  detailLevel: TreeDetailLevel;
  eventsById: ReadonlyMap<string, Event>;
}

export function computeBranchBuds({
  layout,
  candidateEventIds,
  visibleProductIds,
  detailLevel,
  eventsById,
}: ComputeBudsOptions): BranchBudDescriptor[] {
  const buds: BranchBudDescriptor[] = [];

  // 计算 concept 层级的 bud（branch/detail 级别）
  const conceptBuds = new Map<string, BranchBudDescriptor>();
  if (detailLevel !== 'overview') {
    layout.branches
      .filter((branch) => branch.kind === 'concept')
      .forEach((branch) => {
        const hasCandidate = branch.descendant_event_ids.some((id) =>
          candidateEventIds.has(id),
        );
        if (!hasCandidate) return;

        const hasVisible = branch.descendant_event_ids.some((id) =>
          visibleProductIds.has(id),
        );
        if (hasVisible) return;

        const hiddenEvents = branch.descendant_event_ids
          .filter((id) => candidateEventIds.has(id))
          .map((id) => eventsById.get(id))
          .filter((event): event is Event => event !== undefined);

        if (hiddenEvents.length === 0) return;

        const bestMilestone = hiddenEvents.reduce<MilestoneLevel>(
          (best, event) =>
            MILESTONE_SCORE[event.milestone_level] > MILESTONE_SCORE[best]
              ? event.milestone_level
              : best,
          'D',
        );

        const topEvent = [...hiddenEvents].sort((left, right) => {
          const scoreDelta =
            MILESTONE_SCORE[right.milestone_level] +
            right.importance -
            (MILESTONE_SCORE[left.milestone_level] + left.importance);
          return scoreDelta || stableHash32(left.id) - stableHash32(right.id);
        })[0];

        if (!topEvent) return;

        const descriptor: BranchBudDescriptor = {
          branch_id: branch.id,
          branch_kind: 'concept',
          position: branch.points[branch.points.length - 1],
          trunk: branch.trunk ?? 'other',
          hidden_count: hiddenEvents.length,
          best_milestone: bestMilestone,
          top_event_id: topEvent.id,
          descendant_event_ids: [...branch.descendant_event_ids],
          bud_type: 'products',
        };
        conceptBuds.set(branch.id, descriptor);
        buds.push(descriptor);
      });
  }

  // 计算 group 层级的 bud
  layout.branches
    .filter((branch) => branch.kind === 'group')
    .forEach((branch) => {
      const hasCandidate = branch.descendant_event_ids.some((id) =>
        candidateEventIds.has(id),
      );
      if (!hasCandidate) return;

      // 找到所有子 concept
      const childConcepts = layout.branches.filter(
        (b) => b.kind === 'concept' && b.parent_id === branch.id,
      );

      if (detailLevel === 'overview') {
        // overview 级别：group 末端显示 "...个产品"
        const hasVisible = branch.descendant_event_ids.some((id) =>
          visibleProductIds.has(id),
        );
        if (hasVisible) return;

        const hiddenEvents = branch.descendant_event_ids
          .filter((id) => candidateEventIds.has(id))
          .map((id) => eventsById.get(id))
          .filter((event): event is Event => event !== undefined);

        if (hiddenEvents.length === 0) return;

        const bestMilestone = hiddenEvents.reduce<MilestoneLevel>(
          (best, event) =>
            MILESTONE_SCORE[event.milestone_level] > MILESTONE_SCORE[best]
              ? event.milestone_level
              : best,
          'D',
        );

        const topEvent = [...hiddenEvents].sort((left, right) => {
          const scoreDelta =
            MILESTONE_SCORE[right.milestone_level] +
            right.importance -
            (MILESTONE_SCORE[left.milestone_level] + left.importance);
          return scoreDelta || stableHash32(left.id) - stableHash32(right.id);
        })[0];

        if (!topEvent) return;

        buds.push({
          branch_id: branch.id,
          branch_kind: 'group',
          position: branch.points[branch.points.length - 1],
          trunk: branch.trunk ?? 'other',
          hidden_count: hiddenEvents.length,
          best_milestone: bestMilestone,
          top_event_id: topEvent.id,
          descendant_event_ids: [...branch.descendant_event_ids],
          bud_type: 'products',
        });
      } else {
        // branch/detail 级别：当所有子 concept 都被隐藏时，group 末端显示 "...个具体分支"
        if (childConcepts.length === 0) return;

        // 检查是否有子 concept 没有被 conceptBuds 覆盖（即有可见产品）
        const hasVisibleConcept = childConcepts.some(
          (concept) => !conceptBuds.has(concept.id),
        );
        if (hasVisibleConcept) return;

        // 所有子 concept 都被隐藏，统计隐藏的子 concept 数量
        const hiddenConceptCount = childConcepts.filter((concept) =>
          conceptBuds.has(concept.id),
        ).length;

        if (hiddenConceptCount === 0) return;

        // 聚合所有隐藏 concept 的事件
        const allHiddenEvents = childConcepts
          .flatMap((concept) => concept.descendant_event_ids)
          .filter((id) => candidateEventIds.has(id))
          .map((id) => eventsById.get(id))
          .filter((event): event is Event => event !== undefined);

        if (allHiddenEvents.length === 0) return;

        const bestMilestone = allHiddenEvents.reduce<MilestoneLevel>(
          (best, event) =>
            MILESTONE_SCORE[event.milestone_level] > MILESTONE_SCORE[best]
              ? event.milestone_level
              : best,
          'D',
        );

        const topEvent = [...allHiddenEvents].sort((left, right) => {
          const scoreDelta =
            MILESTONE_SCORE[right.milestone_level] +
            right.importance -
            (MILESTONE_SCORE[left.milestone_level] + left.importance);
          return scoreDelta || stableHash32(left.id) - stableHash32(right.id);
        })[0];

        if (!topEvent) return;

        buds.push({
          branch_id: branch.id,
          branch_kind: 'group',
          position: branch.points[branch.points.length - 1],
          trunk: branch.trunk ?? 'other',
          hidden_count: hiddenConceptCount,
          best_milestone: bestMilestone,
          top_event_id: topEvent.id,
          descendant_event_ids: [...branch.descendant_event_ids],
          bud_type: 'branches',
        });
      }
    });

  return buds;
}
