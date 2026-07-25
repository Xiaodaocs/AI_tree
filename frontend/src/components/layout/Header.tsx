'use client';

import { motion } from 'framer-motion';
import {
  CircleAlert,
  Database,
  Download,
  FileText,
  Image as ImageIcon,
  ListTree,
  Menu,
  SlidersHorizontal,
  Sparkles,
  TreePine,
  Upload,
  Video,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useRef } from 'react';

import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { useFilter } from '@/hooks/useFilter';
import { TRUNK_COLORS } from '@/lib/colors';
import {
  generateExportFilename,
  parseProjectFile,
  serializeProjectFile,
} from '@/lib/projectFile';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/uiStore';
import type { Event, Trunk } from '@/types/event';
import type { DynamicTrunkInfo } from '@/lib/treeFile';

interface TrunkShortcut {
  value: Trunk;
  label: string;
  icon: LucideIcon;
}

const TRUNK_SHORTCUTS: readonly TrunkShortcut[] = [
  { value: 'text', label: '文本', icon: FileText },
  { value: 'image', label: '图片', icon: ImageIcon },
  { value: 'video', label: '视频', icon: Video },
  { value: 'other', label: '其他', icon: Wrench },
] as const;

export type DataSourceState = 'api' | 'demo' | 'offline' | 'loading';

import type { ReactNode } from 'react';

export interface HeaderProps {
  total?: number;
  visible?: number;
  events?: readonly Event[];
  allNodes?: readonly Event[];
  allConnections?: readonly import('@/types/tree').Connection[];
  generatedAt?: string;
  trunks?: DynamicTrunkInfo[];
  source?: DataSourceState | string;
  isLoading?: boolean;
  warning?: string;
  className?: string;
  onImportData?: (data: {
    nodes: Event[];
    connections: import('@/types/tree').Connection[];
    generated_at: string;
    trunks?: DynamicTrunkInfo[];
  }) => void;
  userMenu?: ReactNode;
}

function sourcePresentation(
  source: HeaderProps['source'],
  isLoading: boolean,
): { label: string; className: string } {
  if (isLoading || source === 'loading') {
    return { label: '同步中', className: 'text-amber-300' };
  }
  if (source === 'api') {
    return { label: '实时 API', className: 'text-emerald-300' };
  }
  if (source === 'file') {
    return { label: '项目文件', className: 'text-violet-300' };
  }
  if (source === 'offline') {
    return { label: '离线', className: 'text-rose-300' };
  }
  if (source === 'demo') {
    return { label: '演示数据', className: 'text-sky-300' };
  }
  return { label: source || '本地数据', className: 'text-[var(--text-muted)]' };
}

export function Header({
  total = 0,
  visible = total,
  events = [],
  allNodes = [],
  allConnections = [],
  generatedAt = '',
  trunks,
  source = 'demo',
  isLoading = false,
  warning,
  className,
  onImportData,
  userMenu,
}: HeaderProps) {
  const { filters, activeCount, toggleTrunk } = useFilter();
  const sidebarOpen = useUIStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUIStore((state) => state.setSidebarOpen);
  const setSelectedEventId = useUIStore(
    (state) => state.setSelectedEventId,
  );
  const sourceState = sourcePresentation(source, isLoading);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = useCallback(() => {
    if (allNodes.length === 0) return;
    const json = serializeProjectFile({
      nodes: [...allNodes],
      connections: [...allConnections],
      generatedAt: generatedAt || undefined,
      trunks,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = generateExportFilename();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [allNodes, allConnections, generatedAt, trunks]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const treeResponse = parseProjectFile(content);
          onImportData?.({
            nodes: treeResponse.nodes,
            connections: treeResponse.connections,
            generated_at: treeResponse.generated_at,
            trunks: treeResponse.trunks,
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : '导入失败';
          alert(`项目文件导入失败：${message}`);
        }
      };
      reader.readAsText(file);
      // Reset input so the same file can be re-imported
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [onImportData],
  );

  return (
    <header
      className={cn('fixed left-3 right-3 top-3 z-40 md:left-4 md:right-4', className)}
    >
      <GlassPanel
        variant="strong"
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex h-16 items-center gap-3 rounded-2xl px-3 md:px-4"
      >
        <div className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/45 to-transparent" />

        <motion.div
          aria-hidden
          animate={{ rotate: [0, 1.5, 0, -1.5, 0] }}
          transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity }}
          className="grid size-10 shrink-0 place-items-center rounded-2xl border border-emerald-300/25 bg-emerald-400/[0.12] text-emerald-300 shadow-[0_0_24px_rgba(74,222,128,0.18)]"
        >
          <TreePine size={22} />
        </motion.div>

        <div className="min-w-0 shrink-0">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:text-base">
              AI Evolution
            </h1>
            <Sparkles aria-hidden size={12} className="hidden text-amber-300 sm:block" />
          </div>
          <p className="hidden text-[10px] text-[var(--text-muted)] sm:block">
            看着 AI 长大
          </p>
        </div>

        <nav
          className="ml-1 hidden items-center gap-1.5 lg:flex"
          aria-label="快速模态筛选"
        >
          {TRUNK_SHORTCUTS.map(({ value, label, icon: Icon }) => {
            const selected = filters.trunks.includes(value);
            const accent = TRUNK_COLORS[value].base;
            return (
              <motion.button
                key={value}
                type="button"
                aria-label={`${selected ? '取消' : '筛选'}${label}模态`}
                aria-pressed={selected}
                onClick={() => toggleTrunk(value)}
                whileTap={{ scale: 0.92 }}
                className="grid size-9 place-items-center rounded-xl border transition-[background-color,border-color,box-shadow,color]"
                style={
                  selected
                    ? {
                        color: '#fff',
                        backgroundColor: accent,
                        borderColor: accent,
                        boxShadow: `0 0 16px ${accent}80`,
                      }
                    : {
                        color: 'var(--text-muted)',
                        backgroundColor: 'var(--bg-glass)',
                        borderColor: 'var(--panel-border)',
                      }
                }
              >
                <Icon aria-hidden size={16} />
              </motion.button>
            );
          })}
        </nav>

        <div className="ml-auto hidden min-w-0 items-center gap-3 md:flex">
          <div
            className="flex items-center gap-2 rounded-xl border border-[var(--panel-border)] bg-black/5 px-2.5 py-1.5"
            title={
              warning ||
              `符合当前筛选 ${visible} 个，数据总计 ${total} 个；3D 叶端由缩放层级限制为最多 32 个`
            }
          >
            {warning ? (
              <CircleAlert aria-hidden size={14} className="shrink-0 text-amber-300" />
            ) : (
              <Database aria-hidden size={14} className="shrink-0 text-emerald-400" />
            )}
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              <span className="mr-1 hidden font-sans lg:inline">符合</span>
              <span className="font-semibold text-[var(--text-primary)]">{visible}</span>
              /{total}
            </span>
            <span className={cn('hidden text-[10px] xl:inline', sourceState.className)}>
              {sourceState.label}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="relative inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--panel-border)] bg-[var(--bg-glass)] px-2.5 text-[var(--text-secondary)] transition hover:border-emerald-400/45 hover:text-[var(--text-primary)] md:hidden"
          aria-label={sidebarOpen ? '关闭属性筛选器' : '打开属性筛选器'}
          aria-controls="filter-sidebar"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <Menu aria-hidden size={18} /> : <SlidersHorizontal aria-hidden size={18} />}
          <span className="text-xs">筛选</span>
          {activeCount > 0 ? (
            <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-emerald-400 font-mono text-[10px] font-bold text-emerald-950">
              {activeCount}
            </span>
          ) : null}
        </button>

        <label
          className="relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-[var(--panel-border)] bg-[var(--bg-glass)] text-[var(--text-secondary)] transition hover:border-emerald-400/45 hover:text-[var(--text-primary)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--focus-ring)]"
          title="使用键盘或列表浏览当前节点"
        >
          <ListTree aria-hidden size={17} />
          <span className="sr-only">浏览当前节点</span>
          <select
            value=""
            disabled={events.length === 0}
            onChange={(event) => {
              if (event.currentTarget.value) {
                setSelectedEventId(event.currentTarget.value);
              }
            }}
            className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            aria-label="浏览并选择当前 AI 事件节点"
          >
            <option value="">浏览节点</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}（{event.milestone_level} 级）
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExport}
            disabled={allNodes.length === 0}
            aria-label="导出项目文件"
            title="导出当前树数据为 .aitree.json 文件"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--panel-border)] bg-[var(--bg-glass)] text-[var(--text-secondary)] transition hover:border-emerald-400/45 hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download aria-hidden size={17} />
          </button>
          <button
            type="button"
            onClick={handleImportClick}
            aria-label="导入项目文件"
            title="从 .aitree.json 文件导入树数据"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--panel-border)] bg-[var(--bg-glass)] text-[var(--text-secondary)] transition hover:border-emerald-400/45 hover:text-[var(--text-primary)]"
          >
            <Upload aria-hidden size={17} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.aitree.json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="选择要导入的项目文件"
          />
        </div>

        {userMenu}

        <ThemeToggle />
      </GlassPanel>
    </header>
  );
}
