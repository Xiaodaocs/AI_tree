import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function getSafeExternalUrl(value?: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const candidate = String(value).trim();
  if (!candidate) return undefined;
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

export function firstSafeExternalUrl(
  ...values: unknown[]
): string | undefined {
  for (const value of values) {
    const safeUrl = getSafeExternalUrl(value);
    if (safeUrl) return safeUrl;
  }
  return undefined;
}

export function isSafeExternalUrl(value?: string): boolean {
  return Boolean(getSafeExternalUrl(value));
}

export function dedupeById<T extends { id: string }>(items: T[]): T[] {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}
