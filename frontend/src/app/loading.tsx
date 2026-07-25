import { SeedLoader } from '@/components/ui/SeedLoader';

export default function Loading() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--bg-base)]">
      <SeedLoader label="正在唤醒 AI 生命树…" />
    </main>
  );
}
