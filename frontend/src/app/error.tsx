'use client';

import { RefreshCw } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--bg-base)] p-6 text-[var(--text-primary)]">
      <section className="glass-panel max-w-lg rounded-3xl p-7 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
          Scene interrupted
        </p>
        <h1 className="mt-3 text-xl font-semibold">生命树暂时停止生长</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          {error.message || '页面遇到了未知错误，请重新加载场景。'}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400"
        >
          <RefreshCw aria-hidden size={15} />
          重新加载
        </button>
      </section>
    </main>
  );
}
