'use client';

import { Moon, Sun, SunMoon } from 'lucide-react';
import { motion } from 'framer-motion';

import { cn } from '@/lib/utils';
import { useThemeStore } from '@/store/themeStore';

export interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({
  className,
  showLabel = false,
}: ThemeToggleProps) {
  const theme = useThemeStore((state) => state.theme);
  const hydrated = useThemeStore((state) => state.hydrated);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const isDark = theme === 'dark';
  const nextThemeLabel = isDark ? '切换到晨光森林' : '切换到暗夜森林';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      disabled={!hydrated}
      aria-label={nextThemeLabel}
      title={nextThemeLabel}
      whileHover={hydrated ? { rotate: 7, scale: 1.04 } : undefined}
      whileTap={hydrated ? { scale: 0.92 } : undefined}
      className={cn(
        'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--panel-border)] bg-[var(--bg-glass)] px-2.5 text-[var(--text-secondary)] shadow-sm transition hover:border-emerald-400/45 hover:text-[var(--text-primary)] disabled:cursor-wait disabled:opacity-55',
        !showLabel && 'w-10 px-0',
        className,
      )}
    >
      {!hydrated ? (
        <SunMoon aria-hidden size={18} />
      ) : isDark ? (
        <Sun aria-hidden size={18} className="text-amber-300" />
      ) : (
        <Moon aria-hidden size={18} className="text-indigo-500" />
      )}
      {showLabel ? (
        <span className="text-xs font-medium">
          {isDark ? '晨光' : '暗夜'}
        </span>
      ) : null}
    </motion.button>
  );
}
