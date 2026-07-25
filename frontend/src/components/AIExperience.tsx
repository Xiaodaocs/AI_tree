'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, DatabaseZap, SlidersHorizontal } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { AuthDialog } from '@/components/auth/AuthDialog';
import { UserMenu } from '@/components/auth/UserMenu';
import { EventCard } from '@/components/cards/EventCard';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { Timeline } from '@/components/layout/Timeline';
import { TreeViewport } from '@/components/TreeViewport';
import { useTheme } from '@/hooks/useTheme';
import {
  TREE_QUERY_KEY,
  useTreeData,
} from '@/hooks/useTreeData';
import { applyTrunkMapping } from '@/lib/trunkMapping';
import type { DynamicTrunkInfo } from '@/lib/treeFile';
import { useUIStore } from '@/store/uiStore';
import { useUserStore } from '@/store/userStore';
import type { Connection } from '@/types/tree';
import type { Event } from '@/types/event';

export function AIExperience() {
  useTheme();

  const queryClient = useQueryClient();
  const initializeUser = useUserStore((state) => state.initialize);
  const [showAuthDialog, setShowAuthDialog] = useState(false);

  // Initialize user state on mount
  useEffect(() => {
    initializeUser();
  }, [initializeUser]);
  const {
    nodes,
    connections,
    allNodes,
    allConnections,
    source,
    warning,
    isLoading,
    isFetching,
    generatedAt,
    trunks,
  } = useTreeData();
  const hoveredEventId = useUIStore((state) => state.hoveredEventId);
  const selectedEventId = useUIStore((state) => state.selectedEventId);
  const setSelectedEventId = useUIStore((state) => state.setSelectedEventId);

  const activeEvent = useMemo(() => {
    const activeId = hoveredEventId ?? selectedEventId;
    if (!activeId) return null;
    // 详情卡只跟随当前可见集合，避免筛选或时间回放隐藏节点后，
    // 旧节点的详情仍悬浮在场景上。
    return nodes.find((event) => event.id === activeId) ?? null;
  }, [hoveredEventId, nodes, selectedEventId]);

  const handleImportData = (data: {
    nodes: Event[];
    connections: Connection[];
    generated_at: string;
    trunks?: DynamicTrunkInfo[];
  }) => {
    // Header 已完成文件解析。这里不得再次把已解析对象伪装成原始 JSON，
    // 否则动态主干定义会在导入链路中丢失。
    const mappedNodes = applyTrunkMapping(data.nodes);

    // 存储到 query cache，包含 trunks 信息
    queryClient.setQueryData(TREE_QUERY_KEY, {
      nodes: mappedNodes,
      connections: data.connections,
      generated_at: data.generated_at,
      source: 'file' as const,
      trunks: data.trunks,
    });
  };

  return (
    <main className="app-surface relative h-dvh min-h-[560px] w-full overflow-hidden bg-[var(--bg-base)]">
      <TreeViewport
        nodes={nodes}
        layoutNodes={allNodes}
        connections={connections}
        trunks={trunks}
        isLoading={isLoading}
      />

      <Header
        total={allNodes.length}
        visible={nodes.length}
        events={nodes}
        allNodes={allNodes}
        allConnections={allConnections}
        generatedAt={generatedAt}
        trunks={trunks}
        source={source}
        isLoading={isFetching}
        warning={warning}
        onImportData={handleImportData}
        userMenu={
          <UserMenu onLoginClick={() => setShowAuthDialog(true)} />
        }
      />
      <Sidebar />
      <Timeline />

      <EventCard
        event={activeEvent}
        onClose={() => setSelectedEventId(null)}
      />

      <AnimatePresence>
        {!isLoading && nodes.length === 0 && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="glass-panel pointer-events-none fixed left-1/2 top-1/2 z-30 w-[min(90vw,25rem)] -translate-x-1/2 -translate-y-1/2 rounded-3xl p-6 text-center"
            aria-live="polite"
          >
            <SlidersHorizontal
              aria-hidden
              className="mx-auto text-emerald-400"
              size={24}
            />
            <h2 className="mt-3 font-semibold text-[var(--text-primary)]">
              没有节点符合当前组合
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
              试着取消一个筛选标签，或把时间轴向后移动。
            </p>
          </motion.section>
        )}
      </AnimatePresence>

      <div
        className="pointer-events-none fixed bottom-[6.9rem] left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--panel-border)] bg-[var(--bg-glass)] px-3 py-1.5 text-[11px] text-[var(--text-muted)] backdrop-blur-md md:flex"
        role="status"
        aria-live="polite"
      >
        {source === 'demo' ? (
          <DatabaseZap aria-hidden size={12} className="text-amber-400" />
        ) : source === 'file' ? (
          <DatabaseZap aria-hidden size={12} className="text-violet-400" />
        ) : warning ? (
          <AlertCircle aria-hidden size={12} className="text-amber-400" />
        ) : (
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]"
          />
        )}
        {source === 'demo'
          ? '演示数据 · 启动 localhost:8000 后会自动切换'
          : source === 'file'
            ? '项目文件数据'
            : warning || '实时数据已连接'}
      </div>

      {showAuthDialog && (
        <AuthDialog onClose={() => setShowAuthDialog(false)} />
      )}
    </main>
  );
}
