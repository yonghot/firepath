'use client';

import { cn } from '@/lib/utils';

interface ContinueBannerProps {
  onApply: () => void;
  onDismiss: () => void;
  className?: string;
}

const LINK =
  'min-h-11 rounded-sm font-medium underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function ContinueBanner({ onApply, onDismiss, className }: ContinueBannerProps) {
  return (
    <div role="status" className={cn('flex flex-wrap items-center gap-x-4 text-sm', className)}>
      <span className="text-muted-foreground">Continue where you left off?</span>
      <button type="button" onClick={onApply} className={LINK}>
        Restore
      </button>
      <button type="button" onClick={onDismiss} aria-label="No thanks, keep the numbers shown" className={LINK}>
        No thanks
      </button>
    </div>
  );
}
