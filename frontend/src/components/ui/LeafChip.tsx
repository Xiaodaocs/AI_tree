'use client';

import { forwardRef, type CSSProperties } from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { motion, type HTMLMotionProps } from 'framer-motion';

import { readableTextColor, withAlpha } from '@/lib/colors';
import { cn } from '@/lib/utils';

export interface LeafChipProps
  extends Omit<HTMLMotionProps<'button'>, 'children' | 'color'> {
  label: string;
  selected?: boolean;
  accent?: string;
  emoji?: string;
  icon?: LucideIcon;
  count?: number;
  compact?: boolean;
}

/**
 * 筛选器的胶囊标签。使用原生 button，因此天然支持 Enter、Space 与焦点导航。
 */
export const LeafChip = forwardRef<HTMLButtonElement, LeafChipProps>(
  function LeafChip(
    {
      label,
      selected = false,
      accent = '#4CC97A',
      emoji,
      icon: Icon,
      count,
      compact = false,
      className,
      disabled,
      style,
      ...props
    },
    ref,
  ) {
    const selectedStyle: CSSProperties | undefined = selected
      ? {
          backgroundColor: accent,
          borderColor: accent,
          boxShadow: `0 0 0 1px ${withAlpha(accent, 0.28)}, 0 0 18px ${withAlpha(
            accent,
            0.52,
          )}`,
          color: readableTextColor(accent),
        }
      : undefined;

    return (
      <motion.button
        ref={ref}
        type="button"
        aria-pressed={selected}
        disabled={disabled}
        whileHover={disabled ? undefined : { y: -1 }}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className={cn(
          'group inline-flex min-h-9 max-w-full items-center justify-center gap-1.5 rounded-[20px] border border-[#475569] bg-[#1e293b] font-medium leading-none text-slate-100 shadow-sm transition-[background-color,border-color,box-shadow,color,opacity] duration-200 hover:border-slate-400 hover:bg-[#334155] disabled:cursor-not-allowed disabled:opacity-45',
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs',
          className,
        )}
        style={{ ...selectedStyle, ...style }}
        {...props}
      >
        {emoji ? (
          <span aria-hidden className="shrink-0 text-[1.05em]">
            {emoji}
          </span>
        ) : null}
        {Icon ? <Icon aria-hidden className="shrink-0" size={compact ? 12 : 14} /> : null}
        <span className="truncate">{label}</span>
        {typeof count === 'number' ? (
          <span
            className={cn(
              'rounded-full px-1.5 py-0.5 font-mono text-[9px]',
              selected
                ? 'bg-black/15 text-current'
                : 'bg-white/10 text-slate-300',
            )}
            aria-label={`${count} 个事件`}
          >
            {count}
          </span>
        ) : null}
        <Check
          aria-hidden
          size={compact ? 11 : 12}
          className={cn(
            'shrink-0 transition-[opacity,transform]',
            selected ? 'scale-100 opacity-100' : 'w-0 scale-75 opacity-0',
          )}
        />
      </motion.button>
    );
  },
);
