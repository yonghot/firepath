import { formatIsoDate } from '@/lib/utils/format';
import { cn } from '@/lib/utils';

interface UpdatedBadgeProps {
  /** ISO date of the page's last real content change (the page registry date). */
  lastUpdated: string;
  className?: string;
}

export function UpdatedBadge({ lastUpdated, className }: UpdatedBadgeProps) {
  return (
    <p className={cn('text-sm text-muted-foreground', className)}>
      Updated <time dateTime={lastUpdated}>{formatIsoDate(lastUpdated)}</time>
    </p>
  );
}
