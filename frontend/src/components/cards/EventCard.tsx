'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  CalendarDays,
  Code2,
  ExternalLink,
  GitBranch,
  Globe2,
  Link2,
  LockKeyhole,
  Network,
  Sparkles,
  Tag,
  X,
  type LucideIcon,
} from 'lucide-react';
import { format, isValid, parseISO } from 'date-fns';

import { GlassPanel } from '@/components/ui/GlassPanel';
import {
  COUNTRY_COLORS,
  MILESTONE_STYLES,
  OPEN_SOURCE_COLORS,
  TRUNK_COLORS,
  withAlpha,
} from '@/lib/colors';
import { resolveEventTaxonomy } from '@/lib/referenceTaxonomy';
import { cn, firstSafeExternalUrl } from '@/lib/utils';
import {
  COUNTRY_LABELS,
  OPEN_SOURCE_LABELS,
  TRUNK_LABELS,
  type Event,
} from '@/types/event';

export interface EventCardProps {
  event?: Event | null;
  onClose?: () => void;
  className?: string;
  floating?: boolean;
  compact?: boolean;
}

interface AttributeBadgeProps {
  children: React.ReactNode;
  color?: string;
  icon?: LucideIcon;
}

function AttributeBadge({
  children,
  color = '#4CC97A',
  icon: Icon,
}: AttributeBadgeProps) {
  return (
    <span
      className="inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium"
      style={{
        borderColor: withAlpha(color, 0.38),
        backgroundColor: withAlpha(color, 0.13),
        color: 'var(--text-primary)',
      }}
    >
      {Icon ? <Icon aria-hidden size={11} className="shrink-0" /> : null}
      {children}
    </span>
  );
}

function formatEventDate(value: string): string {
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, 'yyyy年MM月dd日') : value;
}

export function EventCard({
  event,
  onClose,
  className,
  floating = true,
  compact = false,
}: EventCardProps) {
  const sourceUrl = event
    ? firstSafeExternalUrl(event.source_url, event.url)
    : undefined;
  const taxonomy = event ? resolveEventTaxonomy(event) : null;

  return (
    <AnimatePresence mode="wait">
      {event ? (
        <motion.aside
          key={event.id}
          className={cn(
            floating &&
              'fixed right-3 top-[5.25rem] z-30 max-h-[calc(100dvh-12.75rem)] w-[min(22rem,calc(100vw-1.5rem))] md:right-4 md:w-[21rem]',
            className,
          )}
          initial={{ x: 28, opacity: 0, scale: 0.98 }}
          animate={{ x: 0, opacity: 1, scale: 1 }}
          exit={{ x: 22, opacity: 0, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 330, damping: 30 }}
          aria-label={`${event.title} 事件详情`}
          aria-live="polite"
        >
          <GlassPanel
            variant={event.milestone_level === 'S' ? 'sacred' : 'strong'}
            className={cn(
              'scrollbar-thin max-h-[inherit] overflow-y-auto rounded-3xl',
              event.milestone_level === 'S' && 'border-amber-300/45',
            )}
            style={
              event.milestone_level === 'S'
                ? {
                    boxShadow: `0 18px 56px rgba(0,0,0,.28), 0 0 30px ${withAlpha(
                      MILESTONE_STYLES.S.glowColor || '#FFD700',
                      0.2,
                    )}`,
                  }
                : undefined
            }
          >
            <div
              aria-hidden
              className="h-1 w-full"
              style={{
                background: `linear-gradient(90deg, transparent, ${
                  event.milestone_level === 'S'
                    ? '#FFD700'
                    : TRUNK_COLORS[event.trunk].base
                }, transparent)`,
              }}
            />
            <div className={cn('p-4', compact ? 'space-y-3' : 'space-y-4')}>
              <div className="flex items-start gap-3">
                <div
                  className="grid size-10 shrink-0 place-items-center rounded-2xl border"
                  style={{
                    color: TRUNK_COLORS[event.trunk].base,
                    borderColor: withAlpha(TRUNK_COLORS[event.trunk].base, 0.36),
                    backgroundColor: withAlpha(TRUNK_COLORS[event.trunk].base, 0.14),
                    boxShadow: `0 0 20px ${withAlpha(
                      TRUNK_COLORS[event.trunk].base,
                      0.2,
                    )}`,
                  }}
                >
                  <GitBranch aria-hidden size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AttributeBadge color={TRUNK_COLORS[event.trunk].base}>
                      {TRUNK_LABELS[event.trunk]}
                    </AttributeBadge>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-1 font-mono text-[9px] font-bold',
                        event.milestone_level === 'S'
                          ? 'border-amber-300/55 bg-amber-300/15 text-[var(--badge-gold-text)]'
                          : 'border-white/15 bg-white/5 text-[var(--text-secondary)]',
                      )}
                    >
                      {event.milestone_level} 级
                    </span>
                    {event.is_new ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-1 text-[9px] font-semibold text-[var(--badge-green-text)]">
                        <Sparkles aria-hidden size={9} />
                        新芽
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-2 break-words text-base font-semibold leading-snug text-[var(--text-primary)]">
                    {event.title}
                  </h2>
                  <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                    {event.category}
                    {event.subcategory ? ` · ${event.subcategory}` : ''}
                  </p>
                </div>
                {onClose ? (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="关闭事件详情"
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
                  >
                    <X aria-hidden size={16} />
                  </button>
                ) : null}
              </div>

              {!compact ? (
                <p className="text-xs leading-5 text-[var(--text-secondary)]">
                  {event.summary}
                </p>
              ) : null}

              <dl className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[var(--panel-border)] bg-black/5 p-2.5">
                  <dt className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                    <CalendarDays aria-hidden size={11} />
                    发布日期
                  </dt>
                  <dd className="mt-1 font-mono text-[10px] font-medium text-[var(--text-primary)]">
                    <time dateTime={event.date}>{formatEventDate(event.date)}</time>
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--panel-border)] bg-black/5 p-2.5">
                  <dt className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                    <Network aria-hidden size={11} />
                    关联节点
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                    {event.related_count}
                  </dd>
                </div>
              </dl>

              {(event.company || event.version) && (
                <div className="flex flex-wrap gap-2">
                  {event.company ? (
                    <AttributeBadge color="#94A3B8" icon={Building2}>
                      {event.company}
                    </AttributeBadge>
                  ) : null}
                  {event.version ? (
                    <AttributeBadge color="#94A3B8" icon={Tag}>
                      {event.version}
                    </AttributeBadge>
                  ) : null}
                </div>
              )}

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <LockKeyhole aria-hidden size={12} />
                  属性标签
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <AttributeBadge color={OPEN_SOURCE_COLORS[event.open_source]} icon={LockKeyhole}>
                    {OPEN_SOURCE_LABELS[event.open_source]}
                  </AttributeBadge>
                  <AttributeBadge color={COUNTRY_COLORS[event.country]} icon={Globe2}>
                    {COUNTRY_LABELS[event.country]}
                  </AttributeBadge>
                  <AttributeBadge color="#60A5FA" icon={Code2}>
                    {event.architecture === 'other' ? '其他架构' : event.architecture}
                  </AttributeBadge>
                </div>
              </div>

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Sparkles aria-hidden size={12} />
                  核心技术
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {event.core_techs.length > 0 ? (
                    event.core_techs.map((tech) => (
                      <AttributeBadge key={tech} color={TRUNK_COLORS[event.trunk].glow}>
                        {tech}
                      </AttributeBadge>
                    ))
                  ) : (
                    <span className="text-[10px] text-[var(--text-muted)]">暂无技术标签</span>
                  )}
                </div>
              </div>

              {taxonomy && taxonomy.raw_concepts.length > 0 ? (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <GitBranch aria-hidden size={12} />
                    参考树技术分类
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {taxonomy.raw_concepts.map((concept) => (
                      <AttributeBadge
                        key={concept}
                        color={TRUNK_COLORS[event.trunk].base}
                      >
                        {concept}
                      </AttributeBadge>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-3 border-t border-[var(--panel-border)] pt-3">
                <span className="min-w-0 truncate text-[10px] text-[var(--text-muted)]">
                  重要性 {event.importance.toFixed(1)} / 10
                  {event.source ? ` · ${event.source}` : ''}
                </span>
                {sourceUrl ? (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300/30 bg-emerald-400/[0.12] px-3 py-2 text-[10px] font-medium text-[var(--badge-green-text)] transition hover:bg-emerald-400/[0.22]"
                    aria-label={`在新窗口查看 ${event.title} 的来源`}
                  >
                    <Link2 aria-hidden size={12} />
                    查看来源
                    <ExternalLink aria-hidden size={10} />
                  </a>
                ) : (
                  <span
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--panel-border)] bg-black/5 px-3 py-2 text-[10px] text-[var(--text-muted)]"
                    title="后端可通过 source_url 字段补充来源"
                  >
                    <Link2 aria-hidden size={12} />
                    来源待后端补充
                  </span>
                )}
              </div>
            </div>
          </GlassPanel>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
