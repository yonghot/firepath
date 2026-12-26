import { buttonLinkClass } from '@/components/common/button-link';
import { NextStepLink } from '@/components/common/next-step-link';
import { NEXT_STEP_HEADING, type NextStepItem } from '@/lib/next-steps';

interface NextStepProps {
  items: NextStepItem[];
  embedded?: boolean;
  /** Beside a form that already has the filled button. */
  quiet?: boolean;
  className?: string;
}

/** One thing to do next, then at most three text links. */
export function NextStep({ items, embedded, quiet = false, className }: NextStepProps) {
  if (items.length === 0) return null;
  const [first, ...others] = items;
  return (
    <section data-next-step="true" data-visit-section="next-steps" aria-labelledby="next-step-heading" className={className}>
      <h2 id="next-step-heading" className="text-2xl font-semibold">
        {NEXT_STEP_HEADING}
      </h2>
      <p className="mt-3 max-w-read">{first.reason}</p>
      <NextStepLink
        item={first}
        embedded={embedded}
        className={buttonLinkClass(quiet ? 'outline' : 'default', 'mt-4')}
      >
        {first.title}
      </NextStepLink>
      {others.length > 0 && (
        <ul className="mt-6 space-y-3">
          {others.map((item) => (
            <li key={item.slot} className="max-w-read">
              <NextStepLink
                item={item}
                embedded={embedded}
                className="inline-block rounded-sm underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.title}
              </NextStepLink>{' '}
              <span className="block max-w-note text-sm text-muted-foreground">{item.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
