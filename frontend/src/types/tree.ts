import type {
  Event,
  TaxonomyGroupId,
  Trunk,
} from './event';

import type { DynamicTrunkInfo } from '@/lib/treeFile';

export type RelationType =
  | 'tech_support'
  | 'demand_driven'
  | 'co_evolution'
  | 'competition'
  | 'derivation';

export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'wavy' | 'double';

export interface Connection {
  id: string;
  source_id: string;
  target_id: string;
  relation_type: RelationType;
  strength: number;
  description?: string;
  color?: string;
  line_style?: LineStyle;
  has_arrow?: boolean;
}

export interface TreeResponse {
  nodes: Event[];
  connections: Connection[];
  generated_at: string;
}

export interface TreeDataset extends TreeResponse {
  source: 'api' | 'demo' | 'file';
  warning?: string;
  trunks?: DynamicTrunkInfo[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: Record<string, unknown>;
}

export type RenderQuality = 'high' | 'medium' | 'low';

export type TreeDetailLevel = 'overview' | 'branch' | 'detail';

export type TreeBranchKind =
  | 'root'
  | 'modality'
  | 'group'
  | 'concept'
  | 'twig';

export type TreePoint = [number, number, number];

/**
 * 业务事件与渲染布局分离。points、半径和标签都由确定性布局派生，
 * 因此筛选或时间轴变化不会让整棵树重新跳位。
 */
export interface TreeBranchDescriptor {
  id: string;
  parent_id?: string;
  kind: TreeBranchKind;
  depth: 0 | 1 | 2 | 3 | 4;
  label: string;
  trunk?: Trunk;
  /** 导入文件中的原始一级主干 ID；静态四模态树不需要此字段。 */
  trunk_id?: string;
  /** 动态树从文件继承的颜色，优先于四模态默认色。 */
  visual_color?: string;
  group_id?: TaxonomyGroupId | string;
  concept?: string;
  points: TreePoint[];
  start_radius: number;
  end_radius: number;
  label_position: TreePoint;
  descendant_event_ids: string[];
}

export interface ProductPlacement {
  event_id: string;
  branch_id: string;
  trunk: Trunk;
  trunk_id?: string;
  visual_color?: string;
  position: TreePoint;
  anchor: TreePoint;
  rank: number;
}

export interface TreeLayout {
  branches: TreeBranchDescriptor[];
  placements: ProductPlacement[];
  center: TreePoint;
  root_top: TreePoint;
}
