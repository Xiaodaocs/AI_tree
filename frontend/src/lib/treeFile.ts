import type { Event } from '@/types/event';
import type { Connection } from '@/types/tree';

/**
 * 动态主干信息
 */
export interface DynamicTrunkInfo {
  id: string;
  name: string;
  color: string;
  description?: string;
  /** 二级分类与其直接包含的事件。动态树以此字段作为唯一归属依据。 */
  categories?: DynamicCategoryInfo[];
}

export interface DynamicCategoryInfo {
  id: string;
  name: string;
  eventIds: string[];
}

/**
 * 统一的树文件格式 v2
 * 支持静态主干（4个）和动态主干（任意数量）
 */
export interface TreeFile {
  kind: 'ai-evolution-tree' | 'ai-evolution-tree-dynamic';
  version: 2;
  format?: 'dynamic' | 'static';
  exported_at: string;
  generated_at: string;
  /** 主干定义（动态格式时使用） */
  trunks?: DynamicTrunkInfo[];
  /** 所有事件节点 */
  nodes?: Event[];
  /** 关联关系 */
  connections?: Connection[];
  /** 动态格式 v2 使用 tree 包裹数据，保留以兼容现有导入文件。 */
  tree?: {
    generated_at?: string;
    trunks?: DynamicTrunkInfo[];
    nodes?: Event[];
    connections?: Connection[];
  };
}

/**
 * @deprecated 使用 DynamicTrunkInfo
 */
export type TrunkInfo = DynamicTrunkInfo;

/**
 * 解析树文件
 */
export function parseTreeFile(content: string): {
  trunks?: DynamicTrunkInfo[];
  nodes: Event[];
  connections: Connection[];
  generated_at: string;
  format: 'dynamic' | 'static';
} {
  let parsed: TreeFile;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('不是有效的 JSON 格式');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('内容不是有效的对象');
  }

  if (
    parsed.kind !== 'ai-evolution-tree' &&
    parsed.kind !== 'ai-evolution-tree-dynamic'
  ) {
    throw new Error(`不支持的文件类型: ${parsed.kind}`);
  }

  if (parsed.version !== 2) {
    throw new Error(`不支持的版本: ${parsed.version}`);
  }

  const nestedTree = parsed.tree;
  const nodes = nestedTree?.nodes ?? parsed.nodes;
  const connections = nestedTree?.connections ?? parsed.connections;
  const trunks = nestedTree?.trunks ?? parsed.trunks;

  if (!Array.isArray(nodes)) {
    throw new Error('缺少 nodes 字段或格式不正确');
  }

  return {
    trunks,
    nodes,
    connections: Array.isArray(connections) ? connections : [],
    generated_at:
      nestedTree?.generated_at ||
      parsed.generated_at ||
      parsed.exported_at ||
      new Date().toISOString(),
    format:
      parsed.format ??
      (parsed.kind === 'ai-evolution-tree-dynamic' ? 'dynamic' : 'static'),
  };
}

/**
 * 序列化为树文件
 */
export function serializeTreeFile(data: {
  trunks?: DynamicTrunkInfo[];
  nodes: Event[];
  connections: Connection[];
  generated_at?: string;
  format?: 'dynamic' | 'static';
}): string {
  const file: TreeFile = {
    kind: 'ai-evolution-tree',
    version: 2,
    format: data.format || (data.trunks ? 'dynamic' : 'static'),
    exported_at: new Date().toISOString(),
    generated_at: data.generated_at || new Date().toISOString(),
    nodes: data.nodes,
    connections: data.connections,
  };

  if (data.trunks) {
    file.trunks = data.trunks;
  }

  return JSON.stringify(file, null, 2);
}
