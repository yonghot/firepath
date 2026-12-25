import { PUBLISHER } from '@/lib/site';
import { formatIsoDate } from '@/lib/utils/format';
import { cn } from '@/lib/utils';

interface AuthorBylineProps {
  /** ISO date of the page's last real content change (the page registry date), e.g. "2026-10-07". */
  lastUpdated: string;
  className?: string;
}

export function AuthorByline({ lastUpdated, className }: AuthorBylineProps) {
  return (
    <p className={cn('max-w-note text-sm text-muted-foreground', className)}>
      Updated <time dateTime={lastUpdated}>{formatIsoDate(lastUpdated)}</time>. Published by {PUBLISHER.name}. Educational
      information. Not reviewed by a licensed financial professional.
    </p>
  );
}
