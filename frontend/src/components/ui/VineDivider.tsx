import { Leaf } from 'lucide-react';

import { cn } from '@/lib/utils';

export interface VineDividerProps {
  className?: string;
  label?: string;
}

export function VineDivider({ className, label }: VineDividerProps) {
  return (
    <div
      className={cn('flex items-center gap-2.5 py-1', className)}
      role={label ? 'separator' : 'presentation'}
      aria-label={label}
    >
      <span
        aria-hidden
        className="h-px flex-1 bg-gradient-to-r from-transparent via-emerald-400/35 to-emerald-400/10"
      />
      <Leaf
        aria-hidden
        size={12}
        className="rotate-[-18deg] text-emerald-400/65"
      />
      <span
        aria-hidden
        className="h-px flex-1 bg-gradient-to-l from-transparent via-emerald-400/35 to-emerald-400/10"
      />
    </div>
  );
}

