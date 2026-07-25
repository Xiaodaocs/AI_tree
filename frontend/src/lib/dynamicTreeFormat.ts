import type { Event, Trunk } from '@/types/event';

/**
 * 动态树文件格式 - 支持可变数量的一级主干
 */
export interface DynamicTreeFile {
  kind: 'ai-evolution-tree-dynamic';
  version: 2;
  exported_at: string;
  tree: {
    generated_at: string;
    /** 一级主干定义（支持任意数量） */
    trunks: TrunkDefinition[];
    /** 所有事件节点 */
    nodes: Event[];
    /** 关联关系 */
    connections: import('@/types/tree').Connection[];
  };
}

export interface TrunkDefinition {
  /** 主干唯一标识 */
  id: string;
  /** 主干名称（如：AI大模型、Agent、智能硬件） */
  name: string;
  /** 主干颜色 */
  color: string;
  /** 主干描述 */
  description?: string;
  /** 该主干下的子类别 */
  categories: CategoryDefinition[];
}

export interface CategoryDefinition {
  /** 类别ID */
  id: string;
  /** 类别名称 */
  name: string;
  /** 该类别下的事件ID列表 */
  eventIds: string[];
}

/**
 * 将外部数据转换为动态树格式
 */
export function convertToDynamicTreeFormat(
  categories: Array<{
    name: string;
    color: string;
    subs: Array<{
      name: string;
      products: Array<[string, string, number, string[]]>;
    }>;
  }>,
  generatedAt: string = new Date().toISOString()
): DynamicTreeFile {
  const trunks: TrunkDefinition[] = [];
  const nodes: Event[] = [];
  let nodeId = 1;

  categories.forEach((category, categoryIndex) => {
    const trunkId = `trunk-${categoryIndex}`;
    const categoriesForTrunk: CategoryDefinition[] = [];

    category.subs.forEach((sub, subIndex) => {
      const categoryId = `${trunkId}-cat-${subIndex}`;
      const eventIds: string[] = [];

      sub.products.forEach((product) => {
        const [name, version, influence, concepts] = product;
        const eventId = `node-${nodeId++}`;
        eventIds.push(eventId);

        // 推断主干（这里需要根据你的映射逻辑来确定）
        const inferredTrunk = inferTrunkFromCategory(category.name, sub.name);

        // 确定重要性（1-10）
        const importance = Math.min(10, Math.max(1, influence / 100));

        // 确定里程碑等级
        let milestone_level: Event['milestone_level'] = 'D';
        if (importance >= 9) milestone_level = 'S';
        else if (importance >= 7.5) milestone_level = 'A';
        else if (importance >= 5) milestone_level = 'B';
        else if (importance >= 3.5) milestone_level = 'C';

        nodes.push({
          id: eventId,
          title: name,
          summary: `${name} ${version}`,
          date: generatedAt.split('T')[0],
          source: 'external-dynamic',
          trunk: inferredTrunk,
          category: category.name,
          subcategory: sub.name,
          open_source: concepts.includes('开源') ? 'open' : 'closed',
          country: inferCountry(name),
          architecture: inferArchitecture(concepts),
          core_techs: inferCoreTechs(concepts),
          importance,
          sentiment: 0,
          milestone_level,
          position: [0, 0, 0],
          size: importance * 0.1,
          color: category.color,
          shape: inferShape(inferredTrunk),
          glow_color: milestone_level === 'S' ? '#FFD700' : category.color,
          is_new: false,
          company: name,
          version,
          related_count: 0,
          tags: concepts,
          taxonomy_concepts: concepts,
          metadata: {
            influence,
            source: 'ai-tree-3d.html',
          },
        });
      });

      categoriesForTrunk.push({
        id: categoryId,
        name: sub.name,
        eventIds,
      });
    });

    trunks.push({
      id: trunkId,
      name: category.name,
      color: category.color,
      description: `${category.name}相关技术`,
      categories: categoriesForTrunk,
    });
  });

  return {
    kind: 'ai-evolution-tree-dynamic',
    version: 2,
    exported_at: new Date().toISOString(),
    tree: {
      generated_at: generatedAt,
      trunks,
      nodes,
      connections: [],
    },
  };
}

/**
 * 推断主干
 */
function inferTrunkFromCategory(categoryName: string, subName: string): Trunk {
  const name = `${categoryName} ${subName}`.toLowerCase();

  if (name.includes('图片') || name.includes('image')) return 'image';
  if (name.includes('视频') || name.includes('video')) return 'video';
  if (name.includes('硬件') || name.includes('机器人') || name.includes('无人机')) return 'other';
  return 'text';
}

/**
 * 推断国家
 */
function inferCountry(productName: string): Event['country'] {
  const chinese = ['豆包', '通义', '文心', 'Kimi', '智谱', '讯飞', 'MiniMax', '宇树', '优必选', '小米', '蔚蓝', '云深处', 'DJI', '亿航', '百度', 'Pony', 'AutoX', '小马', 'Momenta', '普渡', '擎朗', '高仙', '云迹', '优地', '微创', 'Honor', '华为', 'OPPO', 'vivo', '小米15', '可灵', '即梦', 'Vidu', 'HunyuanVideo', 'Dify', 'Coze', 'MetaGPT', 'ChatDev', '小度', '天猫精灵', '小爱', 'Roborock', 'Dreame', '智元', '开普勒', 'Fourier', '宇树H1', '宇树G1', '优必选Walker', 'Fourier GR-2', '智元远征', '开普勒K2', '宇树Go2', '宇树B2', '小米CyberDog', '蔚蓝科技Alice', '云深处绝影X30', 'DJI Mavic', 'DJI Avata', 'Autel EVO', 'DJI机场', '亿航EH216', '百度Apollo', 'Pony.ai', 'AutoX', '小马智行', 'Momenta', '普渡贝尔拉', '擎朗T10', '高仙机器人', '云迹科技', '优地科技', '软银Pepper', '微创图迈', '可灵', '即梦'];
  const japanese = ['FANUC', '软银'];

  if (chinese.some(name => productName.includes(name))) return 'china';
  if (japanese.some(name => productName.includes(name))) return 'japan';
  if (productName.includes('Mistral') || productName.includes('Mixtral') || productName.includes('Universal Robots')) return 'europe';
  return 'us';
}

/**
 * 推断架构
 */
function inferArchitecture(concepts: string[]): Event['architecture'] {
  if (concepts.includes('MoE混合专家')) return 'MoE混合专家';
  if (concepts.includes('扩散模型')) return 'Diffusion';
  if (concepts.includes('Transformer')) return 'Decoder-Only';
  if (concepts.includes('端到端')) return 'Decoder-Only';
  return 'other';
}

/**
 * 推断核心技术
 */
function inferCoreTechs(concepts: string[]): Event['core_techs'] {
  const techs: Event['core_techs'] = [];

  if (concepts.includes('RLHF')) techs.push('RLHF对齐');
  if (concepts.some(c => c.includes('上下文'))) techs.push('超长上下文');
  if (concepts.includes('RAG检索增强')) techs.push('知识增强');
  if (concepts.includes('多模态')) techs.push('视觉跨模态');
  if (concepts.includes('实时联网')) techs.push('实时联网');
  if (concepts.some(c => c.includes('Agent'))) techs.push('Agent原生');
  if (concepts.includes('代码生成')) techs.push('代码专项微调');
  if (concepts.includes('思维链CoT')) techs.push('数学推理增强');
  if (concepts.includes('扩散模型')) techs.push('扩散生成');
  if (concepts.includes('视频')) techs.push('视频时序建模');
  if (concepts.includes('语音')) techs.push('语音原生融合');

  return techs.length > 0 ? techs : [];
}

/**
 * 推断形状
 */
function inferShape(trunk: Trunk): Event['shape'] {
  if (trunk === 'text') return 'diamond';
  if (trunk === 'image') return 'cube';
  if (trunk === 'video') return 'octahedron';
  return 'sphere';
}

/**
 * 解析动态树格式
 */
export function parseDynamicTreeFormat(content: string): {
  trunks: TrunkDefinition[];
  nodes: Event[];
  connections: import('@/types/tree').Connection[];
  generated_at: string;
} {
  const parsed = JSON.parse(content) as DynamicTreeFile;

  if (parsed.kind !== 'ai-evolution-tree-dynamic') {
    throw new Error('不是动态树格式文件');
  }

  if (parsed.version !== 2) {
    throw new Error(`不支持的版本: ${parsed.version}`);
  }

  return parsed.tree;
}

/**
 * 序列化为动态树格式
 */
export function serializeDynamicTreeFormat(data: {
  trunks: TrunkDefinition[];
  nodes: Event[];
  connections: import('@/types/tree').Connection[];
  generated_at?: string;
}): string {
  const file: DynamicTreeFile = {
    kind: 'ai-evolution-tree-dynamic',
    version: 2,
    exported_at: new Date().toISOString(),
    tree: {
      generated_at: data.generated_at || new Date().toISOString(),
      trunks: data.trunks,
      nodes: data.nodes,
      connections: data.connections,
    },
  };

  return JSON.stringify(file, null, 2);
}
