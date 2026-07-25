import type { Event } from '@/types/event';
import type { Connection, TreeResponse } from '@/types/tree';

import { normalizeTreeResponse } from './api';
import {
  parseTreeFile,
  type DynamicTrunkInfo,
} from './treeFile';

export const PROJECT_FILE_VERSION = 2;
export const PROJECT_FILE_KIND = 'ai-evolution-tree';
export const PROJECT_FILE_EXTENSION = '.aitree.json';

/**
 * 项目文件结构：
 * - kind: 固定标识符，用于区分其他 JSON 文件
 * - version: 格式版本，便于未来迁移
 * - exported_at: 导出时间 ISO 字符串
 * - generated_at: 树数据生成时间（来自后端或上次导出）
 * - tree.nodes: 所有事件节点（未筛选）
 * - tree.connections: 所有关联关系
 */
export interface ProjectFile {
  kind: typeof PROJECT_FILE_KIND;
  version: number;
  exported_at: string;
  tree: {
    generated_at: string;
    nodes: Event[];
    connections: Connection[];
  };
}

export interface ParsedProjectFile extends TreeResponse {
  trunks?: DynamicTrunkInfo[];
  format: 'dynamic' | 'static';
}

export interface ProjectExportOptions {
  nodes: readonly Event[];
  connections: readonly Connection[];
  generatedAt?: string;
  trunks?: DynamicTrunkInfo[];
}

/**
 * 将当前树数据序列化为项目文件 JSON 字符串。
 * 节点顺序按 id 排序以确保确定性。
 */
export function serializeProjectFile({
  nodes,
  connections,
  generatedAt,
  trunks,
}: ProjectExportOptions): string {
  const sortedNodes = [...nodes].sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  const sortedConnections = [...connections].sort((left, right) =>
    left.id.localeCompare(right.id),
  );

  if (trunks && trunks.length > 0) {
    return JSON.stringify(
      {
        kind: 'ai-evolution-tree-dynamic',
        version: PROJECT_FILE_VERSION,
        exported_at: new Date().toISOString(),
        tree: {
          generated_at: generatedAt ?? new Date().toISOString(),
          trunks,
          nodes: sortedNodes,
          connections: sortedConnections,
        },
      },
      null,
      2,
    );
  }

  const file: ProjectFile = {
    kind: PROJECT_FILE_KIND,
    version: PROJECT_FILE_VERSION,
    exported_at: new Date().toISOString(),
    tree: {
      generated_at: generatedAt ?? new Date().toISOString(),
      nodes: sortedNodes,
      connections: sortedConnections,
    },
  };

  return JSON.stringify(file, null, 2);
}

/**
 * 解析项目文件 JSON 字符串，返回标准化的 TreeResponse。
 * 支持多种格式：
 * 1. 统一树文件格式 v2（kind: ai-evolution-tree, version: 2）
 * 2. 完整项目文件 v1（含 kind/version/exported_at）
 * 3. 裸树数据（直接 {nodes, connections}）
 */
export function parseProjectFile(content: string): ParsedProjectFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('项目文件不是有效的 JSON 格式');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('项目文件内容无效：不是对象');
  }

  const record = parsed as Record<string, unknown>;

  // 格式 1：统一树文件格式 v2（支持动态和静态格式）
  if (
    (record.kind === PROJECT_FILE_KIND ||
      record.kind === 'ai-evolution-tree-dynamic') &&
    record.version === 2
  ) {
    try {
      const treeData = parseTreeFile(content);
      console.log(`✅ 加载树文件: ${treeData.format} 格式, ${treeData.nodes.length} 个节点`);
      if (treeData.trunks) {
        console.log(`   ${treeData.trunks.length} 个一级主干`);
      }
      return {
        nodes: treeData.nodes,
        connections: treeData.connections,
        generated_at: treeData.generated_at,
        trunks: treeData.trunks,
        format: treeData.format,
      };
    } catch (e) {
      throw new Error(`树文件解析失败: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // 格式 2：完整项目文件 v1
  if (record.kind === PROJECT_FILE_KIND) {
    if (typeof record.version !== 'number') {
      throw new Error('项目文件缺少 version 字段');
    }
    if (record.version > PROJECT_FILE_VERSION) {
      throw new Error(
        `项目文件版本 ${record.version} 高于当前支持的版本 ${PROJECT_FILE_VERSION}，请升级应用`,
      );
    }
    const tree = record.tree;
    if (!tree || typeof tree !== 'object') {
      throw new Error('项目文件缺少 tree 字段');
    }
    const treeRecord = tree as Record<string, unknown>;
    return {
      ...normalizeTreeResponse({
      nodes: treeRecord.nodes,
      connections: treeRecord.connections,
      generated_at: treeRecord.generated_at,
      }),
      format: 'static',
    };
  }

  // 格式 2：裸树数据
  if (Array.isArray(record.nodes) || Array.isArray(record.connections)) {
    return { ...normalizeTreeResponse(record), format: 'static' };
  }

  throw new Error('无法识别的项目文件格式：缺少 kind 或 nodes 字段');
}

/**
 * 生成导出文件名：ai-evolution-tree-YYYYMMDD-HHmm.aitree.json
 */
export function generateExportFilename(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  return `ai-evolution-tree-${year}${month}${day}-${hour}${minute}${PROJECT_FILE_EXTENSION}`;
}
