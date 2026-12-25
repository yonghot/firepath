import { formatIsoDate } from '@/lib/utils/format';
import { embedLinkProps } from '@/lib/embed-links';
import { cn } from '@/lib/utils';

const METHODOLOGY = { label: 'Methodology & sources', url: '/methodology' };

interface ResultDisclaimerProps {
  className?: string;
  /** ISO date of the page's last real content change; the date line is omitted when the caller has none. */
  lastUpdated?: string;
  embedded?: boolean;
}

export function ResultDisclaimer({ className, lastUpdated, embedded }: ResultDisclaimerProps) {
  return (
    <div
      id="results-disclaimer"
      role="note"
      aria-label="Results disclaimer"
      className={cn('max-w-note scroll-mt-20 space-y-2 text-sm text-muted-foreground', className)}
    >
      {/* The link stays above the text: an ad can follow this block, and links keep 150px from it. */}
      <p>
        {lastUpdated ? (
          <>
            Updated <time dateTime={lastUpdated}>{formatIsoDate(lastUpdated)}</time>.{' '}
          </>
        ) : null}
        <a
          href={METHODOLOGY.url}
          {...embedLinkProps(embedded)}
          className="inline-block py-1 underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:underline"
        >
          {METHODOLOGY.label}
        </a>
      </p>
      <p>
        <strong className="font-medium">This is an estimate for general informational purposes only.</strong> It
        is not investment, tax, or financial advice. FIREPath is not a law firm, tax
        advisor, or an investment adviser as defined under the Investment Advisers Act of
        1940 — nothing here is a personalized recommendation to buy, sell, or hold any
        security, or to adopt any particular retirement strategy. These projections are
        hypothetical: they illustrate what the entered assumptions imply mathematically,
        not a prediction or guarantee of actual results.
      </p>
      <p>
        Figures and assumption defaults may be outdated or inaccurate — verify with the
        official source before relying on them. Consult a licensed financial advisor, tax
        professional, or attorney before acting on this scenario.
      </p>
    </div>
  );
}
