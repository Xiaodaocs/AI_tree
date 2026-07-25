'use client';

import { useId, useState, type PropsWithChildren } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export interface FilterPanelProps extends PropsWithChildren {
  title: string;
  description?: string;
  icon?: LucideIcon;
  selectedCount?: number;
  defaultOpen?: boolean;
  collapsible?: boolean;
  className?: string;
}

export function FilterPanel({
  title,
  description,
  icon: Icon,
  selectedCount = 0,
  defaultOpen = true,
  collapsible = true,
  className,
  children,
}: FilterPanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <section
      className={cn(
        'rounded-2xl border border-[var(--panel-border)] bg-black/[0.06] p-3',
        className,
      )}
      aria-labelledby={`${panelId}-heading`}
    >
      <button
        id={`${panelId}-heading`}
        type="button"
        className={cn(
          'flex w-full items-center gap-2 rounded-lg text-left',
          collapsible ? 'cursor-pointer' : 'cursor-default',
        )}
        disabled={!collapsible}
        aria-expanded={collapsible ? open : undefined}
        aria-controls={collapsible ? panelId : undefined}
        onClick={() => {
          if (collapsible) setOpen((current) => !current);
        }}
      >
        {Icon ? (
          <Icon aria-hidden size={15} className="shrink-0 text-emerald-400" />
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold tracking-wide text-[var(--text-primary)]">
            {title}
          </span>
          {description ? (
            <span className="mt-0.5 block text-[10px] leading-4 text-[var(--text-muted)]">
              {description}
            </span>
          ) : null}
        </span>
        {selectedCount > 0 ? (
          <span
                  className="grid min-w-5 place-items-center rounded-full bg-emerald-400/[0.18] px-1.5 py-0.5 font-mono text-[10px] text-emerald-300"
            aria-label={`已选择 ${selectedCount} 项`}
          >
            {selectedCount}
          </span>
        ) : null}
        {collapsible ? (
          <ChevronDown
            aria-hidden
            size={14}
            className={cn(
              'shrink-0 text-[var(--text-muted)] transition-transform',
              open && 'rotate-180',
            )}
          />
        ) : null}
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2 pt-3">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
