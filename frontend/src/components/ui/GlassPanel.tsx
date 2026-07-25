'use client';

import { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

import { cn } from '@/lib/utils';

export type GlassPanelVariant = 'default' | 'strong' | 'sacred';

export interface GlassPanelProps extends HTMLMotionProps<'div'> {
  variant?: GlassPanelVariant;
  interactive?: boolean;
}

/**
 * 全站统一的玻璃容器。动画只改变位移和透明度，不会破坏 backdrop-filter。
 */
export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(
  function GlassPanel(
    {
      children,
      className,
      variant = 'default',
      interactive = false,
      ...props
    },
    ref,
  ) {
    return (
      <motion.div
        ref={ref}
        className={cn(
          'glass-panel relative overflow-hidden',
          variant !== 'default' && 'glass-panel-strong',
          variant === 'sacred' && 'sacred-panel',
          interactive &&
            'transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-emerald-300/40',
          className,
        )}
        {...props}
      >
        {children}
      </motion.div>
    );
  },
);

