'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getRecentCalculations, type RecentEntry } from '@/hooks/use-calculator-persistence';

const CALC_TYPE_LABELS: Record<string, string> = {
  fire_timeline: 'FIRE Timeline',
  healthcare_bridge: 'Healthcare Bridge',
};

function formatRelativeDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface RecentCalculationsProps {
  className?: string;
}

export function RecentCalculations({ className }: RecentCalculationsProps) {
  const [entries, setEntries] = useState<RecentEntry[]>([]);

  useEffect(() => {
    // Deferred via queueMicrotask — same pattern as TermsGate/AdSlot to avoid
    // the react-hooks/set-state-in-effect cascading-render lint warning.
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setEntries(getRecentCalculations());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (entries.length === 0) return null;

  return (
    <section aria-labelledby="recent-calculations-heading" data-visit-section="recent-calculations" className={className}>
      <h2 id="recent-calculations-heading" className="text-2xl font-semibold">
        Recent calculations
      </h2>
      <ul className="mt-2 max-w-read">
        {entries.map((entry) => (
          <li key={`${entry.calcType}-${entry.savedAt}`} className="flex items-center justify-between gap-4 border-t last:border-b">
            <Link
              href={entry.path}
              className="inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {CALC_TYPE_LABELS[entry.calcType] ?? entry.calcType}
            </Link>
            <span className="text-sm text-muted-foreground tabular-nums">{formatRelativeDate(entry.savedAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
