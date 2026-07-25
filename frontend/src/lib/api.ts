import type {
  CoreTech,
  Event,
  EventMetadata,
  EventTaxonomy,
  MilestoneLevel,
  NodeShape,
  TaxonomyGroupId,
  TaxonomyPath,
  Trunk,
} from '@/types/event';
import type { FilterOptions } from '@/types/filter';
import type {
  Connection,
  LineStyle,
  RelationType,
  TreeDataset,
  TreeResponse,
} from '@/types/tree';
import type { DynamicTrunkInfo } from '@/lib/treeFile';

import {
  computeNodeSize,
  MILESTONE_STYLES,
  RELATION_COLORS,
  TRUNK_COLORS,
} from './colors';
import {
  cloneStaticFilterOptions,
  normalizeArchitecture,
  normalizeCoreTech,
  normalizeCountry,
  normalizeFilterOptions,
  normalizeOpenSource,
  normalizeTrunk,
} from './filterDefinitions';
import { DEMO_TREE } from './mockData';
import { TECHNOLOGY_TAXONOMY } from './referenceTaxonomy';
import { firstSafeExternalUrl } from './utils';

export const DEFAULT_API_BASE_URL = 'http://localhost:8000';
// 本地后端未启动时尽快进入演示模式；仍保留一次重试避免短暂抖动。
export const DEFAULT_REQUEST_TIMEOUT_MS = 2_500;
export const DEFAULT_REQUEST_RETRIES = 1;

export interface ApiRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  retries?: number;
}

export interface TreeSocketUpdate {
  kind: 'merge' | 'replace' | 'refetch';
  nodes: Event[];
  connections: Connection[];
  generatedAt?: string;
}

type SignalOrOptions = AbortSignal | ApiRequestOptions | undefined;
type UnknownRecord = Record<string, unknown>;

const MILESTONE_LEVELS = new Set<MilestoneLevel>(['S', 'A', 'B', 'C', 'D']);
const NODE_SHAPES = new Set<NodeShape>([
  'sphere',
  'diamond',
  'cube',
  'octahedron',
  'icosahedron',
  'cylinder',
  'torus',
]);
const RELATION_TYPES = new Set<RelationType>([
  'tech_support',
  'demand_driven',
  'co_evolution',
  'competition',
  'derivation',
]);
const LINE_STYLES = new Set<LineStyle>([
  'solid',
  'dashed',
  'dotted',
  'wavy',
  'double',
]);
const TAXONOMY_GROUP_IDS = new Set<TaxonomyGroupId>(
  TECHNOLOGY_TAXONOMY.map((group) => group.id),
);

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstDefined(
  record: UnknownRecord,
  keys: readonly string[],
): unknown {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const result = String(value).trim();
  return result.length > 0 ? result : null;
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'y', '是'].includes(normalized)) return true;
    if (['false', '0', 'no', 'n', '否'].includes(normalized)) return false;
  }
  return fallback;
}

function normalizeDate(value: unknown, fallback = '1970-01-01'): string {
  if (
    typeof value !== 'string' &&
    typeof value !== 'number' &&
    !(value instanceof Date)
  ) {
    return fallback;
  }

  let candidate: string | number | Date = value;
  if (typeof candidate === 'number' && Math.abs(candidate) < 10_000_000_000) {
    candidate *= 1_000;
  }

  const date = candidate instanceof Date ? candidate : new Date(candidate);
  return Number.isNaN(date.getTime())
    ? fallback
    : date.toISOString().slice(0, 10);
}

function normalizeTimestamp(value: unknown): string {
  if (
    typeof value !== 'string' &&
    typeof value !== 'number' &&
    !(value instanceof Date)
  ) {
    return new Date().toISOString();
  }

  let candidate: string | number | Date = value;
  if (typeof candidate === 'number' && Math.abs(candidate) < 10_000_000_000) {
    candidate *= 1_000;
  }
  const date = candidate instanceof Date ? candidate : new Date(candidate);
  return Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();
}

function normalizeMilestone(
  value: unknown,
  importance: number,
): MilestoneLevel {
  const candidate = asNonEmptyString(value)?.toUpperCase() as
    | MilestoneLevel
    | undefined;
  if (candidate && MILESTONE_LEVELS.has(candidate)) return candidate;
  if (importance >= 9) return 'S';
  if (importance >= 7.5) return 'A';
  if (importance >= 5) return 'B';
  if (importance >= 3.5) return 'C';
  return 'D';
}

function normalizeShape(value: unknown): NodeShape {
  const candidate = asNonEmptyString(value)?.toLowerCase() as
    | NodeShape
    | undefined;
  return candidate && NODE_SHAPES.has(candidate) ? candidate : 'sphere';
}

function normalizePosition(
  record: UnknownRecord,
): [number, number, number] {
  const rawPosition = firstDefined(record, [
    'position',
    'coordinates',
    'coordinate',
  ]);
  if (Array.isArray(rawPosition) && rawPosition.length >= 3) {
    const values = rawPosition.slice(0, 3).map(asFiniteNumber);
    if (values.every((value) => value !== null)) {
      return values as [number, number, number];
    }
  }

  if (isRecord(rawPosition)) {
    const x = asFiniteNumber(firstDefined(rawPosition, ['x', '0']));
    const y = asFiniteNumber(firstDefined(rawPosition, ['y', '1']));
    const z = asFiniteNumber(firstDefined(rawPosition, ['z', '2']));
    if (x !== null && y !== null && z !== null) return [x, y, z];
  }

  const x = asFiniteNumber(firstDefined(record, ['position_x', 'positionX']));
  const y = asFiniteNumber(firstDefined(record, ['position_y', 'positionY']));
  const z = asFiniteNumber(firstDefined(record, ['position_z', 'positionZ']));
  if (x !== null && y !== null && z !== null) return [x, y, z];

  // 新场景使用独立的确定性树布局；该字段只为兼容旧后端接口保留。
  return [0, 0, 0];
}

function normalizeStringArray(value: unknown): string[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/[,，;；|]/)
      : [];

  return [
    ...new Set(
      values
        .map(asNonEmptyString)
        .filter((item): item is string => item !== null),
    ),
  ];
}

function normalizeCoreTechs(value: unknown): CoreTech[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/[,，;；|]/)
      : [];
  const normalized = values
    .map(normalizeCoreTech)
    .filter((item): item is CoreTech => item !== null);
  return [...new Set(normalized)];
}

function normalizeMetadata(value: unknown): EventMetadata | undefined {
  if (!isRecord(value)) return undefined;
  return { ...value };
}

function normalizeTaxonomyPath(
  value: unknown,
  fallbackTrunk: Trunk,
): TaxonomyPath | null {
  if (!isRecord(value)) return null;
  const concept = asNonEmptyString(
    firstDefined(value, ['concept', 'concept_label', 'conceptLabel', 'name']),
  );
  const groupId = asNonEmptyString(
    firstDefined(value, ['group_id', 'groupId', 'family_id', 'familyId']),
  ) as TaxonomyGroupId | null;
  if (!concept || !groupId || !TAXONOMY_GROUP_IDS.has(groupId)) return null;
  const modality =
    normalizeTrunk(firstDefined(value, ['modality', 'trunk'])) ??
    fallbackTrunk;
  return {
    modality,
    group_id: groupId,
    concept,
    is_primary: asBoolean(
      firstDefined(value, ['is_primary', 'isPrimary']),
      false,
    ),
  };
}

function normalizeEventTaxonomy(
  input: UnknownRecord,
  trunk: Trunk,
): {
  taxonomy?: EventTaxonomy;
  taxonomyConcepts?: string[];
} {
  const taxonomyRecord = isRecord(input.taxonomy) ? input.taxonomy : {};
  const rawConcepts = [
    ...normalizeStringArray(
      firstDefined(taxonomyRecord, ['raw_concepts', 'rawConcepts']),
    ),
    ...normalizeStringArray(
      firstDefined(input, ['taxonomy_concepts', 'taxonomyConcepts']),
    ),
  ];
  const paths = (
    Array.isArray(taxonomyRecord.paths) ? taxonomyRecord.paths : []
  )
    .map((path) => normalizeTaxonomyPath(path, trunk))
    .filter((path): path is TaxonomyPath => path !== null);

  const rawPrimary =
    firstDefined(taxonomyRecord, ['primary_path', 'primaryPath']) ??
    firstDefined(input, ['primary_path', 'primaryPath']);
  const explicitPrimary = normalizeTaxonomyPath(rawPrimary, trunk);
  if (
    explicitPrimary &&
    !paths.some(
      (path) =>
        path.modality === explicitPrimary.modality &&
        path.group_id === explicitPrimary.group_id &&
        path.concept === explicitPrimary.concept,
    )
  ) {
    paths.unshift(explicitPrimary);
  }
  paths.forEach((path) => rawConcepts.push(path.concept));
  const concepts = [...new Set(rawConcepts)];
  const primary =
    (explicitPrimary &&
      paths.find(
        (path) =>
          path.modality === explicitPrimary.modality &&
          path.group_id === explicitPrimary.group_id &&
          path.concept === explicitPrimary.concept,
      )) ||
    paths.find((path) => path.is_primary);
  const normalizedPaths = paths.map((path) => ({
    ...path,
    is_primary: Boolean(
      primary &&
        path.modality === primary.modality &&
        path.group_id === primary.group_id &&
        path.concept === primary.concept,
    ),
  }));

  if (concepts.length === 0 && normalizedPaths.length === 0) return {};
  return {
    taxonomyConcepts: concepts,
    taxonomy: {
      version: 'llm-tree-2026-07',
      raw_concepts: concepts,
      paths: normalizedPaths,
      ...(primary
        ? {
            primary_path: {
              ...primary,
              is_primary: true,
            },
          }
        : {}),
    },
  };
}

function optionalString(value: unknown): string | undefined {
  return asNonEmptyString(value) ?? undefined;
}

/**
 * 将一个未知后端节点收敛为场景可以安全渲染的 Event。
 * 非对象项会被丢弃；对象内部的缺省或非法字段则使用保守默认值。
 */
export function normalizeEvent(
  input: unknown,
  index = 0,
): Event | null {
  if (!isRecord(input)) return null;

  const id =
    asNonEmptyString(
      firstDefined(input, ['id', 'event_id', 'eventId', 'source_id']),
    ) ?? `event-${index + 1}`;
  const title =
    asNonEmptyString(firstDefined(input, ['title', 'name'])) ?? '未命名事件';
  const trunk =
    normalizeTrunk(firstDefined(input, ['trunk', 'modality', 'branch'])) ??
    'other';
  const category =
    asNonEmptyString(firstDefined(input, ['category', 'series'])) ??
    'uncategorized';
  const subcategory =
    asNonEmptyString(firstDefined(input, ['subcategory', 'sub_category'])) ??
    category;
  const importance = clamp(
    asFiniteNumber(firstDefined(input, ['importance', 'score'])) ?? 5,
    1,
    10,
  );
  const milestoneLevel = normalizeMilestone(
    firstDefined(input, ['milestone_level', 'milestoneLevel', 'level']),
    importance,
  );
  const sizeCandidate = asFiniteNumber(
    firstDefined(input, ['size', 'node_size', 'nodeSize']),
  );
  const metadata = normalizeMetadata(input.metadata);
  const company =
    optionalString(input.company) ?? optionalString(metadata?.company);
  const version =
    optionalString(input.version) ?? optionalString(metadata?.version);
  const sentiment = asFiniteNumber(input.sentiment);
  const sourceUrl = firstSafeExternalUrl(
    input.source_url,
    input.sourceUrl,
    input.url,
    input.link,
  );
  const normalizedTaxonomy = normalizeEventTaxonomy(input, trunk);

  return {
    id,
    title,
    summary:
      asNonEmptyString(firstDefined(input, ['summary', 'description'])) ?? '',
    date: normalizeDate(
      firstDefined(input, [
        'date',
        'published_at',
        'publishedAt',
        'created_at',
        'createdAt',
      ]),
    ),
    source: optionalString(input.source),
    ...(sourceUrl ? { source_url: sourceUrl, url: sourceUrl } : {}),
    trunk,
    category,
    subcategory,
    open_source:
      normalizeOpenSource(
        firstDefined(input, [
          'open_source',
          'openSource',
          'open_source_status',
          'is_open_source',
        ]),
      ) ?? 'closed',
    country:
      normalizeCountry(firstDefined(input, ['country', 'region'])) ?? 'other',
    architecture:
      normalizeArchitecture(
        firstDefined(input, ['architecture', 'arch', 'model_architecture']),
      ) ?? 'other',
    core_techs: normalizeCoreTechs(
      firstDefined(input, [
        'core_techs',
        'coreTechs',
        'core_technologies',
        'technologies',
      ]),
    ),
    importance,
    ...(sentiment !== null ? { sentiment: clamp(sentiment, -1, 1) } : {}),
    milestone_level: milestoneLevel,
    position: normalizePosition(input),
    size:
      sizeCandidate !== null && sizeCandidate > 0
        ? clamp(sizeCandidate, 0.05, 20)
        : computeNodeSize(importance, milestoneLevel),
    color:
      asNonEmptyString(firstDefined(input, ['color', 'node_color'])) ??
      TRUNK_COLORS[trunk].base,
    shape: normalizeShape(firstDefined(input, ['shape', 'node_shape'])),
    glow_color:
      optionalString(firstDefined(input, ['glow_color', 'glowColor'])) ??
      MILESTONE_STYLES[milestoneLevel].glowColor ??
      TRUNK_COLORS[trunk].glow,
    is_new: asBoolean(
      firstDefined(input, ['is_new', 'isNew', 'new']),
      false,
    ),
    ...(company ? { company } : {}),
    ...(version ? { version } : {}),
    related_count: Math.max(
      0,
      Math.trunc(
        asFiniteNumber(
          firstDefined(input, [
            'related_count',
            'relatedCount',
            'connections_count',
          ]),
        ) ?? 0,
      ),
    ),
    tags: normalizeStringArray(input.tags),
    ...(normalizedTaxonomy.taxonomyConcepts
      ? { taxonomy_concepts: normalizedTaxonomy.taxonomyConcepts }
      : {}),
    ...(normalizedTaxonomy.taxonomy
      ? { taxonomy: normalizedTaxonomy.taxonomy }
      : {}),
    ...(metadata ? { metadata } : {}),
  };
}

function normalizeRelationType(value: unknown): RelationType {
  const raw = asNonEmptyString(value)
    ?.normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s–—-]+/g, '_');

  if (raw && RELATION_TYPES.has(raw as RelationType)) {
    return raw as RelationType;
  }

  const aliases: Record<string, RelationType> = {
    support: 'tech_support',
    technical_support: 'tech_support',
    technology_support: 'tech_support',
    demand: 'demand_driven',
    driven: 'demand_driven',
    coevolution: 'co_evolution',
    cooperation: 'co_evolution',
    competitive: 'competition',
    compete: 'competition',
    derived: 'derivation',
    derivative: 'derivation',
  };
  return raw ? (aliases[raw] ?? 'tech_support') : 'tech_support';
}

function extractIdentifier(value: unknown): string | null {
  if (isRecord(value)) {
    return asNonEmptyString(
      firstDefined(value, ['id', 'event_id', 'eventId', 'value']),
    );
  }
  return asNonEmptyString(value);
}

/**
 * 兼容以下三类关系字段：
 * - source_id / target_id / relation_type
 * - source_event_id / target_event_id / relation_type
 * - sourceId / targetId / relationType（也兼容旧文档里的 type）
 */
export function normalizeConnection(
  input: unknown,
  index = 0,
): Connection | null {
  if (!isRecord(input)) return null;

  const sourceId = extractIdentifier(
    firstDefined(input, [
      'source_id',
      'source_event_id',
      'sourceId',
      'sourceEventId',
      'source',
    ]),
  );
  const targetId = extractIdentifier(
    firstDefined(input, [
      'target_id',
      'target_event_id',
      'targetId',
      'targetEventId',
      'target',
    ]),
  );
  if (!sourceId || !targetId || sourceId === targetId) return null;

  const relationType = normalizeRelationType(
    firstDefined(input, [
      'relation_type',
      'relationType',
      'type',
      'relation',
    ]),
  );
  const relationDefaults = RELATION_COLORS[relationType];
  const rawLineStyle = asNonEmptyString(
    firstDefined(input, ['line_style', 'lineStyle']),
  )?.toLowerCase() as LineStyle | undefined;
  const strength = clamp(
    asFiniteNumber(firstDefined(input, ['strength', 'weight'])) ?? 0.5,
    0,
    1,
  );

  return {
    id:
      asNonEmptyString(firstDefined(input, ['id', 'connection_id'])) ??
      `connection-${sourceId}-${targetId}-${relationType}-${index}`,
    source_id: sourceId,
    target_id: targetId,
    relation_type: relationType,
    strength,
    description: optionalString(
      firstDefined(input, ['description', 'summary']),
    ),
    color:
      optionalString(firstDefined(input, ['color', 'line_color'])) ??
      relationDefaults.color,
    line_style:
      rawLineStyle && LINE_STYLES.has(rawLineStyle)
        ? rawLineStyle
        : relationDefaults.lineStyle,
    has_arrow: asBoolean(
      firstDefined(input, ['has_arrow', 'hasArrow', 'directed']),
      relationDefaults.hasArrow,
    ),
  };
}

function unwrapApiEnvelope(input: unknown): unknown {
  if (!isRecord(input)) return input;
  if ('success' in input) {
    if (input.success !== true) {
      throw new Error(
        asNonEmptyString(input.error ?? input.message) ?? 'API 返回失败状态',
      );
    }
    if (input.data === undefined || input.data === null) {
      throw new Error('API 成功响应缺少 data 字段');
    }
    return input.data;
  }

  if (
    isRecord(input.data) &&
    !Array.isArray(input.nodes) &&
    !Array.isArray(input.connections)
  ) {
    return input.data;
  }
  return input;
}

/**
 * 接受裸 TreeResponse 或统一的 { success, data } 响应。
 */
export function normalizeTreeResponse(input: unknown): TreeResponse {
  let unwrapped: unknown;
  try {
    unwrapped = unwrapApiEnvelope(input);
  } catch {
    unwrapped = {};
  }
  const payload = isRecord(unwrapped) ? unwrapped : {};
  const rawNodes = Array.isArray(payload.nodes)
    ? payload.nodes
    : Array.isArray(payload.events)
      ? payload.events
      : [];
  const rawConnections = Array.isArray(payload.connections)
    ? payload.connections
    : Array.isArray(payload.links)
      ? payload.links
      : Array.isArray(payload.edges)
        ? payload.edges
        : [];

  const nodesById = new Map<string, Event>();
  rawNodes.forEach((node, index) => {
    const normalized = normalizeEvent(node, index);
    if (normalized) nodesById.set(normalized.id, normalized);
  });

  const connectionsByRelation = new Map<string, Connection>();
  rawConnections.forEach((connection, index) => {
    const normalized = normalizeConnection(connection, index);
    if (!normalized) return;
    const key = [
      normalized.source_id,
      normalized.target_id,
      normalized.relation_type,
    ].join('\u0000');
    connectionsByRelation.set(key, normalized);
  });

  return {
    nodes: [...nodesById.values()],
    connections: [...connectionsByRelation.values()],
    generated_at: normalizeTimestamp(
      firstDefined(payload, [
        'generated_at',
        'generatedAt',
        'last_updated',
        'lastUpdated',
      ]) ??
        (isRecord(payload.meta)
          ? firstDefined(payload.meta, ['last_updated', 'lastUpdated'])
          : undefined),
    ),
  };
}

type PublicEnvName =
  | 'NEXT_PUBLIC_API_URL'
  | 'NEXT_PUBLIC_API_BASE_URL'
  | 'NEXT_PUBLIC_WS_URL';

function readPublicEnv(name: PublicEnvName): string | undefined {
  if (typeof process === 'undefined') return undefined;
  // Next.js 只会把静态属性访问内联进客户端 bundle，不能改成 process.env[name]。
  const rawValue =
    name === 'NEXT_PUBLIC_API_URL'
      ? process.env.NEXT_PUBLIC_API_URL
      : name === 'NEXT_PUBLIC_API_BASE_URL'
        ? process.env.NEXT_PUBLIC_API_BASE_URL
        : process.env.NEXT_PUBLIC_WS_URL;
  const value = rawValue?.trim();
  return value ? value : undefined;
}

function browserOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return DEFAULT_API_BASE_URL;
}

function toUrl(value: string): URL {
  return new URL(value, browserOrigin());
}

export function getApiBaseUrl(): string {
  return (
    readPublicEnv('NEXT_PUBLIC_API_URL') ??
    readPublicEnv('NEXT_PUBLIC_API_BASE_URL') ??
    DEFAULT_API_BASE_URL
  ).replace(/\/+$/, '');
}

export const API_BASE_URL = getApiBaseUrl();
export const API_URL = API_BASE_URL;

function buildApiEndpoint(endpoint: '/api/v1/tree' | '/api/v1/filters/options'): string {
  const url = toUrl(getApiBaseUrl());
  const pathname = url.pathname.replace(/\/+$/, '');
  const markerIndex = pathname.toLowerCase().lastIndexOf('/api/v1');
  const prefix = markerIndex >= 0 ? pathname.slice(0, markerIndex) : pathname;
  url.pathname = `${prefix}${endpoint}`.replace(/\/{2,}/g, '/');
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

export function getTreeApiUrl(): string {
  return buildApiEndpoint('/api/v1/tree');
}

export function getFilterOptionsApiUrl(): string {
  return buildApiEndpoint('/api/v1/filters/options');
}

export function getWebSocketUrl(): string {
  const override = readPublicEnv('NEXT_PUBLIC_WS_URL');
  const base = override ?? getApiBaseUrl();
  const url = toUrl(base);
  url.protocol = url.protocol === 'https:' || url.protocol === 'wss:' ? 'wss:' : 'ws:';

  if (override) {
    if (url.pathname === '' || url.pathname === '/') url.pathname = '/ws/tree';
    return url.toString().replace(/\/$/, '');
  }

  const pathname = url.pathname.replace(/\/+$/, '');
  const markerIndex = pathname.toLowerCase().lastIndexOf('/api/v1');
  const prefix = markerIndex >= 0 ? pathname.slice(0, markerIndex) : pathname;
  url.pathname = `${prefix}/ws/tree`.replace(/\/{2,}/g, '/');
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

export const WS_URL = getWebSocketUrl();

function isAbortSignal(value: unknown): value is AbortSignal {
  return (
    typeof value === 'object' &&
    value !== null &&
    'aborted' in value &&
    typeof (value as AbortSignal).addEventListener === 'function'
  );
}

function normalizeRequestOptions(input: SignalOrOptions): ApiRequestOptions {
  return isAbortSignal(input) ? { signal: input } : (input ?? {});
}

function abortError(message = '请求已取消'): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException(message, 'AbortError');
  }
  const error = new Error(message);
  error.name = 'AbortError';
  return error;
}

function timeoutError(timeoutMs: number): Error {
  const error = new Error(`请求在 ${timeoutMs}ms 后超时`);
  error.name = 'TimeoutError';
  return error;
}

function isCallerAbort(error: unknown, signal?: AbortSignal): boolean {
  return Boolean(
    signal?.aborted ||
      (error instanceof Error &&
        error.name === 'AbortError' &&
        signal?.aborted),
  );
}

/**
 * 每次尝试都有独立超时控制；retries=1 表示首次失败后再请求一次。
 */
export async function requestJson(
  url: string,
  input?: SignalOrOptions,
): Promise<unknown> {
  const options = normalizeRequestOptions(input);
  const retries = Math.max(
    0,
    Math.trunc(options.retries ?? DEFAULT_REQUEST_RETRIES),
  );
  const timeoutMs = Math.max(
    1,
    Math.trunc(options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS),
  );
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (options.signal?.aborted) {
      throw options.signal.reason ?? abortError();
    }

    const controller = new AbortController();
    let didTimeout = false;
    const forwardAbort = () => {
      controller.abort(options.signal?.reason ?? abortError());
    };
    options.signal?.addEventListener('abort', forwardAbort, { once: true });
    const timeoutId = globalThis.setTimeout(() => {
      didTimeout = true;
      controller.abort(timeoutError(timeoutMs));
    }, timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(
          `API 请求失败：${response.status} ${response.statusText}`.trim(),
        );
      }
      return await response.json();
    } catch (error) {
      lastError = didTimeout ? timeoutError(timeoutMs) : error;
      if (isCallerAbort(error, options.signal)) throw lastError;
    } finally {
      globalThis.clearTimeout(timeoutId);
      options.signal?.removeEventListener('abort', forwardAbort);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('API 请求失败');
}

function describeError(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return '未知网络错误';
}

function demoDataset(warning: string): TreeDataset {
  return {
    ...normalizeTreeResponse(DEMO_TREE),
    source: 'demo',
    warning,
  };
}

export async function fetchTreeData(
  input?: SignalOrOptions,
): Promise<TreeDataset> {
  const options = normalizeRequestOptions(input);
  try {
    const raw = await requestJson(getTreeApiUrl(), options);
    const payload = unwrapApiEnvelope(raw);
    if (!isRecord(payload) || !Array.isArray(payload.nodes)) {
      throw new Error('树数据格式无效：缺少 nodes 数组');
    }

    // 透传后端返回的 trunks 层级，驱动动态主干布局（dynamicTreeLayout）。
    const trunks = Array.isArray(payload.trunks)
      ? (payload.trunks as DynamicTrunkInfo[])
      : undefined;

    return {
      ...normalizeTreeResponse(payload),
      source: 'api',
      ...(trunks ? { trunks } : {}),
    };
  } catch (error) {
    if (isCallerAbort(error, options.signal)) throw error;
    return demoDataset(
      `后端暂时不可用，当前展示内置演示数据。原因：${describeError(error)}`,
    );
  }
}

export const fetchTree = fetchTreeData;

export async function fetchFilterOptions(
  input?: SignalOrOptions,
): Promise<FilterOptions> {
  const options = normalizeRequestOptions(input);
  try {
    const raw = await requestJson(getFilterOptionsApiUrl(), options);
    const payload = unwrapApiEnvelope(raw);
    if (!isRecord(payload)) {
      throw new Error('筛选选项格式无效');
    }
    return normalizeFilterOptions(payload);
  } catch (error) {
    if (isCallerAbort(error, options.signal)) throw error;
    // 筛选器有完整静态定义，失败不应阻塞主场景或污染浏览器控制台。
    return cloneStaticFilterOptions();
  }
}

function parseSocketJson(input: unknown): unknown {
  if (typeof input !== 'string') return input;
  try {
    return JSON.parse(input) as unknown;
  } catch {
    return null;
  }
}

function normalizeSocketType(value: unknown): string {
  return (
    asNonEmptyString(value)
      ?.toLowerCase()
      .replace(/[\s–—-]+/g, '_') ?? ''
  );
}

/**
 * 兼容裸消息、{ success, data }、{ channel, data }、{ type, data }、
 * { type, payload } 和 { tree } 等常见 WebSocket 外壳。
 */
export function normalizeTreeSocketMessage(
  message: unknown,
): TreeSocketUpdate | null {
  let body = parseSocketJson(message);
  if (!body) return null;

  let messageType = '';
  for (let depth = 0; depth < 5 && isRecord(body); depth += 1) {
    messageType =
      normalizeSocketType(
        firstDefined(body, ['type', 'event', 'action', 'message_type']),
      ) || messageType;

    const hasTreeArrays =
      Array.isArray(body.nodes) ||
      Array.isArray(body.connections) ||
      Array.isArray(body.events) ||
      Array.isArray(body.links);
    if (hasTreeArrays) break;

    const nested = firstDefined(body, ['data', 'payload', 'tree', 'update']);
    if (nested === undefined || nested === null || nested === body) break;
    body = parseSocketJson(nested);
  }

  if (
    ['heartbeat', 'connected', 'welcome', 'pong', 'ping'].includes(messageType)
  ) {
    return null;
  }

  if (Array.isArray(body)) {
    if (messageType.includes('connection') || messageType.includes('link')) {
      body = { connections: body };
    } else if (messageType.includes('node') || messageType.includes('event')) {
      body = { nodes: body };
    } else {
      return null;
    }
  }
  if (!isRecord(body)) return null;

  const rawNodes = Array.isArray(body.nodes)
    ? body.nodes
    : Array.isArray(body.events)
      ? body.events
      : body.node !== undefined
        ? [body.node]
        : [];
  const rawConnections = Array.isArray(body.connections)
    ? body.connections
    : Array.isArray(body.links)
      ? body.links
      : Array.isArray(body.edges)
        ? body.edges
        : body.connection !== undefined
          ? [body.connection]
          : [];

  const requestsRefetch = [
    'crawl_completed',
    'refresh',
    'invalidate',
  ].includes(messageType);
  const layoutSignal = ['layout_updated', 'tree_updated'].includes(messageType);
  if (
    rawNodes.length === 0 &&
    rawConnections.length === 0 &&
    (requestsRefetch || layoutSignal)
  ) {
    return { kind: 'refetch', nodes: [], connections: [] };
  }
  if (rawNodes.length === 0 && rawConnections.length === 0) return null;

  const normalized = normalizeTreeResponse({
    nodes: rawNodes,
    connections: rawConnections,
    generated_at: firstDefined(body, [
      'generated_at',
      'generatedAt',
      'timestamp',
    ]),
  });
  const replaceTypes = new Set([
    'layout_updated',
    'tree_updated',
    'full_tree',
    'snapshot',
    'replace',
  ]);
  const explicitIncremental =
    messageType.includes('new_node') ||
    messageType.includes('new_event') ||
    messageType.includes('new_connection') ||
    messageType.includes('added');
  const hasBothCollections =
    (Array.isArray(body.nodes) || Array.isArray(body.events)) &&
    (Array.isArray(body.connections) ||
      Array.isArray(body.links) ||
      Array.isArray(body.edges));

  return {
    kind:
      replaceTypes.has(messageType) ||
      (!messageType && hasBothCollections) ||
      (!explicitIncremental && messageType === 'tree')
        ? 'replace'
        : 'merge',
    nodes: normalized.nodes,
    connections: normalized.connections,
    generatedAt: normalized.generated_at,
  };
}

function mergeNodes(current: Event[], incoming: Event[]): Event[] {
  const byId = new Map(current.map((node) => [node.id, node]));
  incoming.forEach((node) => {
    const previous = byId.get(node.id);
    byId.set(node.id, previous ? { ...previous, ...node } : node);
  });
  return [...byId.values()];
}

function mergeConnections(
  current: Connection[],
  incoming: Connection[],
): Connection[] {
  const keyOf = (connection: Connection) =>
    [
      connection.source_id,
      connection.target_id,
      connection.relation_type,
    ].join('\u0000');
  const byRelation = new Map(current.map((item) => [keyOf(item), item]));
  incoming.forEach((connection) => {
    const key = keyOf(connection);
    const previous = byRelation.get(key);
    byRelation.set(
      key,
      previous ? { ...previous, ...connection } : connection,
    );
  });
  return [...byRelation.values()];
}

export function applyTreeSocketUpdate(
  current: TreeDataset | undefined,
  update: TreeSocketUpdate,
): TreeDataset | undefined {
  if (update.kind === 'refetch') return current;
  if (update.kind === 'replace') {
    return {
      nodes: update.nodes,
      connections: update.connections,
      generated_at: update.generatedAt ?? new Date().toISOString(),
      source: 'api',
    };
  }

  return {
    nodes: mergeNodes(current?.nodes ?? [], update.nodes),
    connections: mergeConnections(
      current?.connections ?? [],
      update.connections,
    ),
    generated_at:
      update.generatedAt ?? current?.generated_at ?? new Date().toISOString(),
    source: current?.source ?? 'api',
    ...(current?.warning ? { warning: current.warning } : {}),
  };
}
