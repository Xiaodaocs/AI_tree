import {
  COUNTRY_LABELS,
  OPEN_SOURCE_LABELS,
  TRUNK_LABELS,
  type Architecture,
  type CoreTech,
  type Country,
  type OpenSource,
  type Trunk,
} from '@/types/event';
import type { FilterOption, FilterOptions } from '@/types/filter';

import { COUNTRY_COLORS, OPEN_SOURCE_COLORS, TRUNK_COLORS } from './colors';

const ARCHITECTURES: Architecture[] = [
  'Decoder-Only',
  'MoE混合专家',
  '统一多模态原生',
  'Encoder-Decoder',
  'Diffusion',
  'SSM/Mamba',
  'other',
];

const CORE_TECHS: CoreTech[] = [
  'RLHF对齐',
  '超长上下文',
  '知识增强',
  '视觉跨模态',
  '实时联网',
  'Agent原生',
  '代码专项微调',
  '数学推理增强',
  '扩散生成',
  '视频时序建模',
  '语音原生融合',
  '轻量化注意力',
];

const TRUNKS: Trunk[] = ['text', 'image', 'video', 'other'];
const OPEN_SOURCES: OpenSource[] = ['closed', 'open', 'semi'];

const TRUNK_EMOJIS: Record<Trunk, string> = {
  text: '📝',
  image: '🎨',
  video: '🎬',
  other: '🔧',
};

const ARCHITECTURE_COLOR = '#64748B';
const CORE_TECH_COLOR = '#0EA5E9';

/**
 * 静态选项与产品说明保持一致。国家的默认 UI 只展示美国、中国和欧洲；
 * 如果后端返回日本或其他地区，normalizeFilterOptions 仍会保留它们。
 */
export const STATIC_FILTER_OPTIONS: FilterOptions = {
  trunk: TRUNKS.map((value) => ({
    value,
    label: TRUNK_LABELS[value],
    emoji: TRUNK_EMOJIS[value],
    color: TRUNK_COLORS[value].base,
  })),
  open_source: OPEN_SOURCES.map((value) => ({
    value,
    label: OPEN_SOURCE_LABELS[value],
    color: OPEN_SOURCE_COLORS[value],
  })),
  country: (['us', 'china', 'europe'] as Country[]).map((value) => ({
    value,
    label: COUNTRY_LABELS[value],
    color: COUNTRY_COLORS[value],
  })),
  architecture: ARCHITECTURES.filter((value) => value !== 'other').map(
    (value) => ({
      value,
      label: value,
      color: ARCHITECTURE_COLOR,
    }),
  ),
  core_techs: CORE_TECHS.map((value) => ({
    value,
    label: value,
    color: CORE_TECH_COLOR,
  })),
};

// 兼容更直观的命名，调用方可以任选其一。
export const DEFAULT_FILTER_OPTIONS = STATIC_FILTER_OPTIONS;
export const FILTER_OPTIONS = STATIC_FILTER_OPTIONS;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asTrimmedString(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function normalizeLookupKey(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s_–—]+/g, '-')
    .replace(/-+/g, '-');
}

const TRUNK_ALIASES: Record<string, Trunk> = {
  text: 'text',
  文本: 'text',
  language: 'text',
  llm: 'text',
  image: 'image',
  图片: 'image',
  图像: 'image',
  vision: 'image',
  video: 'video',
  视频: 'video',
  other: 'other',
  其他: 'other',
  audio: 'other',
  code: 'other',
  product: 'other',
  hardware: 'other',
};

const OPEN_SOURCE_ALIASES: Record<string, OpenSource> = {
  closed: 'closed',
  close: 'closed',
  proprietary: 'closed',
  闭源: 'closed',
  open: 'open',
  'open-source': 'open',
  opensource: 'open',
  开源: 'open',
  semi: 'semi',
  'semi-open': 'semi',
  'semi-open-source': 'semi',
  半开源: 'semi',
  部分开源: 'semi',
};

const COUNTRY_ALIASES: Record<string, Country> = {
  us: 'us',
  usa: 'us',
  'united-states': 'us',
  america: 'us',
  美国: 'us',
  china: 'china',
  cn: 'china',
  prc: 'china',
  中国: 'china',
  europe: 'europe',
  eu: 'europe',
  european: 'europe',
  欧洲: 'europe',
  japan: 'japan',
  jp: 'japan',
  日本: 'japan',
  other: 'other',
  others: 'other',
  其他: 'other',
};

const ARCHITECTURE_ALIASES: Record<string, Architecture> = {
  'decoder-only': 'Decoder-Only',
  decoderonly: 'Decoder-Only',
  decoder: 'Decoder-Only',
  '仅解码器': 'Decoder-Only',
  moe: 'MoE混合专家',
  'moe混合专家': 'MoE混合专家',
  'mixture-of-experts': 'MoE混合专家',
  'mixture-of-expert': 'MoE混合专家',
  混合专家: 'MoE混合专家',
  '统一多模态原生': '统一多模态原生',
  统一多模态: '统一多模态原生',
  原生多模态: '统一多模态原生',
  'unified-multimodal': '统一多模态原生',
  'native-multimodal': '统一多模态原生',
  multimodal: '统一多模态原生',
  'encoder-decoder': 'Encoder-Decoder',
  encoderdecoder: 'Encoder-Decoder',
  seq2seq: 'Encoder-Decoder',
  编码器解码器: 'Encoder-Decoder',
  diffusion: 'Diffusion',
  dit: 'Diffusion',
  'diffusion-transformer': 'Diffusion',
  扩散模型: 'Diffusion',
  'ssm/mamba': 'SSM/Mamba',
  'ssm-mamba': 'SSM/Mamba',
  ssm: 'SSM/Mamba',
  mamba: 'SSM/Mamba',
  'state-space-model': 'SSM/Mamba',
  状态空间模型: 'SSM/Mamba',
  other: 'other',
  其他: 'other',
};

const CORE_TECH_ALIASES: Record<string, CoreTech> = {
  rlhf: 'RLHF对齐',
  'rlhf对齐': 'RLHF对齐',
  超长上下文: '超长上下文',
  长上下文: '超长上下文',
  'long-context': '超长上下文',
  知识增强: '知识增强',
  rag: '知识增强',
  'knowledge-augmentation': '知识增强',
  视觉跨模态: '视觉跨模态',
  视觉多模态: '视觉跨模态',
  'vision-language': '视觉跨模态',
  实时联网: '实时联网',
  联网搜索: '实时联网',
  'real-time-web': '实时联网',
  'agent原生': 'Agent原生',
  agent: 'Agent原生',
  'agent-native': 'Agent原生',
  代码专项微调: '代码专项微调',
  代码专项: '代码专项微调',
  'code-finetuning': '代码专项微调',
  数学推理增强: '数学推理增强',
  数学推理: '数学推理增强',
  'math-reasoning': '数学推理增强',
  扩散生成: '扩散生成',
  'diffusion-generation': '扩散生成',
  视频时序建模: '视频时序建模',
  视频时序: '视频时序建模',
  'video-temporal-modeling': '视频时序建模',
  语音原生融合: '语音原生融合',
  语音融合: '语音原生融合',
  'native-audio': '语音原生融合',
  轻量化注意力: '轻量化注意力',
  轻量注意力: '轻量化注意力',
  'efficient-attention': '轻量化注意力',
};

export function normalizeTrunk(value: unknown): Trunk | null {
  const text = asTrimmedString(value);
  return text ? (TRUNK_ALIASES[normalizeLookupKey(text)] ?? null) : null;
}

export function normalizeOpenSource(value: unknown): OpenSource | null {
  if (typeof value === 'boolean') return value ? 'open' : 'closed';
  const text = asTrimmedString(value);
  return text
    ? (OPEN_SOURCE_ALIASES[normalizeLookupKey(text)] ?? null)
    : null;
}

export function normalizeCountry(value: unknown): Country | null {
  const text = asTrimmedString(value);
  return text ? (COUNTRY_ALIASES[normalizeLookupKey(text)] ?? null) : null;
}

export function normalizeArchitecture(
  value: unknown,
): Architecture | null {
  const text = asTrimmedString(value);
  if (!text) return null;

  const lookupKey = normalizeLookupKey(text);
  const canonical = ARCHITECTURES.find(
    (item) => normalizeLookupKey(item) === lookupKey,
  );
  if (canonical) return canonical;
  if (ARCHITECTURE_ALIASES[lookupKey]) {
    return ARCHITECTURE_ALIASES[lookupKey];
  }

  // 后端与历史数据里常带括号或补充说明，使用保守关键词做最后一层兼容。
  if (
    lookupKey.includes('mixture-of-expert') ||
    lookupKey.includes('moe') ||
    lookupKey.includes('混合专家')
  ) {
    return 'MoE混合专家';
  }
  if (
    lookupKey.includes('mamba') ||
    lookupKey.includes('state-space') ||
    /(^|-)ssm($|-|\/)/.test(lookupKey)
  ) {
    return 'SSM/Mamba';
  }
  if (
    lookupKey.includes('diffusion') ||
    lookupKey.includes('扩散') ||
    /(^|-)dit($|-)/.test(lookupKey)
  ) {
    return 'Diffusion';
  }
  if (
    lookupKey.includes('multimodal') ||
    lookupKey.includes('多模态')
  ) {
    return '统一多模态原生';
  }
  if (
    lookupKey.includes('encoder') &&
    lookupKey.includes('decoder')
  ) {
    return 'Encoder-Decoder';
  }
  if (lookupKey.includes('decoder') || lookupKey.includes('解码器')) {
    return 'Decoder-Only';
  }
  return null;
}

export function normalizeCoreTech(value: unknown): CoreTech | null {
  const text = asTrimmedString(value);
  if (!text) return null;

  const canonical = CORE_TECHS.find(
    (item) => normalizeLookupKey(item) === normalizeLookupKey(text),
  );
  return canonical ?? CORE_TECH_ALIASES[normalizeLookupKey(text)] ?? null;
}

function extractOptionValue(option: unknown): unknown {
  if (!isRecord(option)) return option;
  return option.value ?? option.id ?? option.key ?? option.name;
}

function extractOptionPresentation(
  option: unknown,
): Pick<FilterOption<string>, 'label' | 'color' | 'emoji'> {
  if (!isRecord(option)) return { label: '' };
  return {
    label: asTrimmedString(option.label ?? option.name) ?? '',
    color: asTrimmedString(option.color) ?? undefined,
    emoji: asTrimmedString(option.emoji ?? option.icon) ?? undefined,
  };
}

function optionArray(record: UnknownRecord, keys: string[]): unknown[] {
  for (const key of keys) {
    const candidate = record[key];
    if (Array.isArray(candidate)) return candidate;
    if (isRecord(candidate) && Array.isArray(candidate.options)) {
      return candidate.options;
    }
  }
  return [];
}

function normalizeDimension<T extends string>(
  rawOptions: unknown[],
  normalizer: (value: unknown) => T | null,
  fallback: FilterOption<T>[],
  defaultLabel: (value: T) => string,
  defaultColor: (value: T) => string | undefined,
  defaultEmoji?: (value: T) => string | undefined,
): FilterOption<T>[] {
  const byValue = new Map<T, FilterOption<T>>();

  for (const rawOption of rawOptions) {
    const value = normalizer(extractOptionValue(rawOption));
    if (!value) continue;
    const presentation = extractOptionPresentation(rawOption);

    byValue.set(value, {
      value,
      label: presentation.label || defaultLabel(value),
      color: presentation.color ?? defaultColor(value),
      emoji: presentation.emoji ?? defaultEmoji?.(value),
    });
  }

  return byValue.size > 0 ? [...byValue.values()] : fallback.map((item) => ({ ...item }));
}

function unwrapOptionsPayload(input: unknown): UnknownRecord {
  if (!isRecord(input)) return {};
  if (input.success === false) return {};
  if (isRecord(input.data)) return input.data;
  return input;
}

/**
 * 同时接受后端的字符串数组和富对象数组。某一维缺失或完全非法时，仅该维
 * 回退到静态选项，避免一项坏数据拖垮整个筛选面板。
 */
export function normalizeFilterOptions(input: unknown): FilterOptions {
  const payload = unwrapOptionsPayload(input);

  return {
    trunk: normalizeDimension(
      optionArray(payload, ['trunk', 'trunks']),
      normalizeTrunk,
      STATIC_FILTER_OPTIONS.trunk,
      (value) => TRUNK_LABELS[value],
      (value) => TRUNK_COLORS[value].base,
      (value) => TRUNK_EMOJIS[value],
    ),
    open_source: normalizeDimension(
      optionArray(payload, ['open_source', 'openSources', 'openSource']),
      normalizeOpenSource,
      STATIC_FILTER_OPTIONS.open_source,
      (value) => OPEN_SOURCE_LABELS[value],
      (value) => OPEN_SOURCE_COLORS[value],
    ),
    country: normalizeDimension(
      optionArray(payload, ['country', 'countries']),
      normalizeCountry,
      STATIC_FILTER_OPTIONS.country,
      (value) => COUNTRY_LABELS[value],
      (value) => COUNTRY_COLORS[value],
    ),
    architecture: normalizeDimension(
      optionArray(payload, ['architecture', 'architectures']),
      normalizeArchitecture,
      STATIC_FILTER_OPTIONS.architecture,
      (value) => value,
      () => ARCHITECTURE_COLOR,
    ),
    core_techs: normalizeDimension(
      optionArray(payload, ['core_techs', 'coreTechs', 'technologies']),
      normalizeCoreTech,
      STATIC_FILTER_OPTIONS.core_techs,
      (value) => value,
      () => CORE_TECH_COLOR,
    ),
  };
}

export function cloneStaticFilterOptions(): FilterOptions {
  return {
    trunk: STATIC_FILTER_OPTIONS.trunk.map((option) => ({ ...option })),
    open_source: STATIC_FILTER_OPTIONS.open_source.map((option) => ({
      ...option,
    })),
    country: STATIC_FILTER_OPTIONS.country.map((option) => ({ ...option })),
    architecture: STATIC_FILTER_OPTIONS.architecture.map((option) => ({
      ...option,
    })),
    core_techs: STATIC_FILTER_OPTIONS.core_techs.map((option) => ({
      ...option,
    })),
  };
}
