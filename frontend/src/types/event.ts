export type Trunk = 'text' | 'image' | 'video' | 'other';

export type OpenSource = 'closed' | 'open' | 'semi';

export type Country = 'us' | 'china' | 'europe' | 'japan' | 'other';

export type Architecture =
  | 'Decoder-Only'
  | 'MoE混合专家'
  | '统一多模态原生'
  | 'Encoder-Decoder'
  | 'Diffusion'
  | 'SSM/Mamba'
  | 'other';

export type CoreTech =
  | 'RLHF对齐'
  | '超长上下文'
  | '知识增强'
  | '视觉跨模态'
  | '实时联网'
  | 'Agent原生'
  | '代码专项微调'
  | '数学推理增强'
  | '扩散生成'
  | '视频时序建模'
  | '语音原生融合'
  | '轻量化注意力';

export type MilestoneLevel = 'S' | 'A' | 'B' | 'C' | 'D';

/**
 * 分类名称与 2026-07 的 llm-tree.html 中 SBC 目录逐项对应。
 * category/subcategory 继续保存产品系列，不能拿来替代这套技术分类。
 */
export type TaxonomyGroupId =
  | 'attention'
  | 'architecture'
  | 'moe-config'
  | 'activation-normalization'
  | 'training-alignment'
  | 'reasoning-context'
  | 'multimodal'
  | 'code-agent'
  | 'voice-3d'
  | 'generation-control'
  | 'open-features'
  | 'video-specific';

export interface TaxonomyPath {
  modality: Trunk;
  group_id: TaxonomyGroupId;
  concept: string;
  is_primary: boolean;
}

export interface EventTaxonomy {
  version: 'llm-tree-2026-07';
  raw_concepts: string[];
  paths: TaxonomyPath[];
  primary_path?: TaxonomyPath;
}

export type NodeShape =
  | 'sphere'
  | 'diamond'
  | 'cube'
  | 'octahedron'
  | 'icosahedron'
  | 'cylinder'
  | 'torus';

export interface EventMetadata {
  authors?: string[];
  context_length?: number;
  parameters?: string;
  stars?: number;
  user_count?: number;
  [key: string]: unknown;
}

export interface Event {
  id: string;
  title: string;
  summary: string;
  date: string;
  source?: string;
  /** 后端推荐的新字段；url 继续作为旧接口兼容别名。 */
  source_url?: string;
  url?: string;

  trunk: Trunk;
  category: string;
  subcategory: string;

  open_source: OpenSource;
  country: Country;
  architecture: Architecture;
  core_techs: CoreTech[];

  importance: number;
  sentiment?: number;
  milestone_level: MilestoneLevel;

  position: [number, number, number];
  size: number;
  color: string;
  shape: NodeShape;
  glow_color?: string;

  is_new: boolean;
  company?: string;
  version?: string;
  related_count: number;
  tags?: string[];
  /** 后端可以只传概念数组，也可以直接传完整 taxonomy。 */
  taxonomy_concepts?: string[];
  taxonomy?: EventTaxonomy;
  metadata?: EventMetadata;
}

export const TRUNK_LABELS: Record<Trunk, string> = {
  text: '文本',
  image: '图片',
  video: '视频',
  other: '其他',
};

export const OPEN_SOURCE_LABELS: Record<OpenSource, string> = {
  closed: '闭源',
  open: '开源',
  semi: '半开源',
};

export const COUNTRY_LABELS: Record<Country, string> = {
  us: '美国',
  china: '中国',
  europe: '欧洲',
  japan: '日本',
  other: '其他',
};
