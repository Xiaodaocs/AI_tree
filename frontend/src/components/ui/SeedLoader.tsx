'use client';

import { Leaf, Sprout } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

import { cn } from '@/lib/utils';

export interface SeedLoaderProps {
  label?: string;
  className?: string;
  compact?: boolean;
}

export function SeedLoader({
  label = '生命树正在生长…',
  className,
  compact = false,
}: SeedLoaderProps) {
  const reduceMotion = useReducedMotion();
  const size = compact ? 42 : 64;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-center text-[var(--text-secondary)]',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div
        className="relative grid place-items-center"
        style={{ width: size, height: size }}
        aria-hidden
      >
        <motion.span
          className="absolute inset-0 rounded-full border border-emerald-300/25 border-t-emerald-300/80"
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 2.8, ease: 'linear', repeat: Infinity }}
        />
        <motion.span
          className="absolute inset-[7px] rounded-full border border-amber-300/20 border-b-amber-300/70"
          animate={reduceMotion ? undefined : { rotate: -360 }}
          transition={{ duration: 3.6, ease: 'linear', repeat: Infinity }}
        />
        <motion.span
          animate={
            reduceMotion
              ? undefined
              : { y: [2, -2, 2], scale: [0.96, 1.05, 0.96] }
          }
          transition={{ duration: 2, ease: 'easeInOut', repeat: Infinity }}
          className="grid size-8 place-items-center rounded-full bg-emerald-400/15 text-emerald-300 shadow-[0_0_24px_rgba(74,222,128,0.35)]"
        >
          <Sprout size={compact ? 17 : 20} />
        </motion.span>
        <Leaf className="absolute right-0 top-1 text-emerald-300/70" size={12} />
      </div>
      <span className={cn('font-medium', compact ? 'text-xs' : 'text-sm')}>
        {label}
      </span>
    </div>
  );
}

