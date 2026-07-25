import type { Event } from '@/types/event';
import type {
  ProductPlacement,
  TreeBranchDescriptor,
  TreeDetailLevel,
  TreeLayout,
  TreePoint,
} from '@/types/tree';

import type { DynamicCategoryInfo, DynamicTrunkInfo } from './treeFile';

export const DYNAMIC_PRODUCT_LIMITS: Record<TreeDetailLevel, 8 | 18 | 32> = {
  overview: 8,
  branch: 18,
  detail: 32,
};

interface DynamicOwner {
  trunk: DynamicTrunkInfo;
  category: DynamicCategoryInfo;
}

interface DynamicProductSelectionOptions {
  events: readonly Event[];
  layout: TreeLayout;
  detailLevel: TreeDetailLevel;
  focus: TreePoint;
  selectedEventId?: string | null;
  /** 0 explicitly means unlimited, matching the user-facing node limit state. */
  maxNodes?: number;
}

export function dynamicStableHash32(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}

function stableUnit(value: string): number {
  return dynamicStableHash32(value) / 0x1_0000_0000;
}

function add(left: TreePoint, right: TreePoint): TreePoint {
  return [left[0] + right[0], left[1] + right[1], left[2] + right[2]];
}

function lerp(left: TreePoint, right: TreePoint, amount: number): TreePoint {
  return [
    left[0] + (right[0] - left[0]) * amount,
    left[1] + (right[1] - left[1]) * amount,
    left[2] + (right[2] - left[2]) * amount,
  ];
}

function cubicPoint(points: readonly TreePoint[], amount: number): TreePoint {
  const [p0, p1, p2, p3] = points;
  const t = Math.max(0, Math.min(1, amount));
  const inverse = 1 - t;
  return [
    inverse ** 3 * p0[0] +
      3 * inverse ** 2 * t * p1[0] +
      3 * inverse * t ** 2 * p2[0] +
      t ** 3 * p3[0],
    inverse ** 3 * p0[1] +
      3 * inverse ** 2 * t * p1[1] +
      3 * inverse * t ** 2 * p2[1] +
      t ** 3 * p3[1],
    inverse ** 3 * p0[2] +
      3 * inverse ** 2 * t * p1[2] +
      3 * inverse * t ** 2 * p2[2] +
      t ** 3 * p3[2],
  ];
}

/** A monotonic-Z Bézier: every visual branch rises from its parent. */
function risingCurve(
  start: TreePoint,
  end: TreePoint,
  seed: string,
  bend = 1,
): [TreePoint, TreePoint, TreePoint, TreePoint] {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const horizontalLength = Math.hypot(dx, dy) || 1;
  const perpendicularX = -dy / horizontalLength;
  const perpendicularY = dx / horizontalLength;
  const bendAmount = (stableUnit(`${seed}:bend`) - 0.5) * 2.1 * bend;
  const first = add(lerp(start, end, 0.34), [
    perpendicularX * bendAmount,
    perpendicularY * bendAmount,
    0,
  ]);
  const second = add(lerp(start, end, 0.7), [
    -perpendicularX * bendAmount * 0.45,
    -perpendicularY * bendAmount * 0.45,
    0,
  ]);
  first[2] = Math.max(start[2] + 0.35, Math.min(end[2] - 0.55, first[2]));
  second[2] = Math.max(first[2] + 0.2, Math.min(end[2] - 0.2, second[2]));
  return [start, first, second, end];
}

function orderedUniqueEvents(events: readonly Event[]): Event[] {
  return [...new Map(events.map((event) => [event.id, event])).values()].sort(
    (left, right) => left.id.localeCompare(right.id),
  );
}

function resolveOwners(
  events: readonly Event[],
  trunks: readonly DynamicTrunkInfo[],
): Map<string, DynamicOwner> {
  const owners = new Map<string, DynamicOwner>();
  const eventIds = new Set(events.map((event) => event.id));

  trunks.forEach((trunk) => {
    trunk.categories?.forEach((category) => {
      category.eventIds.forEach((eventId) => {
        if (eventIds.has(eventId) && !owners.has(eventId)) {
          owners.set(eventId, { trunk, category });
        }
      });
    });
  });

  // Older dynamic files sometimes omitted eventIds. Recover only by an exact
  // category name match; never guess a node's primary branch from its color.
  events.forEach((event) => {
    if (owners.has(event.id)) return;
    const trunk = trunks.find((candidate) =>
      candidate.categories?.some(
        (category) => category.name === event.subcategory,
      ),
    );
    const category = trunk?.categories?.find(
      (candidate) => candidate.name === event.subcategory,
    );
    if (trunk && category) owners.set(event.id, { trunk, category });
  });

  return owners;
}

function radialDirection(index: number, count: number): [number, number] {
  // Start at the front and distribute trunks evenly around one shared root.
  const angle = -Math.PI / 2 + (Math.PI * 2 * index) / Math.max(1, count);
  return [Math.cos(angle), Math.sin(angle)];
}

function branchEnd(
  start: TreePoint,
  direction: readonly [number, number],
  radialLength: number,
  lateral: number,
  rise: number,
): TreePoint {
  const [x, y] = direction;
  return [
    start[0] + x * radialLength - y * lateral,
    start[1] + y * radialLength + x * lateral,
    start[2] + rise,
  ];
}

type CurvePoints = [TreePoint, TreePoint, TreePoint, TreePoint];
const COLLISION_SAMPLE_POINTS = Array.from({ length: 10 }, (_, index) => 0.1 + index * 0.08);

interface CurveSpatialIndex {
  cellSize: number;
  cells: Map<string, TreePoint[]>;
}

function normalize(point: TreePoint): TreePoint {
  const length = Math.hypot(point[0], point[1], point[2]) || 1;
  return [point[0] / length, point[1] / length, point[2] / length];
}

function scale(point: TreePoint, amount: number): TreePoint {
  return [point[0] * amount, point[1] * amount, point[2] * amount];
}

function threeDimensionalDirection(
  trunkDirection: readonly [number, number],
  index: number,
  count: number,
  seed: string,
): { axis: TreePoint; side: TreePoint } {
  const [outwardX, outwardY] = trunkDirection;
  const perpendicular: TreePoint = [-outwardY, outwardX, 0];
  const centered = count <= 1 ? 0 : index / (count - 1) - 0.5;
  // The lane is stable for one imported file, while the small seed offset keeps
  // two equally-sized category sets from looking mechanically symmetrical.
  const lateral = centered * 1.15 + (stableUnit(`${seed}:lane`) - 0.5) * 0.14;
  const upward = 0.72 + (stableUnit(`${seed}:up`) - 0.5) * 0.2 + centered * 0.22;
  return {
    axis: normalize([
      outwardX + perpendicular[0] * lateral,
      outwardY + perpendicular[1] * lateral,
      upward,
    ]),
    side: perpendicular,
  };
}

function childDirection(
  parentAxis: TreePoint,
  parentSide: TreePoint,
  index: number,
  count: number,
  seed: string,
): { axis: TreePoint; side: TreePoint } {
  const centered = count <= 1 ? 0 : index / (count - 1) - 0.5;
  const lane = centered * 0.78 + (stableUnit(`${seed}:lane`) - 0.5) * 0.1;
  return {
    axis: normalize([
      parentAxis[0] + parentSide[0] * lane,
      parentAxis[1] + parentSide[1] * lane,
      parentAxis[2] + centered * 0.14,
    ]),
    side: parentSide,
  };
}

function pointAlongDirection(
  start: TreePoint,
  axis: TreePoint,
  side: TreePoint,
  forward: number,
  lateral: number,
  vertical = 0,
): TreePoint {
  return add(add(add(start, scale(axis, forward)), scale(side, lateral)), [0, 0, vertical]);
}

/**
 * Curves are checked as short line segments rather than just checking leaf
 * endpoints. Ancestor attachments are deliberately skipped: siblings are
 * allowed to meet their parent, but never pass through one another afterwards.
 */
function curvesHaveClearance(
  candidate: CurvePoints,
  existing: readonly CurvePoints[],
  minimumDistance: number,
): boolean {
  const samples = COLLISION_SAMPLE_POINTS;
  return existing.every((curve) =>
    samples.every((candidateT) => {
      const candidatePoint = cubicPoint(candidate, candidateT);
      return samples.every(
        (existingT) => squaredDistance(candidatePoint, cubicPoint(curve, existingT)) >= minimumDistance ** 2,
      );
    }),
  );
}

function createCurveSpatialIndex(cellSize: number): CurveSpatialIndex {
  return { cellSize, cells: new Map() };
}

function spatialCell(point: TreePoint, cellSize: number): [number, number, number] {
  return [
    Math.floor(point[0] / cellSize),
    Math.floor(point[1] / cellSize),
    Math.floor(point[2] / cellSize),
  ];
}

function spatialKey(x: number, y: number, z: number): string {
  return `${x}:${y}:${z}`;
}

function isPointClearOfReservedCurves(
  point: TreePoint,
  index: CurveSpatialIndex,
  minimumDistance: number,
): boolean {
  const [cellX, cellY, cellZ] = spatialCell(point, index.cellSize);
  const cellRange = Math.ceil(minimumDistance / index.cellSize);
  for (let x = cellX - cellRange; x <= cellX + cellRange; x += 1) {
    for (let y = cellY - cellRange; y <= cellY + cellRange; y += 1) {
      for (let z = cellZ - cellRange; z <= cellZ + cellRange; z += 1) {
        const nearby = index.cells.get(spatialKey(x, y, z)) ?? [];
        if (nearby.some((reserved) => squaredDistance(point, reserved) < minimumDistance ** 2)) {
          return false;
        }
      }
    }
  }
  return true;
}

function isClearOfReservedCurves(
  curve: CurvePoints,
  index: CurveSpatialIndex,
  minimumDistance: number,
): boolean {
  return COLLISION_SAMPLE_POINTS.every((sample) =>
    isPointClearOfReservedCurves(cubicPoint(curve, sample), index, minimumDistance),
  );
}

function findClearAnchor(
  parentCurve: CurvePoints,
  preferredProgress: number,
  index: CurveSpatialIndex,
  minimumDistance: number,
): TreePoint {
  for (let attempt = 0; attempt < 17; attempt += 1) {
    const direction = attempt === 0 ? 0 : attempt % 2 === 0 ? -1 : 1;
    const offset = direction * Math.ceil(attempt / 2) * 0.035;
    const candidate = cubicPoint(parentCurve, Math.max(0.14, Math.min(0.92, preferredProgress + offset)));
    if (isPointClearOfReservedCurves(candidate, index, minimumDistance)) return candidate;
  }
  return cubicPoint(parentCurve, preferredProgress);
}

function reserveCurve(curve: CurvePoints, index: CurveSpatialIndex): void {
  COLLISION_SAMPLE_POINTS.forEach((sample) => {
    const point = cubicPoint(curve, sample);
    const [x, y, z] = spatialCell(point, index.cellSize);
    const key = spatialKey(x, y, z);
    const points = index.cells.get(key) ?? [];
    points.push(point);
    index.cells.set(key, points);
  });
}

function buildSeparatedCurve({
  start,
  axis,
  side,
  seed,
  siblingIndex,
  siblingCount,
  existing,
  occupied,
  minimumDistance,
  forwardBase,
  lateralSpacing,
  riseBase,
}: {
  start: TreePoint;
  axis: TreePoint;
  side: TreePoint;
  seed: string;
  siblingIndex: number;
  siblingCount: number;
  existing: readonly CurvePoints[];
  occupied?: CurveSpatialIndex;
  minimumDistance: number;
  forwardBase: number;
  lateralSpacing: number;
  riseBase: number;
}): { end: TreePoint; curve: CurvePoints } {
  const centered = siblingIndex - (siblingCount - 1) / 2;
  // A category can contain dozens of products, but their anchors are already
  // distributed along the parent curve. Compress only the lateral baseline
  // for dense sets; otherwise a linear sibling index creates needlessly long
  // fan-shaped twigs before collision avoidance even begins.
  const compactCentered =
    siblingCount > 8 ? centered / Math.sqrt(siblingCount) : centered;

  for (let attempt = 0; attempt < 56; attempt += 1) {
    const ring = Math.floor(attempt / 14);
    const stagger = (attempt % 14) - 6.5;
    const end = pointAlongDirection(
      start,
      axis,
      side,
      forwardBase + ring * 0.7 + stableUnit(`${seed}:forward`) * 0.45,
      compactCentered * lateralSpacing + stagger * 0.56,
      riseBase + ring * 0.38 + (attempt % 4) * 0.2,
    );
    const curve = risingCurve(start, end, `${seed}:${attempt}`, 0.16);
    if (
      curvesHaveClearance(curve, existing, minimumDistance) &&
      (!occupied || isClearOfReservedCurves(curve, occupied, minimumDistance))
    ) {
      return { end, curve };
    }
  }

  // A deterministic last-resort lane. Unlike the old fallback, it still runs
  // the same curve-clearance check, so a crowded category never silently
  // reintroduces crossed twigs.
  for (let escape = 0; escape < 96; escape += 1) {
    const isTwig = forwardBase < 8;
    const end = pointAlongDirection(
      start,
      axis,
      side,
      // Sibling identity is handled by the lateral lane. Adding it to the
      // forward distance was the source of the extreme, ray-like branches.
      isTwig ? forwardBase + 4 + Math.floor(escape / 12) * 1.2 : forwardBase + 18 + escape * 2.2,
      isTwig
        ? Math.max(-8, Math.min(8, compactCentered * lateralSpacing * 0.85)) +
          ((escape % 8) - 3.5) * 2.4
        : compactCentered * lateralSpacing * 1.8 + ((escape % 8) - 3.5) * 2.4,
      isTwig ? riseBase + 1.6 + Math.floor(escape / 12) * 0.45 : riseBase + 12 + Math.floor(escape / 8) * 2.1,
    );
    const curve = risingCurve(start, end, `${seed}:escape:${escape}`, 0.1);
    if (
      curvesHaveClearance(curve, existing, minimumDistance) &&
      (!occupied || isClearOfReservedCurves(curve, occupied, minimumDistance))
    ) {
      return { end, curve };
    }
  }

  // This only handles malformed duplicate anchors. Cap it to the same compact
  // visual envelope as normal twigs; a renderer should never receive a 100+
  // unit emergency ray.
  const end = pointAlongDirection(
    start,
    axis,
    side,
    forwardBase + 6,
    Math.max(-7, Math.min(7, compactCentered * lateralSpacing * 1.6)),
    riseBase + 3.5,
  );
  return { end, curve: risingCurve(start, end, `${seed}:isolated`, 0) };
}

function squaredDistance(left: TreePoint, right: TreePoint): number {
  return (
    (left[0] - right[0]) ** 2 +
    (left[1] - right[1]) ** 2 +
    (left[2] - right[2]) ** 2
  );
}

/**
 * Builds the imported topology exactly as `root → imported trunk → imported
 * category → product`. ProductPlacement.position is always the final point of
 * its twig, which is the binding invariant used by rendering and tests.
 */
export function buildDynamicTreeLayout(
  inputEvents: readonly Event[],
  importedTrunks: readonly DynamicTrunkInfo[],
): TreeLayout {
  const events = orderedUniqueEvents(inputEvents);
  const trunks = importedTrunks.filter(
    (trunk) => trunk.id && trunk.name && trunk.color,
  );
  const owners = resolveOwners(events, trunks);
  const branches: TreeBranchDescriptor[] = [];
  const placements: ProductPlacement[] = [];
  // These reservations contain sampled geometry, not only endpoints. That is
  // the key distinction which prevents two visually separate node positions
  // from still producing crossed branch curves between them.
  const groupCurves: CurvePoints[] = [];
  const occupiedTwigIndex = createCurveSpatialIndex(0.7);
  const rootPoints: [TreePoint, TreePoint, TreePoint, TreePoint] = [
    [0, 0, -14],
    [-0.55, 0.25, -6.8],
    [0.45, -0.15, 1.9],
    [0, 0, 10],
  ];

  branches.push({
    id: 'root',
    kind: 'root',
    depth: 0,
    label: 'AI 生命树',
    points: rootPoints,
    start_radius: 3.9,
    end_radius: 2.8,
    label_position: [0, -2.5, 0.5],
    descendant_event_ids: events.map((event) => event.id),
    visual_color: '#36A468',
  });

  trunks.forEach((trunk, trunkIndex) => {
    const direction = radialDirection(trunkIndex, trunks.length);
    const trunkEvents = events.filter(
      (event) => owners.get(event.id)?.trunk.id === trunk.id,
    );
    const trunkEnd = branchEnd(rootPoints[3], direction, 25, 0, 17);
    const trunkCurve = risingCurve(rootPoints[3], trunkEnd, `trunk:${trunk.id}`, 0.45);
    const trunkId = `trunk:${trunk.id}`;

    branches.push({
      id: trunkId,
      parent_id: 'root',
      kind: 'modality',
      depth: 1,
      label: trunk.name,
      trunk: trunkEvents[0]?.trunk ?? 'other',
      trunk_id: trunk.id,
      visual_color: trunk.color,
      points: trunkCurve,
      start_radius: 2.45,
      end_radius: 1.5,
      label_position: add(cubicPoint(trunkCurve, 0.56), [0, 0, 0.9]),
      descendant_event_ids: trunkEvents.map((event) => event.id),
    });

    const categories = (trunk.categories ?? [])
      .map((category) => ({
        category,
        events: trunkEvents.filter(
          (event) => owners.get(event.id)?.category.id === category.id,
        ),
      }))
      .filter(({ events: categoryEvents }) => categoryEvents.length > 0);

    categories.forEach(({ category, events: categoryEvents }, categoryIndex) => {
      const ratio = categories.length <= 1 ? 0.5 : categoryIndex / (categories.length - 1);
      // Category attachment points are deliberately spread along the primary
      // trunk. Starting every category at the same endpoint is what created
      // the previous fountain-shaped fan.
      const groupStart = cubicPoint(trunkCurve, 0.18 + ratio * 0.66);
      const groupId = `group:${trunk.id}:${category.id}`;
      const groupDirection = threeDimensionalDirection(
        direction,
        categoryIndex,
        categories.length,
        groupId,
      );
      const { curve: groupCurve } = buildSeparatedCurve({
        start: groupStart,
        axis: groupDirection.axis,
        side: groupDirection.side,
        seed: groupId,
        siblingIndex: categoryIndex,
        siblingCount: categories.length,
        existing: groupCurves,
        occupied: occupiedTwigIndex,
        // Keep a visible gap beyond geometric non-intersection so sibling
        // categories read as distinct branches instead of almost-touching.
        minimumDistance: 1.7,
        forwardBase: 11.5,
        lateralSpacing: 3.85,
        riseBase: 6.6 + ratio * 2.8,
      });
      groupCurves.push(groupCurve);
      const categoryTwigCurves: CurvePoints[] = [];

      branches.push({
        id: groupId,
        parent_id: trunkId,
        kind: 'group',
        depth: 2,
        label: category.name,
        trunk: categoryEvents[0]?.trunk ?? 'other',
        trunk_id: trunk.id,
        visual_color: trunk.color,
        group_id: category.id,
        points: groupCurve,
        start_radius: 1.08,
        end_radius: 0.56,
        label_position: add(cubicPoint(groupCurve, 0.67), [0, 0, 0.58]),
        descendant_event_ids: categoryEvents.map((event) => event.id),
      });

      categoryEvents.forEach((event, eventIndex) => {
        const progress =
          categoryEvents.length <= 1
            ? 0.62
            : 0.26 + (eventIndex / (categoryEvents.length - 1)) * 0.58;
        const preferredAnchorProgress = Math.min(
          0.9,
          progress + (stableUnit(`${event.id}:anchor`) - 0.5) * 0.06,
        );
        // If a previous category's leaf passes near this attachment point,
        // slide the attachment a little along its own parent instead of making
        // the new twig excessively long.
        const anchor = findClearAnchor(
          groupCurve,
          preferredAnchorProgress,
          occupiedTwigIndex,
          1.05,
        );
        // Every product gets its own lane inside its category cone. The curve
        // reservation test covers the full Bézier path, so sibling twigs can
        // neither cross one another nor cut through an earlier category.
        const twigId = `product:${event.id}`;
        const productDirection = childDirection(
          groupDirection.axis,
          groupDirection.side,
          eventIndex,
          categoryEvents.length,
          `${groupId}:${event.id}`,
        );
        const { end: position, curve: twigCurve } = buildSeparatedCurve({
          start: anchor,
          axis: productDirection.axis,
          side: productDirection.side,
          seed: twigId,
          siblingIndex: eventIndex,
          siblingCount: categoryEvents.length,
          // Category cones are separated by their parent group corridors. At
          // this depth only sibling twigs need pairwise checks; checking every
          // leaf against the whole tree makes a 187-node import quadratic.
          existing: categoryTwigCurves,
          occupied: occupiedTwigIndex,
          // This is deliberately wider than the twig radius. A small visual
          // buffer prevents the "just barely avoided" look at oblique angles.
          minimumDistance: 1.05,
          forwardBase: 4.8,
          lateralSpacing: 2.35,
          riseBase: 3.1,
        });
        categoryTwigCurves.push(twigCurve);
        reserveCurve(twigCurve, occupiedTwigIndex);
        branches.push({
          id: twigId,
          parent_id: groupId,
          kind: 'twig',
          depth: 4,
          label: '',
          trunk: event.trunk,
          trunk_id: trunk.id,
          visual_color: trunk.color,
          group_id: category.id,
          concept: category.name,
          points: twigCurve,
          start_radius: 0.2,
          end_radius: 0.07,
          label_position: cubicPoint(twigCurve, 0.5),
          descendant_event_ids: [event.id],
        });
        placements.push({
          event_id: event.id,
          branch_id: twigId,
          trunk: event.trunk,
          trunk_id: trunk.id,
          visual_color: trunk.color,
          position,
          anchor,
          rank: eventIndex,
        });
      });
    });
  });

  return {
    branches,
    placements,
    center: [0, 0, 20],
    root_top: rootPoints[3],
  };
}

export function selectVisibleDynamicProducts({
  events,
  layout,
  detailLevel,
  focus,
  selectedEventId,
  maxNodes,
}: DynamicProductSelectionOptions): Event[] {
  const placementById = new Map(
    layout.placements.map((placement) => [placement.event_id, placement]),
  );
  const candidates = orderedUniqueEvents(events).filter((event) =>
    placementById.has(event.id),
  );
  const limit = maxNodes === 0 ? candidates.length : maxNodes ?? DYNAMIC_PRODUCT_LIMITS[detailLevel];
  if (candidates.length <= limit) return candidates;

  const selected: Event[] = [];
  const ids = new Set<string>();
  const add = (event?: Event) => {
    if (event && !ids.has(event.id) && selected.length < limit) {
      selected.push(event);
      ids.add(event.id);
    }
  };
  add(candidates.find((event) => event.id === selectedEventId));

  const milestoneScore: Record<Event['milestone_level'], number> = {
    S: 100,
    A: 80,
    B: 60,
    C: 40,
    D: 20,
  };
  const score = (event: Event) => milestoneScore[event.milestone_level] + event.importance;
  const byImportance = [...candidates].sort(
    (left, right) => score(right) - score(left) || left.id.localeCompare(right.id),
  );
  const representedTrunks = new Set<string>();
  byImportance.forEach((event) => {
    const placement = placementById.get(event.id);
    if (placement && !representedTrunks.has(placement.trunk_id ?? event.trunk)) {
      representedTrunks.add(placement.trunk_id ?? event.trunk);
      add(event);
    }
  });
  byImportance.forEach((event) => add(event));

  return selected.sort((left, right) => {
    const leftDistance = squaredDistance(placementById.get(left.id)?.position ?? focus, focus);
    const rightDistance = squaredDistance(placementById.get(right.id)?.position ?? focus, focus);
    return leftDistance - rightDistance || left.id.localeCompare(right.id);
  });
}

export function dynamicProductPlacementMap(
  layout: TreeLayout,
): Map<string, ProductPlacement> {
  return new Map(layout.placements.map((placement) => [placement.event_id, placement]));
}
