import type {
  MilestoneLevel,
  OpenSource,
  Trunk,
} from '@/types/event';
import type { RelationType } from '@/types/tree';

type HslTuple = readonly [hue: number, saturation: number, lightness: number];

export const TRUNK_COLORS = {
  text: {
    base: '#4A90D9',
    name: '智慧蓝',
    glow: '#7AB4F0',
    hsl: [210, 55, 57] as HslTuple,
  },
  image: {
    base: '#9B6FD4',
    name: '意识紫',
    glow: '#C4A0F0',
    hsl: [275, 55, 60] as HslTuple,
  },
  video: {
    base: '#E8873A',
    name: '能量橙',
    glow: '#F0B070',
    hsl: [28, 72, 57] as HslTuple,
  },
  other: {
    base: '#4CC97A',
    name: '生命绿',
    glow: '#80E0A0',
    hsl: [150, 55, 55] as HslTuple,
  },
} as const satisfies Record<
  Trunk,
  { base: string; name: string; glow: string; hsl: HslTuple }
>;

export const TRUNK_Y_POSITION: Record<Trunk, number> = {
  text: -18,
  image: -6,
  video: 6,
  other: 18,
};

export interface MilestoneStyle {
  sizeMultiplier: number;
  glowColor: string | null;
  glowIntensity: number;
  bloomLayers: number;
  satBoost: number;
  lightBoost: number;
  opacity: number;
}

export const MILESTONE_STYLES: Record<MilestoneLevel, MilestoneStyle> = {
  S: {
    sizeMultiplier: 2,
    glowColor: '#FFD700',
    glowIntensity: 1,
    bloomLayers: 3,
    satBoost: 20,
    lightBoost: 15,
    opacity: 1,
  },
  A: {
    sizeMultiplier: 1.5,
    glowColor: null,
    glowIntensity: 0.62,
    bloomLayers: 1,
    satBoost: 10,
    lightBoost: 5,
    opacity: 1,
  },
  B: {
    sizeMultiplier: 1,
    glowColor: null,
    glowIntensity: 0.18,
    bloomLayers: 0,
    satBoost: 0,
    lightBoost: 0,
    opacity: 1,
  },
  C: {
    sizeMultiplier: 0.6,
    glowColor: null,
    glowIntensity: 0,
    bloomLayers: 0,
    satBoost: -15,
    lightBoost: -10,
    opacity: 0.8,
  },
  D: {
    sizeMultiplier: 0.35,
    glowColor: null,
    glowIntensity: 0,
    bloomLayers: 0,
    satBoost: -30,
    lightBoost: -20,
    opacity: 0.4,
  },
};

export const RELATION_COLORS: Record<
  RelationType,
  {
    color: string;
    lineStyle: 'solid' | 'dashed' | 'dotted' | 'wavy' | 'double';
    hasArrow: boolean;
    name: string;
  }
> = {
  tech_support: {
    color: '#60A5FA',
    lineStyle: 'solid',
    hasArrow: true,
    name: '技术支撑',
  },
  demand_driven: {
    color: '#4ADE80',
    lineStyle: 'dashed',
    hasArrow: true,
    name: '需求驱动',
  },
  co_evolution: {
    color: '#A78BFA',
    lineStyle: 'double',
    hasArrow: false,
    name: '协同进化',
  },
  competition: {
    color: '#FB7185',
    lineStyle: 'wavy',
    hasArrow: false,
    name: '竞争关系',
  },
  derivation: {
    color: '#FBBF24',
    lineStyle: 'dotted',
    hasArrow: true,
    name: '衍生关系',
  },
};

export const OPEN_SOURCE_COLORS: Record<OpenSource, string> = {
  closed: '#EF4444',
  open: '#22C55E',
  semi: '#EAB308',
};

export const COUNTRY_COLORS = {
  us: '#3B82F6',
  china: '#DC2626',
  europe: '#8B5CF6',
  japan: '#EC4899',
  other: '#64748B',
} as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * 为同一主干内的模型系列生成稳定的小幅色相偏移。
 * 相同 category 在任何渲染中都得到同一个偏移，避免颜色闪动。
 */
export function computeCategoryHueOffset(category: string): number {
  let hash = 0;
  for (let index = 0; index < category.length; index += 1) {
    hash = (hash * 31 + category.charCodeAt(index)) | 0;
  }
  return (Math.abs(hash) % 31) - 15;
}

export function computeNodeColor(
  trunk: Trunk,
  category: string,
  milestoneLevel: MilestoneLevel,
  isDarkMode: boolean,
): string {
  const [baseHue, baseSaturation, baseLightness] = TRUNK_COLORS[trunk].hsl;
  const style = MILESTONE_STYLES[milestoneLevel];
  const darkBoost = isDarkMode ? 10 : 0;
  const hue = (baseHue + computeCategoryHueOffset(category) + 360) % 360;
  const saturation = clamp(
    baseSaturation + style.satBoost + darkBoost,
    0,
    100,
  );
  const lightness = clamp(
    baseLightness + style.lightBoost + darkBoost,
    0,
    100,
  );

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

export function computeNodeSize(
  importance: number,
  milestoneLevel: MilestoneLevel,
): number {
  const safeImportance = clamp(Number.isFinite(importance) ? importance : 1, 1, 10);
  const base = 0.3 + ((safeImportance - 1) / 9) * 1.2;
  return Number(
    (base * MILESTONE_STYLES[milestoneLevel].sizeMultiplier).toFixed(3),
  );
}

export function computeTrunkDisplayColor(
  trunk: Trunk,
  isDarkMode: boolean,
): string {
  const [hue, saturation, lightness] = TRUNK_COLORS[trunk].hsl;
  if (!isDarkMode) return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  return `hsl(${hue}, ${clamp(saturation + 10, 0, 100)}%, ${clamp(
    lightness + 10,
    0,
    100,
  )}%)`;
}

export function withAlpha(color: string, alpha: number): string {
  const value = color.replace('#', '');
  // 对后端自定义的 hsl()/rgb()/CSS 变量使用 color-mix，避免简单拼接
  // 十六进制 alpha 后缀产生无效颜色。
  if (!/^[\dA-Fa-f]{6}$/.test(value)) {
    return `color-mix(in srgb, ${color} ${clamp(alpha, 0, 1) * 100}%, transparent)`;
  }
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${clamp(alpha, 0, 1)})`;
}

function relativeLuminance(hex: string): number | null {
  const value = hex.replace('#', '');
  if (!/^[\dA-Fa-f]{6}$/.test(value)) return null;
  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

/**
 * 为筛选器的实色选中态选择 WCAG 对比度更高的文字颜色。
 */
export function readableTextColor(background: string): '#0F172A' | '#FFFFFF' {
  const backgroundLuminance = relativeLuminance(background);
  if (backgroundLuminance === null) return '#FFFFFF';
  const darkLuminance = relativeLuminance('#0F172A') ?? 0;
  const darkContrast =
    (backgroundLuminance + 0.05) / (darkLuminance + 0.05);
  const lightContrast = 1.05 / (backgroundLuminance + 0.05);
  return darkContrast >= lightContrast ? '#0F172A' : '#FFFFFF';
}
