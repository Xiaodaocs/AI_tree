import { describe, expect, it } from 'vitest';

import { DEMO_EVENTS } from './mockData';
import {
  REFERENCE_PRODUCTS,
  TAXONOMY_PATCHES,
  TECHNOLOGY_TAXONOMY,
  resolveEventTaxonomy,
  taxonomyGroupForConcept,
} from './referenceTaxonomy';

describe('llm-tree reference taxonomy', () => {
  it('完整保留 12 组、96 个 SBC 概念和 51 个参考产品', () => {
    expect(TECHNOLOGY_TAXONOMY).toHaveLength(12);
    expect(
      TECHNOLOGY_TAXONOMY.reduce(
        (total, group) => total + group.concepts.length,
        0,
      ),
    ).toBe(96);
    expect(REFERENCE_PRODUCTS).toHaveLength(51);
    expect(
      Object.fromEntries(
        ['text', 'image', 'video', 'other'].map((trunk) => [
          trunk,
          REFERENCE_PRODUCTS.filter((product) => product.trunk === trunk)
            .length,
        ]),
      ),
    ).toEqual({ text: 26, image: 9, video: 8, other: 8 });
    expect(REFERENCE_PRODUCTS[0]).toMatchObject({
      name: 'ChatGPT',
      version: 'GPT-4o',
      monthly_active_millions: 300,
      parameters: '~1.8T MoE',
    });
    expect(REFERENCE_PRODUCTS.at(-1)).toMatchObject({
      name: 'NLLB',
      version: '200',
      monthly_active_millions: 0,
      parameters: null,
    });
  });

  it('十个 RAW 孤儿概念通过显式补丁落回原有分类', () => {
    expect(Object.keys(TAXONOMY_PATCHES)).toHaveLength(10);
    expect(taxonomyGroupForConcept('强化学习')).toBe(
      'training-alignment',
    );
    expect(taxonomyGroupForConcept('335K上下文')).toBe(
      'reasoning-context',
    );
    expect(taxonomyGroupForConcept('未知后端标签')).toBeNull();
  });

  it('参考产品使用 RAW 首个有效概念作为唯一主路径', () => {
    const gpt = DEMO_EVENTS.find((event) => event.id === 'llm-text-01');
    expect(gpt).toBeDefined();
    const taxonomy = resolveEventTaxonomy(gpt!);

    expect(taxonomy.version).toBe('llm-tree-2026-07');
    expect(taxonomy.raw_concepts).toContain('MoE混合专家');
    expect(taxonomy.primary_path).toMatchObject({
      modality: 'text',
      group_id: 'architecture',
      concept: 'MoE混合专家',
      is_primary: true,
    });
    expect(taxonomy.paths.filter((path) => path.is_primary)).toHaveLength(1);
  });

  it('内置事件逐条来自 RAW，不混入旧演示产品', () => {
    expect(DEMO_EVENTS).toHaveLength(REFERENCE_PRODUCTS.length);
    DEMO_EVENTS.forEach((event, index) => {
      const product = REFERENCE_PRODUCTS[index];
      expect(event.title).toBe(product.name);
      expect(event.version).toBe(product.version);
      expect(event.taxonomy_concepts).toEqual(product.concepts);
      expect(event.metadata?.user_count).toBe(
        product.monthly_active_millions,
      );
      expect(event.metadata?.parameters).toBe(
        product.parameters ?? undefined,
      );
      expect(event.source).toBe('llm-tree.html 源码 RAW');
    });
    expect(
      DEMO_EVENTS.some((event) => event.title.includes('GPT-4 发布')),
    ).toBe(false);
  });

  it('未知后端概念被保留为原始信息，但不会创建第十三类', () => {
    const base = DEMO_EVENTS[0];
    const taxonomy = resolveEventTaxonomy({
      ...base,
      taxonomy_concepts: ['后端实验架构'],
    });

    expect(taxonomy.raw_concepts).toEqual(['后端实验架构']);
    expect(
      taxonomy.paths.some((path) => path.concept === '后端实验架构'),
    ).toBe(false);
    expect(taxonomy.primary_path).toBeDefined();
  });
});
