import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseProjectFile, serializeProjectFile } from './projectFile';
import { parseTreeFile } from './treeFile';

describe('dynamic project file round trip', () => {
  it('keeps imported trunk definitions and category memberships on export', () => {
    const fixturePath = resolve(process.cwd(), '..', 'ai-tree-3d(1).aitree.json');
    const source = parseTreeFile(readFileSync(fixturePath, 'utf8'));

    const exported = serializeProjectFile({
      nodes: source.nodes,
      connections: source.connections,
      trunks: source.trunks,
      generatedAt: source.generated_at,
    });
    const restored = parseProjectFile(exported);

    expect(restored.format).toBe('dynamic');
    expect(restored.nodes).toHaveLength(source.nodes.length);
    expect(restored.trunks?.map((trunk) => trunk.name)).toEqual(
      source.trunks?.map((trunk) => trunk.name),
    );
    expect(restored.trunks?.flatMap((trunk) => trunk.categories ?? []).flatMap((category) => category.eventIds))
      .toHaveLength(source.nodes.length);
  });
});
