'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Boxes,
  Braces,
  Eye,
  EyeOff,
  Globe2,
  LockKeyhole,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Tags,
  X,
} from 'lucide-react';

import { FilterPanel } from '@/components/layout/FilterPanel';
import { Button } from '@/components/ui/Button';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { LeafChip } from '@/components/ui/LeafChip';
import { VineDivider } from '@/components/ui/VineDivider';
import { useFilter } from '@/hooks/useFilter';
import { useFilterOptions } from '@/hooks/useTreeData';
import { TRUNK_COLORS } from '@/lib/colors';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/uiStore';

export interface SidebarProps {
  className?: string;
  optionCounts?: Readonly<Record<string, number>>;
}

const FILTER_ACCENT = '#4CC97A';

export function Sidebar({ className, optionCounts }: SidebarProps) {
  const {
    filters,
    activeCount,
    labelsVisible,
    toggleTrunk,
    toggleOpen,
    toggleCountry,
    toggleArch,
    toggleTech,
    toggleLabels,
    resetAll,
  } = useFilter();
  const { options: filterOptions } = useFilterOptions();
  const sidebarOpen = useUIStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUIStore((state) => state.setSidebarOpen);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const updateViewport = () => setIsDesktop(media.matches);
    updateViewport();
    media.addEventListener('change', updateViewport);
    return () => media.removeEventListener('change', updateViewport);
  }, []);

  useEffect(() => {
    if (!sidebarOpen || isDesktop) return;

    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !asideRef.current) return;

      const focusable = Array.from(
        asideRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      returnFocusRef.current?.focus();
      returnFocusRef.current = null;
    };
  }, [isDesktop, setSidebarOpen, sidebarOpen]);

  const sidebarInteractive = isDesktop || sidebarOpen;

  useEffect(() => {
    const aside = asideRef.current;
    if (!aside) return;

    // React 18 会把布尔 inert 当作未知 DOM 属性并忽略。这里直接同步
    // 原生属性，确保移动端抽屉关闭后不会被键盘或辅助技术访问。
    if (sidebarInteractive) {
      aside.removeAttribute('inert');
    } else {
      aside.setAttribute('inert', '');
    }
  }, [sidebarInteractive]);

  return (
    <>
      <AnimatePresence>
        {sidebarOpen ? (
          <motion.button
            type="button"
            aria-label="关闭属性筛选器"
            className="fixed inset-0 z-40 bg-[var(--overlay-scrim)] backdrop-blur-sm md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}
      </AnimatePresence>

      <aside
        ref={asideRef}
        id="filter-sidebar"
        aria-label="属性筛选器"
        aria-hidden={!sidebarInteractive}
        aria-modal={!isDesktop && sidebarOpen ? true : undefined}
        role={!isDesktop ? 'dialog' : undefined}
        className={cn(
          'fixed bottom-[6.9rem] left-3 top-[5.25rem] z-50 w-[min(21rem,calc(100vw-1.5rem))] transition-transform duration-300 ease-out md:left-4 md:z-20 md:w-[18.75rem] md:translate-x-0',
          sidebarOpen
            ? 'translate-x-0'
            : '-translate-x-[calc(100%+1.5rem)]',
          className,
        )}
      >
        <GlassPanel
          variant="strong"
          className="flex h-full flex-col rounded-3xl"
        >
          <div className="flex items-start gap-3 px-4 pb-2 pt-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-2xl border border-emerald-300/25 bg-emerald-400/[0.12] text-emerald-300">
              <SlidersHorizontal aria-hidden size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  属性筛选
                </h2>
                {activeCount > 0 ? (
                  <span className="rounded-full bg-emerald-400/[0.18] px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    {activeCount}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-[10px] leading-4 text-[var(--text-muted)]">
                同组取任一，跨组需同时满足
              </p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)] md:hidden"
              aria-label="关闭属性筛选器"
            >
              <X aria-hidden size={17} />
            </button>
          </div>

          <VineDivider className="px-4" label="筛选条件" />

          <div className="scrollbar-thin min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2">
            <FilterPanel
              title="一级分类（模态）"
              description="选择生命树的主干"
              icon={Tags}
              selectedCount={filters.trunks.length}
              collapsible={false}
            >
              {filterOptions.trunk.map((option) => (
                <LeafChip
                  key={option.value}
                  label={option.label}
                  emoji={option.emoji}
                  accent={option.color || TRUNK_COLORS[option.value].base}
                  selected={filters.trunks.includes(option.value)}
                  count={optionCounts?.[option.value]}
                  onClick={() => toggleTrunk(option.value)}
                  aria-label={`${filters.trunks.includes(option.value) ? '取消' : '选择'}${option.label}模态`}
                />
              ))}
            </FilterPanel>

            <FilterPanel
              title="开源属性"
              icon={LockKeyhole}
              selectedCount={filters.openSources.length}
              defaultOpen
            >
              {filterOptions.open_source.map((option) => (
                <LeafChip
                  key={option.value}
                  label={option.label}
                  accent={option.color || FILTER_ACCENT}
                  selected={filters.openSources.includes(option.value)}
                  count={optionCounts?.[option.value]}
                  onClick={() => toggleOpen(option.value)}
                  aria-label={`${filters.openSources.includes(option.value) ? '取消' : '选择'}${option.label}`}
                />
              ))}
            </FilterPanel>

            <FilterPanel
              title="所属国家"
              icon={Globe2}
              selectedCount={filters.countries.length}
              defaultOpen
            >
              {filterOptions.country.map((option) => (
                <LeafChip
                  key={option.value}
                  label={option.label}
                  emoji={option.emoji}
                  accent={option.color || FILTER_ACCENT}
                  selected={filters.countries.includes(option.value)}
                  count={optionCounts?.[option.value]}
                  onClick={() => toggleCountry(option.value)}
                  aria-label={`${filters.countries.includes(option.value) ? '取消' : '选择'}${option.label}`}
                />
              ))}
            </FilterPanel>

            <FilterPanel
              title="底层架构"
              icon={Boxes}
              selectedCount={filters.architectures.length}
              defaultOpen
            >
              {filterOptions.architecture.map((option) => (
                <LeafChip
                  key={option.value}
                  label={option.label}
                  accent={option.color || FILTER_ACCENT}
                  selected={filters.architectures.includes(option.value)}
                  count={optionCounts?.[option.value]}
                  onClick={() => toggleArch(option.value)}
                  aria-label={`${filters.architectures.includes(option.value) ? '取消' : '选择'}${option.label}架构`}
                />
              ))}
            </FilterPanel>

            <FilterPanel
              title="核心技术"
              description="多选时匹配其中任一技术"
              icon={Sparkles}
              selectedCount={filters.coreTechs.length}
              defaultOpen
            >
              {filterOptions.core_techs.map((option) => (
                <LeafChip
                  key={option.value}
                  label={option.label}
                  accent={option.color || FILTER_ACCENT}
                  selected={filters.coreTechs.includes(option.value)}
                  count={optionCounts?.[option.value]}
                  onClick={() => toggleTech(option.value)}
                  aria-label={`${filters.coreTechs.includes(option.value) ? '取消' : '选择'}${option.label}技术`}
                />
              ))}
            </FilterPanel>
          </div>

          <div className="border-t border-[var(--panel-border)] p-3">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={activeCount === 0}
                onClick={resetAll}
                aria-label={`重置 ${activeCount} 个筛选条件`}
              >
                <RotateCcw aria-hidden size={13} />
                重置筛选
              </Button>
              <Button
                variant={labelsVisible ? 'primary' : 'secondary'}
                size="sm"
                onClick={toggleLabels}
                aria-pressed={labelsVisible}
                aria-label={labelsVisible ? '隐藏场景标签' : '显示场景标签'}
              >
                {labelsVisible ? (
                  <Eye aria-hidden size={13} />
                ) : (
                  <EyeOff aria-hidden size={13} />
                )}
                {labelsVisible ? '隐藏标签' : '显示标签'}
              </Button>
            </div>
            <p className="mt-2 flex items-center justify-center gap-1 text-[9px] text-[var(--text-muted)]">
              <Braces aria-hidden size={10} />
              OR（组内） · AND（组间）
            </p>
          </div>
        </GlassPanel>
      </aside>
    </>
  );
}
