import { ALL_CONTENT_PAGES } from '@/lib/content-pages';
import { backtestSafemaxLine } from '@/lib/data/swr-backtest';

export const HOME_EXPLORE_HEADING = 'Data and guides';
export const HOME_EXPLORE_PATHS = ['/safe-withdrawal-rate-backtest', '/fire-statistics', '/guide'] as const;

export interface HomeExploreItem {
  path: string;
  title: string;
  text: string;
}

export function homeExploreItems(): HomeExploreItem[] {
  return HOME_EXPLORE_PATHS.map((path) => {
    const page = ALL_CONTENT_PAGES.find((p) => p.path === path);
    if (!page) throw new Error(`home explore: ${path} is not a registered content page`);
    return {
      path,
      title: page.title,
      text: path === '/safe-withdrawal-rate-backtest' ? backtestSafemaxLine() : page.description,
    };
  });
}
