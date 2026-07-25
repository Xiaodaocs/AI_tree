'use client';

import { useEffect, useLayoutEffect } from 'react';

import { useThemeStore, type Theme } from '@/store/themeStore';

const THEME_STORAGE_KEY = 'ai-evolution-theme';

export function useTheme() {
  const theme = useThemeStore((state) => state.theme);
  const hydrated = useThemeStore((state) => state.hydrated);
  const setTheme = useThemeStore((state) => state.setTheme);
  const setHydrated = useThemeStore((state) => state.setHydrated);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  useLayoutEffect(() => {
    const domTheme = document.documentElement.dataset.theme;
    const initialTheme: Theme =
      domTheme === 'light' || domTheme === 'dark' ? domTheme : 'dark';
    setTheme(initialTheme);
    setHydrated(true);
  }, [setHydrated, setTheme]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [hydrated, theme]);

  return {
    theme,
    isDark: theme === 'dark',
    hydrated,
    setTheme,
    toggleTheme,
  };
}
