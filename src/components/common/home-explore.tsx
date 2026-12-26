import Link from 'next/link';
import { HOME_EXPLORE_HEADING, homeExploreItems } from '@/lib/home-explore';

interface HomeExploreProps {
  className?: string;
}

export function HomeExplore({ className }: HomeExploreProps) {
  return (
    <section data-home-explore="true" data-visit-section="explore" aria-labelledby="home-explore-heading" className={className}>
      <h2 id="home-explore-heading" className="text-2xl font-semibold">
        {HOME_EXPLORE_HEADING}
      </h2>
      <ul className="mt-3 space-y-4">
        {homeExploreItems().map((item) => (
          <li key={item.path} className="max-w-read">
            <Link
              href={item.path}
              className="inline-block rounded-sm underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {item.title}
            </Link>{' '}
            <span className="block max-w-note text-sm text-muted-foreground">{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
