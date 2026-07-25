'use client';

import dynamic from 'next/dynamic';
import {
  Component,
  useEffect,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Box, Cpu, MousePointer2 } from 'lucide-react';

import { SeedLoader } from '@/components/ui/SeedLoader';
import { PRODUCT_LIMITS } from '@/lib/treeLayout';
import { useTreeStore } from '@/store/treeStore';
import { useUIStore } from '@/store/uiStore';
import type { Event } from '@/types/event';
import type { Connection } from '@/types/tree';
import type { DynamicTrunkInfo } from '@/lib/treeFile';

const EvolutionTree = dynamic(
  () => import('@/components/tree/EvolutionTree'),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full w-full place-items-center">
        <SeedLoader label="正在构建 3D 树冠…" />
      </div>
    ),
  },
);

interface TreeViewportProps {
  nodes: Event[];
  layoutNodes: Event[];
  connections: Connection[];
  isLoading: boolean;
  trunks?: DynamicTrunkInfo[];
}

interface SceneErrorBoundaryState {
  failed: boolean;
}

class SceneErrorBoundary extends Component<
  {
    children: ReactNode;
    fallback: ReactNode;
    resetNodes: readonly Event[];
    resetConnections: readonly Connection[];
  },
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AI Evolution 3D scene failed:', error, info.componentStack);
  }

  componentDidUpdate(
    previousProps: Readonly<{
      children: ReactNode;
      fallback: ReactNode;
      resetNodes: readonly Event[];
      resetConnections: readonly Connection[];
    }>,
  ) {
    if (
      this.state.failed &&
      (previousProps.resetNodes !== this.props.resetNodes ||
        previousProps.resetConnections !== this.props.resetConnections)
    ) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGL2RenderingContext && canvas.getContext('webgl2'),
    );
  } catch {
    return false;
  }
}

function FlatEventFallback({ nodes }: { nodes: Event[] }) {
  const selectEvent = useUIStore((state) => state.setSelectedEventId);

  return (
    <section
      className="absolute inset-0 z-10 overflow-y-auto px-4 pb-32 pt-28 md:pl-[21rem] md:pr-4 md:pt-24"
      aria-label="AI 事件二维列表"
    >
      <div className="glass-panel mx-auto max-w-3xl rounded-3xl p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-emerald-400/15 p-2.5 text-emerald-400">
            <Cpu aria-hidden size={21} />
          </div>
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">
              当前设备无法启用 WebGL
            </h2>
            <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
              你仍可从下面的无障碍列表浏览当前筛选结果。启用浏览器硬件加速后可查看完整 3D
              场景。
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {nodes.map((event) => (
            <button
              key={event.id}
              type="button"
              onClick={() => selectEvent(event.id)}
              className="flex min-h-20 items-start gap-3 rounded-2xl border border-[var(--panel-border)] bg-[var(--bg-glass)] p-3 text-left transition hover:-translate-y-0.5 hover:border-emerald-400/50"
            >
              <Box
                aria-hidden
                size={17}
                className="mt-0.5 shrink-0 text-emerald-400"
              />
              <span>
                <span className="block text-sm font-semibold text-[var(--text-primary)]">
                  {event.title}
                </span>
                <span className="mt-1 block text-xs text-[var(--text-muted)]">
                  {event.date} · {event.milestone_level} 级
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TreeViewport({
  nodes,
  layoutNodes,
  connections,
  isLoading,
  trunks,
}: TreeViewportProps) {
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);
  const detailLevel = useTreeStore((state) => state.detailLevel);
  const productLimit = PRODUCT_LIMITS[detailLevel];

  useEffect(() => {
    setWebglAvailable(canUseWebGL());
  }, []);

  if (isLoading || webglAvailable === null) {
    return (
      <div className="absolute inset-0 grid place-items-center">
        <SeedLoader label="正在读取树的年轮…" />
      </div>
    );
  }

  const fallback = <FlatEventFallback nodes={nodes} />;
  if (!webglAvailable) return fallback;

  return (
    <SceneErrorBoundary
      fallback={fallback}
      resetNodes={layoutNodes}
      resetConnections={connections}
    >
      <div className="absolute inset-0" aria-label="AI Evolution 3D 生命树">
        <EvolutionTree
          nodes={nodes}
          layoutNodes={layoutNodes}
          connections={connections}
          trunks={trunks}
        />
        <div
          data-tree-detail-level={detailLevel}
          data-tree-product-count={Math.min(nodes.length, productLimit)}
          className="pointer-events-none absolute bottom-28 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--panel-border)] bg-[var(--bg-glass)] px-3 py-1.5 text-[11px] text-[var(--text-muted)] backdrop-blur-md lg:flex"
        >
          <MousePointer2 aria-hidden size={12} />
          {detailLevel === 'overview'
            ? '远景'
            : detailLevel === 'branch'
              ? '枝干'
              : '近景'}
          · {Math.min(nodes.length, productLimit)} 个产品叶端 ·
          滚轮展开更多 · 点击查看来源
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
