'use client';

import { forwardRef, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'gold' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export type ButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border-emerald-300/40 bg-emerald-500/20 text-emerald-50 shadow-[0_0_20px_rgba(74,222,128,0.15)] hover:bg-emerald-500/30',
  secondary:
    'border-[var(--panel-border)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-emerald-400/45 hover:bg-emerald-400/10',
  ghost:
    'border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]',
  gold:
    'border-amber-300/50 bg-amber-400/15 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.14)] hover:bg-amber-400/25',
  danger:
    'border-rose-400/35 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-2.5 py-1.5 text-xs',
  md: 'min-h-10 px-3.5 py-2 text-sm',
  lg: 'min-h-11 px-4 py-2.5 text-sm',
  icon: 'size-10 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      children,
      className,
      variant = 'secondary',
      size = 'md',
      loading = false,
      disabled,
      type = 'button',
      ...props
    },
    ref,
  ) {
    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        whileHover={disabled || loading ? undefined : { y: -1 }}
        whileTap={disabled || loading ? undefined : { scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-xl border font-medium transition-[background-color,border-color,color,box-shadow,opacity] disabled:cursor-not-allowed disabled:opacity-45',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden
            className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
          />
        ) : null}
        {children}
      </motion.button>
    );
  },
);
