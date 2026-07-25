'use client';

import type { PropsWithChildren } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

import { cn } from '@/lib/utils';

export interface SacredGlowProps extends PropsWithChildren {
  className?: string;
  color?: string;
  intensity?: 'soft' | 'medium' | 'strong';
  duration?: number;
}

const INTENSITY = {
  soft: { opacity: 0.18, blur: 24, scale: 1.03 },
  medium: { opacity: 0.3, blur: 38, scale: 1.06 },
  strong: { opacity: 0.46, blur: 56, scale: 1.1 },
} as const;

export function SacredGlow({
  children,
  className,
  color = '#4ADE80',
  intensity = 'medium',
  duration = 4,
}: SacredGlowProps) {
  const reduceMotion = useReducedMotion();
  const settings = INTENSITY[intensity];

  return (
    <div className={cn('relative isolate', className)}>
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        style={{
          background: color,
          filter: `blur(${settings.blur}px)`,
        }}
        initial={false}
        animate={
          reduceMotion
            ? { opacity: settings.opacity }
            : {
                opacity: [settings.opacity * 0.55, settings.opacity, settings.opacity * 0.55],
                scale: [1, settings.scale, 1],
              }
        }
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration, ease: 'easeInOut', repeat: Infinity }
        }
      />
      {children}
    </div>
  );
}

