'use client';

import {
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { matchesEvent } from '@/hooks/useFilter';
import {
  applyTreeSocketUpdate,
  fetchFilterOptions,
  fetchTreeData,
  getWebSocketUrl,
  normalizeTreeSocketMessage,
} from '@/lib/api';
import { STATIC_FILTER_OPTIONS } from '@/lib/filterDefinitions';
import { useTreeStore } from '@/store/treeStore';
import { useUIStore } from '@/store/uiStore';
import type { Event } from '@/types/event';
import type { FilterOptions } from '@/types/filter';
import type { Connection, TreeDataset } from '@/types/tree';
import type { DynamicTrunkInfo } from '@/lib/treeFile';

export const TREE_QUERY_KEY = ['ai-evolution', 'tree'] as const;
export const FILTER_OPTIONS_QUERY_KEY = [
  'ai-evolution',
  'filter-options',
] as const;
export const TREE_STALE_TIME_MS = 5 * 60 * 1_000;

const EMPTY_NODES: Event[] = [];
const EMPTY_CONNECTIONS: Connection[] = [];
const RECONNECT_BASE_DELAY_MS = 1_000;
const RECONNECT_MAX_DELAY_MS = 30_000;
const STABLE_CONNECTION_MS = 30_000;

export interface UseTreeDataResult {
  nodes: Event[];
  connections: Connection[];
  allNodes: Event[];
  allConnections: Connection[];
  source: 'api' | 'demo' | 'file';
  warning?: string;
  generatedAt: string;
  trunks?: DynamicTrunkInfo[];
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: UseQueryResult<TreeDataset, Error>['refetch'];
}

export type UseFilterOptionsResult = Omit<
  UseQueryResult<FilterOptions, Error>,
  'data'
> & {
  data: FilterOptions;
  options: FilterOptions;
};

function pruneConnections(
  connections: Connection[],
  nodes: Event[],
): Connection[] {
  const nodeIds = new Set(nodes.map((node) => node.id));
  return connections.filter(
    (connection) =>
      nodeIds.has(connection.source_id) &&
      nodeIds.has(connection.target_id),
  );
}

async function readSocketData(data: unknown): Promise<unknown> {
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    return data.text();
  }
  if (data instanceof ArrayBuffer) {
    return new TextDecoder().decode(data);
  }
  if (ArrayBuffer.isView(data)) {
    return new TextDecoder().decode(
      new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
    );
  }
  return data;
}

/**
 * 全量树只请求一次并缓存五分钟；筛选和时间轴都在客户端执行。
 * WebSocket 增量写回同一份 Query 缓存，因此所有消费者保持一致。
 */
export function useTreeData(): UseTreeDataResult {
  const queryClient = useQueryClient();
  const filters = useUIStore((state) => state.filters);
  const currentDate = useTreeStore((state) => state.currentDate);
  const setTimelineBounds = useTreeStore((state) => state.setTimelineBounds);

  const query = useQuery<TreeDataset, Error>({
    queryKey: TREE_QUERY_KEY,
    queryFn: ({ signal }) => fetchTreeData({ signal }),
    staleTime: TREE_STALE_TIME_MS,
    gcTime: 30 * 60 * 1_000,
    // fetchTreeData 内部已经执行一次重试并提供演示数据降级。
    retry: false,
    // 演示数据状态下，用户切回页面会再次探测后端；项目文件状态下不自动刷新。
    refetchOnWindowFocus: (query) =>
      query.state.data?.source !== 'file',
    // 后端稍后启动时无需刷新页面；只在演示模式下低频探测，
    // API 恢复后立即停止轮询并由 WebSocket 接管增量更新。
    refetchInterval: (activeQuery) =>
      activeQuery.state.data?.source === 'demo' ? 15_000 : false,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    // REST API 可用后才建立长连接。后端离线时避免浏览器持续产生
    // WebSocket connection refused 噪音；窗口重新获得焦点会重试 REST。
    if (
      typeof WebSocket === 'undefined' ||
      query.data?.source !== 'api'
    ) {
      return undefined;
    }

    let active = true;
    let socket: WebSocket | null = null;
    let reconnectAttempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let stableTimer: ReturnType<typeof setTimeout> | null = null;

    const clearStableTimer = () => {
      if (stableTimer !== null) {
        clearTimeout(stableTimer);
        stableTimer = null;
      }
    };

    const scheduleReconnect = () => {
      if (!active || reconnectTimer !== null) return;
      const delay = Math.min(
        RECONNECT_MAX_DELAY_MS,
        RECONNECT_BASE_DELAY_MS * 2 ** reconnectAttempt,
      );
      reconnectAttempt += 1;
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, delay);
    };

    const handleMessage = async (data: unknown) => {
      const parsedData = await readSocketData(data);
      if (!active) return;
      const update = normalizeTreeSocketMessage(parsedData);
      if (!update) return;

      if (update.kind === 'refetch') {
        void queryClient.invalidateQueries({
          queryKey: TREE_QUERY_KEY,
          exact: true,
        });
        return;
      }

      queryClient.setQueryData<TreeDataset>(
        TREE_QUERY_KEY,
        (current) => applyTreeSocketUpdate(current, update),
      );
    };

    function connect() {
      if (!active) return;

      let nextSocket: WebSocket;
      try {
        nextSocket = new WebSocket(getWebSocketUrl());
      } catch {
        scheduleReconnect();
        return;
      }
      socket = nextSocket;

      nextSocket.onopen = () => {
        if (!active || socket !== nextSocket) return;
        clearStableTimer();
        stableTimer = setTimeout(() => {
          reconnectAttempt = 0;
          stableTimer = null;
        }, STABLE_CONNECTION_MS);

        try {
          nextSocket.send(
            JSON.stringify({ type: 'subscribe', channel: 'tree' }),
          );
        } catch {
          // 连接可能在 open 回调与 send 之间关闭，onclose 会负责重连。
        }

        const cached = queryClient.getQueryData<TreeDataset>(TREE_QUERY_KEY);
        if (cached?.source === 'demo') {
          void queryClient.invalidateQueries({
            queryKey: TREE_QUERY_KEY,
            exact: true,
          });
        }
      };

      nextSocket.onmessage = (event) => {
        void handleMessage(event.data);
      };

      nextSocket.onerror = () => {
        // 浏览器通常会紧接着触发 close；主动关闭可覆盖只触发 error 的实现。
        try {
          nextSocket.close();
        } catch {
          scheduleReconnect();
        }
      };

      nextSocket.onclose = () => {
        if (socket === nextSocket) socket = null;
        clearStableTimer();
        scheduleReconnect();
      };
    }

    connect();

    return () => {
      active = false;
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      clearStableTimer();
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        try {
          socket.close(1000, 'component unmounted');
        } catch {
          // 某些测试 WebSocket 在 CONNECTING 状态不允许 close。
        }
      }
    };
  }, [query.data?.source, queryClient]);

  const allNodes = query.data?.nodes ?? EMPTY_NODES;
  const rawConnections = query.data?.connections ?? EMPTY_CONNECTIONS;
  const allConnections = useMemo(
    () => pruneConnections(rawConnections, allNodes),
    [allNodes, rawConnections],
  );

  const timelineBounds = useMemo(() => {
    if (allNodes.length === 0) return null;
    const dates = allNodes
      .map((node) => node.date)
      .filter((date) => !Number.isNaN(Date.parse(date)))
      .sort();
    if (dates.length === 0) return null;
    return { start: dates[0], end: dates[dates.length - 1] };
  }, [allNodes]);

  useEffect(() => {
    if (!timelineBounds) return;
    const state = useTreeStore.getState();
    if (
      state.timelineStart !== timelineBounds.start ||
      state.timelineEnd !== timelineBounds.end
    ) {
      setTimelineBounds(timelineBounds.start, timelineBounds.end);
    }
  }, [setTimelineBounds, timelineBounds]);

  const nodes = useMemo(() => {
    const currentTimestamp = Date.parse(`${currentDate}T23:59:59.999Z`);
    const safeCurrentTimestamp = Number.isNaN(currentTimestamp)
      ? Number.POSITIVE_INFINITY
      : currentTimestamp;

    const filteredNodes = allNodes.filter((node) => {
      const nodeTimestamp = Date.parse(node.date);
      return (
        !Number.isNaN(nodeTimestamp) &&
        nodeTimestamp <= safeCurrentTimestamp &&
        matchesEvent(node, filters)
      );
    });

    return filteredNodes;
  }, [allNodes, currentDate, filters]);

  const connections = useMemo(
    () => pruneConnections(allConnections, nodes),
    [allConnections, nodes],
  );

  return {
    nodes,
    connections,
    allNodes,
    allConnections,
    source: query.data?.source ?? 'demo',
    warning: query.data?.warning,
    generatedAt: query.data?.generated_at ?? '',
    trunks: query.data?.trunks,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * 静态选项作为 placeholder，不会阻止首次网络请求；API 失败时
 * fetchFilterOptions 也会返回一份新的静态副本。
 */
export function useFilterOptions(): UseFilterOptionsResult {
  const query = useQuery<FilterOptions, Error>({
    queryKey: FILTER_OPTIONS_QUERY_KEY,
    queryFn: ({ signal }) => fetchFilterOptions({ signal }),
    staleTime: TREE_STALE_TIME_MS,
    gcTime: 30 * 60 * 1_000,
    retry: false,
    placeholderData: STATIC_FILTER_OPTIONS,
  });
  const options = query.data ?? STATIC_FILTER_OPTIONS;

  return {
    ...query,
    data: options,
    options,
  };
}
