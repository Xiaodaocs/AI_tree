import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';

import type { TreeBranchDescriptor } from '@/types/tree';

import { createTaperedTubeGeometry } from './TaperedBranch';

describe('createTaperedTubeGeometry', () => {
  it('侧壁三角形朝外，顶点法线与面法线方向一致', () => {
    const points: TreeBranchDescriptor['points'] = [
      [0, 0, 0],
      [1, 0.3, 2],
      [2, -0.2, 4],
      [3, 0, 6],
    ];
    const geometry = createTaperedTubeGeometry(points, 1, 0.4, 12, 8);
    const index = geometry.index;
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    expect(index).not.toBeNull();

    const triangle = [0, 1, 2].map((offset) =>
      index!.getX(offset),
    );
    const vertices = triangle.map((vertexIndex) =>
      new Vector3().fromBufferAttribute(position, vertexIndex),
    );
    const faceNormal = vertices[1]
      .clone()
      .sub(vertices[0])
      .cross(vertices[2].clone().sub(vertices[0]))
      .normalize();
    const averageNormal = triangle
      .map((vertexIndex) =>
        new Vector3().fromBufferAttribute(normal, vertexIndex),
      )
      .reduce((total, value) => total.add(value), new Vector3())
      .normalize();

    expect(faceNormal.dot(averageNormal)).toBeGreaterThan(0.9);
    geometry.dispose();
  });
});

