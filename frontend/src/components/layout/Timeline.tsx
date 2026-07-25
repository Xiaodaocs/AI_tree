'use client';

import { useEffect, useMemo } from 'react';
import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from 'date-fns';
import {
  Infinity as InfinityIcon,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/uiStore';
import {
  PLAYBACK_SPEEDS,
  useTreeStore,
  type PlaybackSpeed,
} from '@/store/treeStore';

export interface TimelineProps {
  className?: string;
}

function dateLabel(value: string, pattern: string): string {
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, pattern) : value;
}

export function Timeline({ className }: TimelineProps) {
  const timelineStart = useTreeStore((state) => state.timelineStart);
  const timelineEnd = useTreeStore((state) => state.timelineEnd);
  const currentDate = useTreeStore((state) => state.currentDate);
  const isPlaying = useTreeStore((state) => state.isPlaying);
  const playbackSpeed = useTreeStore((state) => state.playbackSpeed);
  const setCurrentDate = useTreeStore((state) => state.setCurrentDate);
  const togglePlaying = useTreeStore((state) => state.togglePlaying);
  const setPlaybackSpeed = useTreeStore((state) => state.setPlaybackSpeed);
  const stepMonth = useTreeStore((state) => state.stepMonth);
  const advancePlayback = useTreeStore((state) => state.advancePlayback);

  const maxNodes = useUIStore((state) => state.maxNodes);
  const setMaxNodes = useUIStore((state) => state.setMaxNodes);

  const { totalDays, currentDay } = useMemo(() => {
    const start = parseISO(timelineStart);
    const end = parseISO(timelineEnd);
    const current = parseISO(currentDate);
    if (!isValid(start) || !isValid(end) || !isValid(current)) {
      return { totalDays: 1, currentDay: 0 };
    }
    return {
      totalDays: Math.max(1, differenceInCalendarDays(end, start)),
      currentDay: Math.max(
        0,
        Math.min(
          differenceInCalendarDays(current, start),
          differenceInCalendarDays(end, start),
        ),
      ),
    };
  }, [currentDate, timelineEnd, timelineStart]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(
      advancePlayback,
      Math.max(180, 1000 / playbackSpeed),
    );
    return () => window.clearInterval(timer);
  }, [advancePlayback, isPlaying, playbackSpeed]);

  const onRangeChange = (dayOffset: number) => {
    const start = parseISO(timelineStart);
    if (!isValid(start)) return;
    setCurrentDate(format(addDays(start, dayOffset), 'yyyy-MM-dd'));
  };

  return (
    <section
      className={cn(
        'fixed bottom-3 left-3 right-3 z-30 md:left-[20.5rem] md:right-4',
        className,
      )}
      aria-label="AI 发展年轮时间轴"
    >
      <GlassPanel
        variant="strong"
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.12, duration: 0.4 }}
        className="ring-pattern rounded-2xl px-3 py-2.5 md:px-4"
      >
        <div className="flex items-center gap-2 md:gap-3">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="回到上一个月"
              className="grid size-8 place-items-center rounded-lg text-[var(--text-secondary)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <SkipBack aria-hidden size={15} />
            </button>
            <button
              type="button"
              onClick={togglePlaying}
              aria-label={isPlaying ? '暂停时间回放' : '播放时间回放'}
              aria-pressed={isPlaying}
              className="grid size-9 place-items-center rounded-xl border border-emerald-300/30 bg-emerald-400/15 text-emerald-300 shadow-[0_0_16px_rgba(74,222,128,0.12)] transition hover:bg-emerald-400/25"
            >
              {isPlaying ? (
                <Pause aria-hidden size={16} fill="currentColor" />
              ) : (
                <Play aria-hidden size={16} fill="currentColor" className="translate-x-px" />
              )}
            </button>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="前进到下一个月"
              className="grid size-8 place-items-center rounded-lg text-[var(--text-secondary)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              <SkipForward aria-hidden size={15} />
            </button>
          </div>

          <span className="hidden shrink-0 font-mono text-[10px] text-[var(--text-muted)] lg:block">
            {dateLabel(timelineStart, 'yyyy.MM')}
          </span>
          <input
            className="range-sacred min-w-0 flex-1 cursor-pointer"
            type="range"
            min={0}
            max={totalDays}
            step={1}
            value={currentDay}
            onChange={(event) => onRangeChange(Number(event.currentTarget.value))}
            aria-label="选择生命树显示日期"
            aria-valuetext={dateLabel(currentDate, 'yyyy年MM月dd日')}
          />
          <span className="hidden shrink-0 font-mono text-[10px] text-[var(--text-muted)] lg:block">
            {dateLabel(timelineEnd, 'yyyy.MM')}
          </span>

          <div
            className="hidden shrink-0 items-center gap-0.5 rounded-lg border border-[var(--panel-border)] bg-black/5 p-0.5 sm:flex"
            aria-label="回放速度"
          >
            {PLAYBACK_SPEEDS.map((speed) => (
              <button
                key={speed}
                type="button"
                aria-pressed={playbackSpeed === speed}
                onClick={() => setPlaybackSpeed(speed as PlaybackSpeed)}
                className={cn(
                  'min-w-8 rounded-md px-1.5 py-1 font-mono text-[10px] transition',
                  playbackSpeed === speed
                    ? 'bg-emerald-400/20 text-emerald-300'
                    : 'text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]',
                )}
              >
                {speed}x
              </button>
            ))}
          </div>

          <div className="min-w-[4.2rem] shrink-0 text-right">
            <time
              dateTime={currentDate}
              className="block font-mono text-xs font-semibold text-[var(--text-primary)] md:text-sm"
            >
              {dateLabel(currentDate, 'yyyy.MM')}
            </time>
            <span className="hidden text-[9px] text-[var(--text-muted)] md:block">
              年轮位置
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCurrentDate(timelineEnd)}
            aria-label="回到最新日期"
            title="回到最新日期"
            className="hidden size-8 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)] md:grid"
          >
            <RotateCcw aria-hidden size={14} />
          </button>
        </div>

        {/* Node count limit control */}
        <div className="mt-3 flex items-center gap-3 border-t border-[var(--panel-border)] pt-2.5">
          <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
            节点上限
          </span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={500}
          step={1}
              value={maxNodes}
              onChange={(e) => setMaxNodes(Number(e.currentTarget.value))}
              className="range-sacred h-1.5 w-32 cursor-pointer appearance-none rounded-full bg-[var(--panel-border)]"
              aria-label="设置最大节点数量（0表示无限制）"
            />
            <span className="min-w-[3rem] text-right font-mono text-xs text-[var(--text-primary)]">
              {maxNodes === 0 ? (
                <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                  <InfinityIcon size={12} />
                  无限制
                </span>
              ) : (
                `${maxNodes}`
              )}
            </span>
          </div>
          {maxNodes > 0 && (
            <button
              type="button"
              onClick={() => setMaxNodes(0)}
              className="shrink-0 rounded-md px-2 py-0.5 text-[10px] text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
              title="取消限制"
            >
              重置
            </button>
          )}
        </div>
      </GlassPanel>
    </section>
  );
}
