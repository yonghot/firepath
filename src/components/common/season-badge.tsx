import { getRetirementLimitsState } from '@/lib/data/retirement-limits';
import { cn } from '@/lib/utils';

interface SeasonBadgeProps {
  className?: string;
}

export function SeasonBadge({ className }: SeasonBadgeProps) {
  const { irs } = getRetirementLimitsState();
  return <p className={cn('text-sm text-muted-foreground', className)}>Retirement limits shown are the {irs.current.year} figures</p>;
}
