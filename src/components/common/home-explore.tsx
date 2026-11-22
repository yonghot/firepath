import Link from 'next/link';
import { HOME_EXPLORE_HEADING, homeExploreItems } from '@/lib/home-explore';

export function HomeExplore({ className }: { className?: string }) {
  return (
    <section data-home-explore="true" aria-labelledby="home-explore-heading" className={className}>
      <h2 id="home-explore-heading" className="mb-3 text-xl font-semibold">
        {HOME_EXPLORE_HEADING}
      </h2>
      <ul className="grid gap-3 md:grid-cols-3">
        {homeExploreItems().map((item) => (
          <li key={item.path}>
            <Link
              href={item.path}
              className="flex h-full min-h-11 flex-col gap-1 rounded-xl border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="text-base font-medium underline underline-offset-4">{item.title}</span>
              <span className="text-sm text-muted-foreground">{item.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
