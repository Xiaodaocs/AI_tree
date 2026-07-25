import type {
  Architecture,
  CoreTech,
  Event,
  MilestoneLevel,
} from '@/types/event';
import type { Connection, TreeResponse } from '@/types/tree';

import { computeNodeSize, TRUNK_COLORS } from './colors';
import {
  REFERENCE_PRODUCTS,
  type ReferenceProduct,
} from './referenceTaxonomy';

const SOURCE_SNAPSHOT_DATE = '2026-07-01';

function includesAny(
  concepts: readonly string[],
  candidates: readonly string[],
): boolean {
  return candidates.some((candidate) => concepts.includes(candidate));
}

/**
 * 筛选器仍使用前端的粗粒度枚举，但每一项都只由 RAW 概念推导，
 * 不补充网页源码中没有出现的模型架构事实。
 */
function architectureFromProduct(
  product: ReferenceProduct,
): Architecture {
  if (product.concepts.includes('MoE混合专家')) return 'MoE混合专家';
  if (
    includesAny(product.concepts, [
      '扩散模型',
      'Diffusion Transformer',
      'Flow Matching流匹配',
      'DiT',
      '自回归+扩散',
      '音频扩散',
    ])
  ) {
    return 'Diffusion';
  }
  if (
    includesAny(product.concepts, [
      '编码器-解码器',
      '编码器-解码器注意力',
    ])
  ) {
    return 'Encoder-Decoder';
  }
  return 'other';
}

function coreTechsFromConcepts(
  concepts: readonly string[],
): CoreTech[] {
  const result: CoreTech[] = [];
  const add = (value: CoreTech, candidates: readonly string[]) => {
    if (includesAny(concepts, candidates)) result.push(value);
  };

  add('RLHF对齐', [
    'RLHF',
    'PPO',
    'DPO',
    'GRPO',
    '宪法AI',
    '纯RL训练',
    'SFT+RLAIF',
    '过程奖励模型PRM',
  ]);
  add('超长上下文', [
    '16K上下文',
    '128K上下文',
    '200K上下文',
    '335K上下文',
    '1M上下文',
    '4M上下文',
  ]);
  add('知识增强', [
    'RAG检索增强',
    '知识增强预训练',
    '知识增强',
    '知识蒸馏',
  ]);
  add('视觉跨模态', [
    '多模态',
    '多模态理解',
    '视觉理解',
    '文生图',
    '图生图',
    '文生视频',
    '图生视频',
  ]);
  add('实时联网', ['实时联网']);
  add('Agent原生', [
    'Agentic AI',
    '工具调用',
    '终端集成',
    'IDE集成',
    '多文件编辑',
    '上下文感知',
  ]);
  add('代码专项微调', ['代码生成', '代码补全']);
  add('数学推理增强', [
    '思维链CoT',
    '推理时间扩展',
    '纯RL训练',
    '过程奖励模型PRM',
  ]);
  add('扩散生成', [
    '扩散模型',
    'Diffusion Transformer',
    'Flow Matching流匹配',
    'DiT',
    '自回归+扩散',
    '音频扩散',
  ]);
  add('视频时序建模', [
    '时空注意力',
    '时空Patch',
    '因果卷积',
    '3D-VAE',
    '运动控制',
    '视频编辑',
  ]);
  add('语音原生融合', [
    '音频扩散',
    '文生音乐',
    'TTS语音合成',
    '声音克隆',
    '零样本克隆',
    '流式合成',
    '高保真音频',
  ]);
  add('轻量化注意力', [
    'GQA分组查询',
    '滑动窗口注意力',
    '多头潜在注意力MLA',
    '线性注意力',
  ]);

  return [...new Set(result)];
}

function importanceFromMonthlyActive(
  monthlyActiveMillions: number,
): number {
  if (monthlyActiveMillions <= 0) return 1;
  const normalized = Math.min(
    1,
    Math.sqrt(monthlyActiveMillions / 300),
  );
  return Number((1 + normalized * 9).toFixed(2));
}

function milestoneFromMonthlyActive(
  monthlyActiveMillions: number,
): MilestoneLevel {
  if (monthlyActiveMillions >= 180) return 'S';
  if (monthlyActiveMillions >= 80) return 'A';
  if (monthlyActiveMillions >= 20) return 'B';
  if (monthlyActiveMillions >= 5) return 'C';
  return 'D';
}

function formatMonthlyActive(monthlyActiveMillions: number): string {
  if (monthlyActiveMillions <= 0) return '源码未提供';
  if (monthlyActiveMillions >= 1) return `${monthlyActiveMillions}M`;
  return `${Math.round(monthlyActiveMillions * 1000)}K`;
}

function productSummary(product: ReferenceProduct): string {
  const parameters = product.parameters ?? '源码未提供';
  return [
    `版本：${product.version}`,
    `参数：${parameters}`,
    `月活：${formatMonthlyActive(product.monthly_active_millions)}`,
    `技术：${product.concepts.join('、')}`,
  ].join('；');
}

function sharedConceptCount(product: ReferenceProduct): number {
  return REFERENCE_PRODUCTS.filter(
    (candidate) =>
      candidate !== product &&
      candidate.concepts.some((concept) =>
        product.concepts.includes(concept),
      ),
  ).length;
}

function makeSourceEvent(
  product: ReferenceProduct,
  index: number,
): Event {
  const importance = importanceFromMonthlyActive(
    product.monthly_active_millions,
  );
  const milestoneLevel = milestoneFromMonthlyActive(
    product.monthly_active_millions,
  );

  return {
    id: `llm-${product.trunk}-${String(index + 1).padStart(2, '0')}`,
    title: product.name,
    summary: productSummary(product),
    date: SOURCE_SNAPSHOT_DATE,
    source: 'llm-tree.html 源码 RAW',
    trunk: product.trunk,
    category: product.name,
    subcategory: product.version,
    open_source: product.concepts.includes('开源') ? 'open' : 'closed',
    country: 'other',
    architecture: architectureFromProduct(product),
    core_techs: coreTechsFromConcepts(product.concepts),
    importance,
    milestone_level: milestoneLevel,
    position: [0, 0, 0],
    size: computeNodeSize(importance, milestoneLevel),
    color: TRUNK_COLORS[product.trunk].base,
    shape: 'icosahedron',
    glow_color: '#FFD700',
    is_new: false,
    version: product.version,
    related_count: sharedConceptCount(product),
    tags: [...product.concepts],
    taxonomy_concepts: [...product.concepts],
    metadata: {
      parameters: product.parameters ?? undefined,
      user_count: product.monthly_active_millions,
      monthly_active_unit: 'million',
      raw_source: 'llm-tree.html:RAW',
    },
  };
}

export const DEMO_EVENTS: Event[] = REFERENCE_PRODUCTS.map(makeSourceEvent);

/**
 * RAW/SBC 没有声明产品之间的直接关系，内置数据不猜测连线。
 * 后端仍可通过 TreeResponse.connections 提供五类关联。
 */
export const DEMO_CONNECTIONS: Connection[] = [];

export const DEMO_TREE: TreeResponse = {
  nodes: DEMO_EVENTS,
  connections: DEMO_CONNECTIONS,
  generated_at: '2026-07-01T00:00:00.000Z',
};
