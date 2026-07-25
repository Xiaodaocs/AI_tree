import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  applyTreeSocketUpdate,
  fetchTreeData,
  getApiBaseUrl,
  getTreeApiUrl,
  getWebSocketUrl,
  normalizeTreeResponse,
  normalizeTreeSocketMessage,
} from './api';
import { normalizeFilterOptions } from './filterDefinitions';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('normalizeTreeResponse', () => {
  it('兼容裸响应、节点 camelCase 字段和三套关系字段', () => {
    const result = normalizeTreeResponse({
      nodes: [
        {
          id: 'model-1',
          title: 'Model One',
          date: '2025-01-02T10:00:00Z',
          trunk: 'LLM',
          openSource: true,
          country: 'USA',
          architecture: 'Mixture of Experts',
          coreTechs: ['RLHF', '数学推理'],
          importance: 9.2,
          milestoneLevel: 's',
          isNew: true,
          relatedCount: '3',
          position: ['1', 2, 3],
        },
        {
          id: 'model-2',
          title: 'Model Two',
          date: '2025-02-01',
          trunk: 'video',
          architecture: 'DiT',
        },
      ],
      connections: [
        {
          id: 'one',
          source_id: 'model-1',
          target_id: 'model-2',
          relation_type: 'tech_support',
          strength: 2,
        },
        {
          id: 'two',
          source_event_id: 'model-2',
          target_event_id: 'model-1',
          relation_type: 'competition',
          strength: -1,
        },
        {
          id: 'three',
          sourceId: 'model-1',
          targetId: 'model-2',
          relationType: 'co-evolution',
          strength: 0.6,
        },
      ],
      generated_at: '2025-02-01T00:00:00Z',
    });

    expect(result.nodes).toHaveLength(2);
    expect(result.nodes[0]).toMatchObject({
      trunk: 'text',
      open_source: 'open',
      country: 'us',
      architecture: 'MoE混合专家',
      core_techs: ['RLHF对齐', '数学推理增强'],
      milestone_level: 'S',
      is_new: true,
      related_count: 3,
      position: [1, 2, 3],
    });
    expect(result.nodes[1].architecture).toBe('Diffusion');
    expect(result.connections.map((item) => item.relation_type)).toEqual([
      'tech_support',
      'competition',
      'co_evolution',
    ]);
    expect(result.connections.map((item) => item.strength)).toEqual([1, 0, 0.6]);
  });

  it('兼容统一响应外壳并对缺省、非法字段使用安全默认值', () => {
    const result = normalizeTreeResponse({
      success: true,
      data: {
        nodes: [
          {
            id: '',
            title: null,
            date: 'not-a-date',
            trunk: 'unknown',
            architecture: 'unknown',
            importance: Number.POSITIVE_INFINITY,
            position: [1, 'bad', 3],
            shape: 'bad-shape',
          },
          'invalid-node',
        ],
        connections: [
          { source_id: 'same', target_id: 'same' },
          { source_id: null, target_id: 'missing' },
        ],
      },
    });

    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0]).toMatchObject({
      id: 'event-1',
      title: '未命名事件',
      date: '1970-01-01',
      trunk: 'other',
      architecture: 'other',
      importance: 5,
      shape: 'sphere',
    });
    expect(result.connections).toEqual([]);
    expect(Number.isNaN(Date.parse(result.generated_at))).toBe(false);
  });

  it('归一化来源别名与 snake/camel taxonomy，不接受危险链接或非法分类', () => {
    const result = normalizeTreeResponse({
      nodes: [
        {
          id: 'taxonomy-node',
          title: 'Taxonomy Node',
          trunk: 'LLM',
          source_url: '',
          sourceUrl: 'javascript:alert(1)',
          url: 'https://example.com/source',
          taxonomy_concepts: ['RMSNorm', 'RMSNorm'],
          taxonomy: {
            rawConcepts: ['MoE混合专家'],
            paths: [
              {
                modality: 'LLM',
                groupId: 'architecture',
                concept: 'MoE混合专家',
              },
              {
                group_id: 'invented-group',
                concept: '非法分类',
              },
            ],
            primaryPath: {
              modality: 'LLM',
              groupId: 'architecture',
              concept: 'MoE混合专家',
            },
          },
        },
      ],
      connections: [],
    });
    const event = result.nodes[0];

    expect(event.source_url).toBe('https://example.com/source');
    expect(event.url).toBe('https://example.com/source');
    expect(event.taxonomy_concepts).toEqual([
      'MoE混合专家',
      'RMSNorm',
    ]);
    expect(event.taxonomy?.paths).toEqual([
      expect.objectContaining({
        modality: 'text',
        group_id: 'architecture',
        concept: 'MoE混合专家',
        is_primary: true,
      }),
    ]);
    expect(event.taxonomy?.primary_path).toMatchObject({
      modality: 'text',
      group_id: 'architecture',
      concept: 'MoE混合专家',
    });
  });
});

describe('filter option normalization', () => {
  it('同时接受字符串数组与富对象，并按维度静态回退', () => {
    const result = normalizeFilterOptions({
      trunk: ['LLM', { value: 'image', label: '视觉图像', color: '#123456' }],
      open_source: [],
      country: [{ id: 'CN', name: '中国区' }],
      architecture: ['MoE', 'SSM'],
      coreTechs: ['代码专项', { value: 'unknown-tech', label: '非法值' }],
    });

    expect(result.trunk).toEqual([
      expect.objectContaining({ value: 'text', label: '文本' }),
      expect.objectContaining({
        value: 'image',
        label: '视觉图像',
        color: '#123456',
      }),
    ]);
    expect(result.open_source).toHaveLength(3);
    expect(result.country).toEqual([
      expect.objectContaining({ value: 'china', label: '中国区' }),
    ]);
    expect(result.architecture.map((option) => option.value)).toEqual([
      'MoE混合专家',
      'SSM/Mamba',
    ]);
    expect(result.core_techs.map((option) => option.value)).toEqual([
      '代码专项微调',
    ]);
  });
});

describe('API request boundary', () => {
  it('首次失败后重试一次，并接受裸 TreeResponse', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValueOnce(
        jsonResponse({
          nodes: [{ id: 'one', title: 'One', date: '2025-01-01' }],
          connections: [],
          generated_at: '2025-01-01T00:00:00Z',
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchTreeData({ timeoutMs: 100 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.source).toBe('api');
    expect(result.nodes[0].id).toBe('one');
  });

  it('两次请求均失败时返回独立的演示数据和 warning', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const result = await fetchTreeData({ timeoutMs: 100 });

    expect(result.source).toBe('demo');
    expect(result.warning).toContain('offline');
    expect(result.nodes).toHaveLength(51);
    // llm-tree.html 的 RAW/SBC 没有定义产品间连线，离线数据不能猜测关系。
    expect(result.connections).toEqual([]);
  });

  it('外部 AbortSignal 会立即取消，内部超时则安全降级', async () => {
    const abortedController = new AbortController();
    abortedController.abort();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      fetchTreeData({ signal: abortedController.signal }),
    ).rejects.toBeDefined();
    expect(fetchMock).not.toHaveBeenCalled();

    vi.stubGlobal(
      'fetch',
      vi.fn((_url: unknown, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => reject(new DOMException('aborted', 'AbortError')),
            { once: true },
          );
        });
      }),
    );
    const timedOut = await fetchTreeData({ timeoutMs: 5, retries: 0 });
    expect(timedOut.source).toBe('demo');
    expect(timedOut.warning).toContain('超时');
  });

  it('支持两种 API 环境变量并从 API 路径推导 WebSocket', () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    vi.stubEnv(
      'NEXT_PUBLIC_API_BASE_URL',
      'https://example.com/backend/api/v1',
    );

    expect(getApiBaseUrl()).toBe('https://example.com/backend/api/v1');
    expect(getTreeApiUrl()).toBe(
      'https://example.com/backend/api/v1/tree',
    );
    expect(getWebSocketUrl()).toBe(
      'wss://example.com/backend/ws/tree',
    );

    vi.stubEnv('NEXT_PUBLIC_WS_URL', 'ws://socket.example.test/custom');
    expect(getWebSocketUrl()).toBe('ws://socket.example.test/custom');
  });
});

describe('WebSocket normalization', () => {
  it('解开 channel envelope，并在重复增量中按节点和关系去重', () => {
    const first = normalizeTreeSocketMessage(
      JSON.stringify({
        channel: 'tree',
        data: {
          type: 'new_nodes',
          nodes: [{ id: 'one', title: 'One', date: '2025-01-01' }],
          connections: [
            {
              id: 'edge-1',
              sourceId: 'one',
              targetId: 'two',
              relationType: 'derivation',
            },
          ],
        },
      }),
    );
    const second = normalizeTreeSocketMessage({
      type: 'new_nodes',
      data: {
        nodes: [{ id: 'one', title: 'One updated', date: '2025-01-01' }],
        connections: [
          {
            id: 'edge-2',
            source_event_id: 'one',
            target_event_id: 'two',
            relation_type: 'derivation',
          },
        ],
      },
    });

    expect(first?.kind).toBe('merge');
    expect(second?.kind).toBe('merge');
    const afterFirst = first
      ? applyTreeSocketUpdate(undefined, first)
      : undefined;
    const afterSecond = second
      ? applyTreeSocketUpdate(afterFirst, second)
      : undefined;

    expect(afterSecond?.nodes).toHaveLength(1);
    expect(afterSecond?.nodes[0].title).toBe('One updated');
    expect(afterSecond?.connections).toHaveLength(1);
  });

  it('布局信号无负载时要求 refetch', () => {
    expect(
      normalizeTreeSocketMessage({
        channel: 'tree',
        data: { type: 'layout_updated' },
      }),
    ).toMatchObject({ kind: 'refetch' });
  });
});
