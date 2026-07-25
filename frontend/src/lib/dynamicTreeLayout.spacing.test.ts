import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildDynamicTreeLayout } from './dynamicTreeLayout';
import { parseProjectFile } from './projectFile';

function pointOnCurve(points: readonly [number, number, number][], t: number): [number, number, number] {
  const [p0, p1, p2, p3] = points;
  const inverse = 1 - t;
  return [
    inverse ** 3 * p0[0] + 3 * inverse ** 2 * t * p1[0] + 3 * inverse * t ** 2 * p2[0] + t ** 3 * p3[0],
    inverse ** 3 * p0[1] + 3 * inverse ** 2 * t * p1[1] + 3 * inverse * t ** 2 * p2[1] + t ** 3 * p3[1],
    inverse ** 3 * p0[2] + 3 * inverse ** 2 * t * p1[2] + 3 * inverse * t ** 2 * p2[2] + t ** 3 * p3[2],
  ];
}

function closestSampleDistance(
  left: readonly [number, number, number][],
  right: readonly [number, number, number][],
): number {
  let closest = Number.POSITIVE_INFINITY;
  for (let leftIndex = 0; leftIndex < 10; leftIndex += 1) {
    for (let rightIndex = 0; rightIndex < 10; rightIndex += 1) {
      const a = pointOnCurve(left, 0.1 + leftIndex * 0.08);
      const b = pointOnCurve(right, 0.1 + rightIndex * 0.08);
      closest = Math.min(closest, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
  }
  return closest;
}

function endpointDistance(points: readonly [number, number, number][]): number {
  const start = points[0];
  const end = points.at(-1)!;
  return Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
}

describe('dynamic branch spacing', () => {
  it('assigns non-overlapping 3D corridors to every sibling category and twig', () => {
    const fixture = parseProjectFile(
      readFileSync(resolve(process.cwd(), '..', 'ai-tree-3d(1).aitree.json'), 'utf8'),
    );
    const layout = buildDynamicTreeLayout(fixture.nodes, fixture.trunks ?? []);

    const assertSiblingClearance = (kind: 'group' | 'twig', minimumDistance: number) => {
      const byParent = new Map<string, typeof layout.branches>();
      layout.branches
        .filter((branch) => branch.kind === kind && branch.parent_id)
        .forEach((branch) => {
          const siblings = byParent.get(branch.parent_id!) ?? [];
          siblings.push(branch);
          byParent.set(branch.parent_id!, siblings);
        });

      byParent.forEach((siblings, parentId) => {
        for (let leftIndex = 0; leftIndex < siblings.length; leftIndex += 1) {
          for (let rightIndex = leftIndex + 1; rightIndex < siblings.length; rightIndex += 1) {
            expect(
              closestSampleDistance(siblings[leftIndex].points, siblings[rightIndex].points),
              `${kind} branches under ${parentId} overlap`,
            ).toBeGreaterThanOrEqual(minimumDistance);
          }
        }
      });
    };

    assertSiblingClearance('group', 1.2);

    assertSiblingClearance('twig', 0.3);

    const twigs = layout.branches.filter((branch) => branch.kind === 'twig');

    // Collision avoidance must not turn a compact tree into long escape rays.
    // The limits are generous enough for the 187-node fixture while rejecting
    // the former 18+ unit fallback lane.
    expect(Math.max(...twigs.map((twig) => endpointDistance(twig.points)))).toBeLessThan(16);
  });
});
