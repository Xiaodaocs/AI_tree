import type { Event, Trunk } from '@/types/event';

/**
 * 外部文件的一级主干映射到我们的4主干系统
 */
export interface TrunkMappingRule {
  /** 外部类别名称（category 或 trunk） */
  externalCategory: string;
  /** 映射到我们的主干 */
  targetTrunk: Trunk;
  /** 匹配关键词（用于模糊匹配） */
  keywords: string[];
}

/**
 * 默认的主干映射规则
 */
export const DEFAULT_TRUNK_MAPPING: TrunkMappingRule[] = [
  // AI大模型 → text（包含文本、图片、视频、其他）
  {
    externalCategory: 'AI大模型',
    targetTrunk: 'text',
    keywords: ['文本模型', '文本', 'text', 'language', 'llm'],
  },
  {
    externalCategory: 'AI大模型',
    targetTrunk: 'image',
    keywords: ['图片模型', '图片', 'image', 'vision', 'dall', 'midjourney', 'stable'],
  },
  {
    externalCategory: 'AI大模型',
    targetTrunk: 'video',
    keywords: ['视频模型', '视频', 'video', 'sora', 'veo', 'runway', 'kling', 'pika'],
  },
  {
    externalCategory: 'AI大模型',
    targetTrunk: 'other',
    keywords: ['其他专业模型', '其他', 'other', 'suno', 'udio', 'meshy', 'tripo'],
  },
  // Agent → text（Agent 主要使用文本交互）
  {
    externalCategory: 'Agent',
    targetTrunk: 'text',
    keywords: ['agent', '通用', '编程', '研究', '工作流', '客服', '平台', '数据', '设计'],
  },
  // 智能硬件 → other（硬件设备不属于文本/图片/视频）
  {
    externalCategory: '智能硬件',
    targetTrunk: 'other',
    keywords: ['手机', 'pc', '穿戴', '家居', '机器人', '无人机', '驾驶', '服务', '医疗'],
  },
];

/**
 * 根据产品名称和概念推断主干
 */
function inferTrunkFromProduct(
  name: string,
  category: string,
  concepts: string[]
): Trunk {
  const nameLower = name.toLowerCase();
  const categoryLower = category.toLowerCase();
  const conceptStr = concepts.join(' ').toLowerCase();

  // 图片相关
  if (
    categoryLower.includes('图片') ||
    nameLower.match(/midjourney|dall|stable|flux|imagen|firefly|通义万相|文心一格|ideogram/) ||
    conceptStr.includes('文生图') ||
    conceptStr.includes('图像生成')
  ) {
    return 'image';
  }

  // 视频相关
  if (
    categoryLower.includes('视频') ||
    nameLower.match(/sora|veo|runway|kling|pika|hunyuan|vidu|topaz|luma/) ||
    conceptStr.includes('文生视频') ||
    conceptStr.includes('视频生成')
  ) {
    return 'video';
  }

  // 硬件相关（机器人、无人机、智能家居等）
  if (
    categoryLower.includes('硬件') ||
    categoryLower.includes('机器人') ||
    categoryLower.includes('无人机') ||
    categoryLower.includes('驾驶') ||
    nameLower.match(/tesla|figure|宇树|优必选|小米|dji|waymo|apollo|boston|spot|robot/) ||
    conceptStr.includes('机器人') ||
    conceptStr.includes('无人机') ||
    conceptStr.includes('自动驾驶')
  ) {
    return 'other';
  }

  // 音乐/语音相关
  if (
    nameLower.match(/suno|udio|elevenlabs|cosyvoice/) ||
    conceptStr.includes('文生音乐') ||
    conceptStr.includes('语音合成')
  ) {
    return 'other';
  }

  // 3D 生成相关
  if (
    nameLower.match(/meshy|tripo/) ||
    conceptStr.includes('3d生成')
  ) {
    return 'other';
  }

  // 默认为文本
  return 'text';
}

/**
 * 应用主干映射到事件列表
 */
export function applyTrunkMapping(events: Event[]): Event[] {
  return events.map((event) => {
    // 如果事件已经有明确的主干，保留它
    if (event.trunk && ['text', 'image', 'video', 'other'].includes(event.trunk)) {
      return event;
    }

    // 根据产品信息推断主干
    const inferredTrunk = inferTrunkFromProduct(
      event.title || '',
      event.category || '',
      event.taxonomy_concepts || event.core_techs || []
    );

    return {
      ...event,
      trunk: inferredTrunk,
    };
  });
}

/**
 * 分析事件的类别分布
 */
export function analyzeTrunkDistribution(events: Event[]): Record<Trunk, number> {
  const distribution: Record<Trunk, number> = {
    text: 0,
    image: 0,
    video: 0,
    other: 0,
  };

  events.forEach((event) => {
    if (event.trunk && distribution[event.trunk] !== undefined) {
      distribution[event.trunk]++;
    }
  });

  return distribution;
}
