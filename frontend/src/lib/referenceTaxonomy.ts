import type {
  Event,
  EventTaxonomy,
  TaxonomyGroupId,
  TaxonomyPath,
  Trunk,
} from '@/types/event';

export interface TaxonomyGroupDefinition {
  id: TaxonomyGroupId;
  label: string;
  concepts: readonly string[];
}

/**
 * llm-tree.html 的 SBC 目录原样抄录。
 * 即使某个概念当前没有产品，也保留在定义中，方便后端以后直接接入。
 */
export const TECHNOLOGY_TAXONOMY = [
  {
    id: 'attention',
    label: '注意力机制',
    concepts: [
      '因果注意力',
      '多头注意力',
      'GQA分组查询',
      '滑动窗口注意力',
      '多头潜在注意力MLA',
      '线性注意力',
      '时空注意力',
      '编码器-解码器注意力',
    ],
  },
  {
    id: 'architecture',
    label: '架构类型',
    concepts: [
      '密集模型',
      'MoE混合专家',
      'Diffusion Transformer',
      '扩散模型',
      'Transformer架构',
      'VAE',
      'Flow Matching流匹配',
      'DiT',
      '自回归+扩散',
    ],
  },
  {
    id: 'moe-config',
    label: 'MoE配置',
    concepts: ['8专家2激活', '16专家4激活', '128专家8激活'],
  },
  {
    id: 'activation-normalization',
    label: '激活与归一化',
    concepts: [
      'GELU',
      'SwiGLU',
      'RMSNorm',
      'LayerNorm',
      '残差连接',
      '3D-VAE',
      '因果卷积',
    ],
  },
  {
    id: 'training-alignment',
    label: '训练与对齐',
    concepts: [
      'RLHF',
      'PPO',
      'DPO',
      'GRPO',
      '宪法AI',
      '纯RL训练',
      'SFT+RLAIF',
      '知识蒸馏',
      'FP8训练',
      '知识增强预训练',
      '过程奖励模型PRM',
      '自回归填空GLM',
      '商用授权安全',
    ],
  },
  {
    id: 'reasoning-context',
    label: '推理与上下文',
    concepts: [
      '思维链CoT',
      '推理时间扩展',
      'RAG检索增强',
      '128K上下文',
      '200K上下文',
      '1M上下文',
      '4M上下文',
      '沙箱执行',
    ],
  },
  {
    id: 'multimodal',
    label: '多模态能力',
    concepts: [
      '多模态',
      '多模态理解',
      '视觉理解',
      '语音理解',
      '文生图',
      '文生视频',
      '图生视频',
      '文生音乐',
      '音频扩散',
    ],
  },
  {
    id: 'code-agent',
    label: '代码与Agent',
    concepts: [
      '代码生成',
      '代码补全',
      'Agentic AI',
      '工具调用',
      '终端集成',
      'IDE集成',
      '多文件编辑',
      '上下文感知',
    ],
  },
  {
    id: 'voice-3d',
    label: '语音与3D',
    concepts: [
      'TTS语音合成',
      '声音克隆',
      '零样本克隆',
      '流式合成',
      '3D生成',
      '文本/图→3D',
      'PBR材质',
      '网格优化',
      '三角面网格',
      '实时生成',
    ],
  },
  {
    id: 'generation-control',
    label: '生成控制',
    concepts: [
      'ControlNet',
      '运动控制',
      '视频编辑',
      '特效控制',
      '图像编辑',
      '文字渲染',
      '级联生成',
      '情感控制',
      '多风格',
    ],
  },
  {
    id: 'open-features',
    label: '开源与特性',
    concepts: [
      '开源',
      '多语言',
      '200+语言',
      '中文理解',
      '中国风格',
      '歌曲生成',
      '实时联网',
    ],
  },
  {
    id: 'video-specific',
    label: '视频特有',
    concepts: ['时空Patch', '60s生成', '1080p', '2min生成', '4s生成'],
  },
] as const satisfies readonly TaxonomyGroupDefinition[];

/**
 * RAW 中存在、但 SBC 漏列的 10 个概念。显式补丁能保留参考网页的数据，
 * 同时避免悄悄发明第 13 个技术分类。
 */
export const TAXONOMY_PATCHES = {
  强化学习: 'training-alignment',
  '335K上下文': 'reasoning-context',
  '16K上下文': 'reasoning-context',
  图生图: 'multimodal',
  知识增强: 'training-alignment',
  因果Transformer: 'architecture',
  高保真音频: 'voice-3d',
  前馈网络: 'architecture',
  多语言翻译: 'open-features',
  '编码器-解码器': 'architecture',
} as const satisfies Record<string, TaxonomyGroupId>;

export interface ReferenceProduct {
  trunk: Trunk;
  name: string;
  version: string;
  monthly_active_millions: number;
  parameters: string | null;
  concepts: readonly string[];
}

/**
 * 参考网页 RAW 中的 51 行源码数据。
 * 元组顺序严格对应 [名称, 版本, 月活(M), 参数量, 技术概念]。
 */
type ReferenceProductRow = readonly [
  trunk: Trunk,
  name: string,
  version: string,
  monthlyActiveMillions: number,
  parameters: string | null,
  concepts: readonly string[],
];

const REFERENCE_PRODUCT_ROWS = [
  ['text', 'ChatGPT', 'GPT-4o', 300, '~1.8T MoE', ['MoE混合专家', 'RLHF', 'PPO', '多模态', '工具调用', '代码生成', '128K上下文', 'RMSNorm']],
  ['text', 'o1', 'o1-pro', 300, '未公开', ['推理时间扩展', '思维链CoT', '过程奖励模型PRM', '强化学习', 'RLHF']],
  ['text', 'Gemini', '2.5 Pro', 180, '未公开', ['MoE混合专家', '多模态', 'SwiGLU', '1M上下文', '思维链CoT', 'RMSNorm']],
  ['text', 'Claude', '4 Opus', 40, '未公开', ['RMSNorm', 'SwiGLU', 'GQA分组查询', '宪法AI', '200K上下文', '多模态', '思维链CoT']],
  ['text', 'Grok', '3', 30, '314B MoE', ['MoE混合专家', 'RMSNorm', 'SwiGLU', '335K上下文', '多模态']],
  ['text', 'Phi', '4', 10, '14B', ['密集模型', 'RMSNorm', 'SwiGLU', 'GQA分组查询', '16K上下文', '知识蒸馏']],
  ['text', 'Nemotron', '4 340B', 5, '340B MoE', ['MoE混合专家', 'RMSNorm', 'SwiGLU', 'GQA分组查询', 'SFT+RLAIF']],
  ['text', '豆包', 'Pro 128K', 150, '未公开', ['密集模型', 'RMSNorm', 'SwiGLU', '128K上下文', '多模态', '工具调用']],
  ['text', '通义千问', 'Qwen 3', 100, '235B MoE', ['MoE混合专家', 'RMSNorm', 'SwiGLU', '思维链CoT', '128K上下文', '多模态']],
  ['text', 'DeepSeek', 'R1/V3', 60, '671B/37B激活', ['MoE混合专家', '多头潜在注意力MLA', 'FP8训练', '纯RL训练', '思维链CoT', '128K上下文']],
  ['text', '文心一言', 'ERNIE 4.5', 80, '未公开', ['密集模型', '知识增强预训练', 'RLHF', '多模态', 'RMSNorm']],
  ['text', 'Kimi', 'k1.5', 30, '未公开', ['密集模型', '128K上下文', '思维链CoT', 'RMSNorm', 'SwiGLU']],
  ['text', '智谱清言', 'GLM-4', 25, '未公开', ['自回归填空GLM', 'RMSNorm', 'SwiGLU', '多模态', '工具调用']],
  ['text', '讯飞星火', 'V4.0', 20, '未公开', ['密集模型', '知识增强预训练', 'RLHF', '多模态', '思维链CoT']],
  ['text', 'MiniMax', 'abab6.5', 10, '未公开', ['MoE混合专家', '线性注意力', '4M上下文', '多模态', 'RMSNorm']],
  ['text', 'LLaMA', '4 Maverick', 0, '405B', ['开源', '密集模型', 'RMSNorm', 'SwiGLU', 'GQA分组查询', 'MoE混合专家', '多模态']],
  ['text', 'Mistral', 'Large 2', 0, '123B', ['开源', '密集模型', 'GQA分组查询', '滑动窗口注意力', 'RMSNorm', 'SwiGLU']],
  ['text', 'Mixtral', '8x22B', 0, '176B MoE', ['开源', 'MoE混合专家', '8专家2激活', '滑动窗口注意力', 'RMSNorm', 'SwiGLU']],
  ['text', 'Qwen开源', '3 235B', 0, '235B MoE', ['开源', 'MoE混合专家', '128专家8激活', 'RMSNorm', 'SwiGLU', '思维链CoT']],
  ['text', 'DeepSeek开源', 'V3 671B', 0, '671B MoE', ['开源', 'MoE混合专家', '多头潜在注意力MLA', 'FP8训练', 'RMSNorm', 'SwiGLU']],
  ['text', 'Yi', 'Lightning', 0, '200B MoE', ['开源', 'MoE混合专家', 'RMSNorm', 'SwiGLU', 'GQA分组查询']],
  ['text', 'GLM开源', '4 9B', 0, '9B', ['开源', '自回归填空GLM', '密集模型', 'RMSNorm', 'SwiGLU']],
  ['text', 'Codestral', '25.01', 0, '22B', ['开源', '代码生成', '密集模型', 'RMSNorm', 'SwiGLU']],
  ['text', 'GPT-NeoX', '20B', 0, '20B', ['开源', '密集模型', 'LayerNorm', 'GELU', '残差连接']],
  ['text', 'DBRX', '1', 0, '132B MoE', ['开源', 'MoE混合专家', '16专家4激活', 'RMSNorm', 'SwiGLU']],
  ['text', 'Command R', 'R+', 0, '104B', ['密集模型', 'RMSNorm', 'SwiGLU', 'GQA分组查询', '128K上下文', '工具调用']],
  ['image', 'Midjourney', 'V6.1', 20, null, ['扩散模型', 'Transformer架构', '文生图', '图生图']],
  ['image', 'DALL-E', '3', 300, null, ['扩散模型', 'Transformer架构', '文生图', '多模态理解']],
  ['image', 'Stable Diffusion', '3.5', 10, null, ['扩散模型', 'VAE', '开源', '文生图', 'ControlNet']],
  ['image', 'FLUX', '1.1 Pro', 5, null, ['Flow Matching流匹配', 'Transformer架构', 'DiT', '文生图']],
  ['image', 'Imagen', '3', 180, null, ['扩散模型', '级联生成', 'Transformer架构', '文生图']],
  ['image', 'Adobe Firefly', '3', 15, null, ['扩散模型', '商用授权安全', '文生图', '图像编辑']],
  ['image', '通义万相', '2.1', 100, null, ['扩散模型', '文生图', '多模态', '中文理解']],
  ['image', '文心一格', '3.0', 80, null, ['扩散模型', '文生图', '知识增强', '中文理解']],
  ['image', 'Ideogram', '2.0', 3, null, ['扩散模型', 'Transformer架构', '文生图', '文字渲染']],
  ['video', 'Sora', '最新', 300, null, ['Diffusion Transformer', '时空Patch', '文生视频', '60s生成']],
  ['video', 'Veo', '2', 180, null, ['扩散模型', 'Transformer架构', '文生视频', '1080p']],
  ['video', 'Runway Gen-3', 'Alpha', 2, null, ['自回归+扩散', '文生视频', '图生视频', '运动控制']],
  ['video', '可灵', '1.6', 10, null, ['3D-VAE', '时空注意力', '文生视频', '2min生成']],
  ['video', '即梦', '最新', 150, null, ['扩散模型', '因果卷积', '文生视频', '多模态']],
  ['video', 'Pika', '2.0', 1, null, ['扩散模型', '文生视频', '视频编辑', '特效控制']],
  ['video', 'HunyuanVideo', '1.2', 5, null, ['Diffusion Transformer', '文生视频', '时空注意力', '开源']],
  ['video', 'Vidu', '2.0', 2, null, ['扩散模型', '文生视频', '4s生成', '中国风格']],
  ['other', 'Suno', 'V4', 12, null, ['因果Transformer', '音频扩散', '文生音乐', '歌曲生成']],
  ['other', 'Udio', 'v1.5', 2, null, ['扩散模型', '文生音乐', '高保真音频', '多风格']],
  ['other', 'ElevenLabs', 'v3', 5, null, ['TTS语音合成', '声音克隆', '多语言', '情感控制']],
  ['other', 'CosyVoice', '2.0', 100, null, ['TTS语音合成', '零样本克隆', '流式合成', '开源']],
  ['other', 'Meshy', 'V2', 1, null, ['3D生成', '文本/图→3D', 'PBR材质', '网格优化']],
  ['other', 'Tripo', 'V2', 0.5, null, ['3D生成', '前馈网络', '三角面网格', '实时生成']],
  ['other', 'Perplexity', 'Pro', 15, null, ['RAG检索增强', '多模态', '128K上下文', '实时联网']],
  ['other', 'NLLB', '200', 0, null, ['多语言翻译', '编码器-解码器', '200+语言', '密集模型']],
] as const satisfies readonly ReferenceProductRow[];

export const REFERENCE_PRODUCTS: readonly ReferenceProduct[] =
  REFERENCE_PRODUCT_ROWS.map(
    ([
      trunk,
      name,
      version,
      monthlyActiveMillions,
      parameters,
      concepts,
    ]) => ({
      trunk,
      name,
      version,
      monthly_active_millions: monthlyActiveMillions,
      parameters,
      concepts,
    }),
  );

const GROUP_BY_CONCEPT = new Map<string, TaxonomyGroupId>(
  TECHNOLOGY_TAXONOMY.flatMap((group) =>
    group.concepts.map((concept) => [concept, group.id] as const),
  ),
);

const GROUP_LABELS = Object.fromEntries(
  TECHNOLOGY_TAXONOMY.map((group) => [group.id, group.label]),
) as Record<TaxonomyGroupId, string>;

const EVENT_PRODUCT_OVERRIDES: Record<string, string> = {
  'gpt-4': 'ChatGPT',
  'gpt-4o': 'ChatGPT',
  'claude-2': 'Claude',
  'claude-35': 'Claude',
  'llama-2': 'LLaMA',
  'gemini-1': 'Gemini',
  'kimi-long': 'Kimi',
  'qwen-25': '通义千问',
  'deepseek-v3': 'DeepSeek开源',
  sdxl: 'Stable Diffusion',
  'dalle-3': 'DALL-E',
  'midjourney-v6': 'Midjourney',
  'ideogram-1': 'Ideogram',
  'flux-1': 'FLUX',
  sora: 'Sora',
  'kling-1': '可灵',
  'runway-gen3': 'Runway Gen-3',
  'hunyuan-video': 'HunyuanVideo',
  'veo-2': 'Veo',
  'suno-v3': 'Suno',
  'deepseek-r1': 'DeepSeek',
};

const ARCHITECTURE_CONCEPT: Record<Event['architecture'], string | null> = {
  'Decoder-Only': '密集模型',
  'MoE混合专家': 'MoE混合专家',
  统一多模态原生: '多模态',
  'Encoder-Decoder': '编码器-解码器',
  Diffusion: '扩散模型',
  'SSM/Mamba': '线性注意力',
  other: null,
};

const CORE_TECH_CONCEPT: Record<Event['core_techs'][number], string> = {
  RLHF对齐: 'RLHF',
  超长上下文: '128K上下文',
  知识增强: 'RAG检索增强',
  视觉跨模态: '多模态',
  实时联网: '实时联网',
  Agent原生: 'Agentic AI',
  代码专项微调: '代码生成',
  数学推理增强: '思维链CoT',
  扩散生成: '扩散模型',
  视频时序建模: '时空注意力',
  语音原生融合: '语音理解',
  轻量化注意力: 'GQA分组查询',
};

function normalizeProductName(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[·.‐‑‒–—―\-_/\\()[\]（）\s]/g, '');
}

function findReferenceProduct(event: Event): ReferenceProduct | undefined {
  const overriddenName = EVENT_PRODUCT_OVERRIDES[event.id];
  if (overriddenName) {
    return REFERENCE_PRODUCTS.find(
      (product) =>
        product.trunk === event.trunk && product.name === overriddenName,
    );
  }

  const haystack = normalizeProductName(
    [event.title, event.version, event.category, event.subcategory]
      .filter(Boolean)
      .join(' '),
  );
  return REFERENCE_PRODUCTS.find((product) => {
    if (product.trunk !== event.trunk) return false;
    const needle = normalizeProductName(product.name);
    return needle.length >= 2 && haystack.includes(needle);
  });
}

export function taxonomyGroupForConcept(
  concept: string,
): TaxonomyGroupId | null {
  return GROUP_BY_CONCEPT.get(concept) ?? TAXONOMY_PATCHES[concept as keyof typeof TAXONOMY_PATCHES] ?? null;
}

export function taxonomyGroupLabel(groupId: TaxonomyGroupId): string {
  return GROUP_LABELS[groupId];
}

function fallbackConcepts(event: Event): string[] {
  const result: string[] = [];
  const architectureConcept = ARCHITECTURE_CONCEPT[event.architecture];
  if (architectureConcept) result.push(architectureConcept);
  event.core_techs.forEach((tech) => result.push(CORE_TECH_CONCEPT[tech]));
  if (event.open_source === 'open') result.push('开源');

  if (result.length === 0) {
    if (event.trunk === 'image' || event.trunk === 'video') {
      result.push('扩散模型');
    } else {
      result.push('密集模型');
    }
  }
  return [...new Set(result)];
}

function normalizeExistingPrimary(
  event: Event,
  paths: TaxonomyPath[],
): TaxonomyPath | undefined {
  const primary = event.taxonomy?.primary_path;
  if (!primary || primary.modality !== event.trunk) return undefined;
  return paths.find(
    (path) =>
      path.group_id === primary.group_id &&
      path.concept === primary.concept,
  );
}

/**
 * 优先级：后端完整 taxonomy → 后端概念数组 → 参考页中的产品 → 现有粗标签。
 * 产品只挂在第一个有效概念路径上；其余路径保留给关系和详情，不复制节点。
 */
export function resolveEventTaxonomy(event: Event): EventTaxonomy {
  const referenceProduct = findReferenceProduct(event);
  const backendConcepts = [
    ...(event.taxonomy?.raw_concepts ?? []),
    ...(event.taxonomy?.paths ?? []).map((path) => path.concept),
    ...(event.taxonomy_concepts ?? []),
  ];
  const rawConcepts = [
    ...new Set(
      (
        backendConcepts.length > 0
          ? backendConcepts
          : (referenceProduct?.concepts ?? fallbackConcepts(event))
      ).filter((concept): concept is string => Boolean(concept?.trim())),
    ),
  ];
  const hasRecognizedConcept = rawConcepts.some(
    (concept) => taxonomyGroupForConcept(concept) !== null,
  );
  const structuralConcepts = hasRecognizedConcept
    ? rawConcepts
    : [...rawConcepts, ...fallbackConcepts(event)];
  const paths: TaxonomyPath[] = structuralConcepts.flatMap((concept) => {
    const groupId = taxonomyGroupForConcept(concept);
    return groupId
      ? [
          {
            modality: event.trunk,
            group_id: groupId,
            concept,
            is_primary: false,
          },
        ]
      : [];
  });
  const primaryPath = normalizeExistingPrimary(event, paths) ?? paths[0];
  const normalizedPaths = paths.map((path) => ({
    ...path,
    is_primary:
      path.group_id === primaryPath?.group_id &&
      path.concept === primaryPath.concept,
  }));

  return {
    version: 'llm-tree-2026-07',
    raw_concepts: rawConcepts,
    paths: normalizedPaths,
    ...(primaryPath
      ? {
          primary_path: {
            ...primaryPath,
            is_primary: true,
          },
        }
      : {}),
  };
}
